-- Combined backend fixes from 004 through 009.
-- Run this once in Supabase SQL Editor if you want one script instead of six.

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'::public.user_role
  );
$$;

-- =========================
-- 004: COUNTER TRIGGERS
-- =========================

create or replace function public.increment_post_counter()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_table_name = 'comments' then
    if tg_op = 'INSERT' then
      update public.posts
      set comments_count = comments_count + 1
      where id = new.post_id;
    elsif tg_op = 'DELETE' then
      update public.posts
      set comments_count = greatest(comments_count - 1, 0)
      where id = old.post_id;
    end if;
  elsif tg_table_name = 'reactions' then
    if tg_op = 'INSERT' then
      update public.posts
      set likes_count = likes_count + 1
      where id = new.post_id;
    elsif tg_op = 'DELETE' then
      update public.posts
      set likes_count = greatest(likes_count - 1, 0)
      where id = old.post_id;
    end if;
  elsif tg_table_name = 'bookmarks' then
    if tg_op = 'INSERT' then
      update public.posts
      set bookmarks_count = bookmarks_count + 1
      where id = new.post_id;
    elsif tg_op = 'DELETE' then
      update public.posts
      set bookmarks_count = greatest(bookmarks_count - 1, 0)
      where id = old.post_id;
    end if;
  end if;

  return coalesce(new, old);
end;
$$;

drop trigger if exists comments_count_trigger on public.comments;
create trigger comments_count_trigger
after insert or delete on public.comments
for each row
execute procedure public.increment_post_counter();

drop trigger if exists reactions_count_trigger on public.reactions;
create trigger reactions_count_trigger
after insert or delete on public.reactions
for each row
execute procedure public.increment_post_counter();

drop trigger if exists bookmarks_count_trigger on public.bookmarks;
create trigger bookmarks_count_trigger
after insert or delete on public.bookmarks
for each row
execute procedure public.increment_post_counter();

update public.posts
set
  likes_count = (
    select count(*)::integer
    from public.reactions
    where reactions.post_id = posts.id
  ),
  comments_count = (
    select count(*)::integer
    from public.comments
    where comments.post_id = posts.id
      and comments.status = 'visible'::public.comment_status
  ),
  bookmarks_count = (
    select count(*)::integer
    from public.bookmarks
    where bookmarks.post_id = posts.id
  );

-- =========================
-- 005: BOOKMARKS ACCESS
-- =========================

grant select, insert, delete on public.bookmarks to authenticated;

alter table public.bookmarks enable row level security;

drop policy if exists "Bookmarks only accessible by owner" on public.bookmarks;
create policy "Bookmarks only accessible by owner"
on public.bookmarks
for select
to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists "Users can create own bookmarks" on public.bookmarks;
create policy "Users can create own bookmarks"
on public.bookmarks
for insert
to authenticated
with check (
  (select auth.uid()) = user_id
  and exists (
    select 1
    from public.posts
    where posts.id = bookmarks.post_id
      and posts.status = 'published'::public.post_status
      and posts.visibility = 'public'::public.post_visibility
  )
);

drop policy if exists "Users can delete own bookmarks" on public.bookmarks;
create policy "Users can delete own bookmarks"
on public.bookmarks
for delete
to authenticated
using ((select auth.uid()) = user_id);

-- =========================
-- 006: PROFILE AUTH TRIGGER
-- =========================

grant select on public.profiles to anon, authenticated;
grant insert, update on public.profiles to authenticated;

alter table public.profiles enable row level security;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  base_username text;
  candidate_username text;
  suffix integer := 0;
begin
  base_username := regexp_replace(
    lower(coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1), 'reader')),
    '[^a-z0-9_]',
    '_',
    'g'
  );

  base_username := trim(both '_' from base_username);

  if length(base_username) < 3 then
    base_username := 'reader';
  end if;

  candidate_username := left(base_username, 24);

  while exists (select 1 from public.profiles where username = candidate_username) loop
    suffix := suffix + 1;
    candidate_username := left(base_username, 20) || '_' || suffix::text;
  end loop;

  insert into public.profiles (id, username, full_name, avatar_url)
  values (
    new.id,
    candidate_username,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', candidate_username),
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row
execute procedure public.handle_new_user();

drop policy if exists "Profiles are publicly readable" on public.profiles;
create policy "Profiles are publicly readable"
on public.profiles
for select
to anon, authenticated
using (true);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
on public.profiles
for insert
to authenticated
with check ((select auth.uid()) = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
on public.profiles
for update
to authenticated
using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);

-- =========================
-- 007: REPORTS + READING HISTORY
-- =========================

grant select, insert on public.reports to authenticated;
grant update on public.reports to authenticated;
grant select, insert, update, delete on public.reading_history to authenticated;

alter table public.reports enable row level security;
alter table public.reading_history enable row level security;

drop policy if exists "Users can create reports" on public.reports;
create policy "Users can create reports"
on public.reports
for insert
to authenticated
with check ((select auth.uid()) = reporter_id);

drop policy if exists "Users can read own reports" on public.reports;
create policy "Users can read own reports"
on public.reports
for select
to authenticated
using ((select auth.uid()) = reporter_id);

drop policy if exists "Admins can review reports" on public.reports;
create policy "Admins can review reports"
on public.reports
for select
to authenticated
using (public.is_admin());

drop policy if exists "Admins can update reports" on public.reports;
create policy "Admins can update reports"
on public.reports
for update
to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "Reading history only accessible by owner" on public.reading_history;
create policy "Reading history only accessible by owner"
on public.reading_history
for select
to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists "Users can upsert own reading history" on public.reading_history;
create policy "Users can upsert own reading history"
on public.reading_history
for insert
to authenticated
with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update own reading history" on public.reading_history;
create policy "Users can update own reading history"
on public.reading_history
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete own reading history" on public.reading_history;
create policy "Users can delete own reading history"
on public.reading_history
for delete
to authenticated
using ((select auth.uid()) = user_id);

-- =========================
-- 008: FOLLOWS + NOTIFICATIONS
-- =========================

grant select on public.follows to anon, authenticated;
grant insert, delete on public.follows to authenticated;
grant select, update on public.notifications to authenticated;

alter table public.follows enable row level security;
alter table public.notifications enable row level security;

drop policy if exists "Follows are publicly readable" on public.follows;
create policy "Follows are publicly readable"
on public.follows
for select
to anon, authenticated
using (true);

drop policy if exists "Users can follow as self" on public.follows;
create policy "Users can follow as self"
on public.follows
for insert
to authenticated
with check ((select auth.uid()) = follower_id);

drop policy if exists "Users can unfollow as self" on public.follows;
create policy "Users can unfollow as self"
on public.follows
for delete
to authenticated
using ((select auth.uid()) = follower_id);

drop policy if exists "Notifications only accessible by owner" on public.notifications;
create policy "Notifications only accessible by owner"
on public.notifications
for select
to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists "Users can update own notifications" on public.notifications;
create policy "Users can update own notifications"
on public.notifications
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

drop policy if exists "Admins can create notifications" on public.notifications;
create policy "Admins can create notifications"
on public.notifications
for insert
to authenticated
with check (public.is_admin());

-- =========================
-- 009: STORAGE BUCKETS + POLICIES
-- =========================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  (
    'avatars',
    'avatars',
    true,
    2097152,
    array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
  ),
  (
    'post-media',
    'post-media',
    true,
    10485760,
    array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm']
  )
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public media is readable" on storage.objects;
create policy "Public media is readable"
on storage.objects
for select
to anon, authenticated
using (bucket_id in ('avatars', 'post-media'));

drop policy if exists "Users can upload own media" on storage.objects;
create policy "Users can upload own media"
on storage.objects
for insert
to authenticated
with check (
  bucket_id in ('avatars', 'post-media')
  and (select auth.uid())::text = (storage.foldername(name))[1]
);

drop policy if exists "Users can update own media" on storage.objects;
create policy "Users can update own media"
on storage.objects
for update
to authenticated
using (
  bucket_id in ('avatars', 'post-media')
  and (select auth.uid())::text = (storage.foldername(name))[1]
)
with check (
  bucket_id in ('avatars', 'post-media')
  and (select auth.uid())::text = (storage.foldername(name))[1]
);

drop policy if exists "Users can delete own media" on storage.objects;
create policy "Users can delete own media"
on storage.objects
for delete
to authenticated
using (
  bucket_id in ('avatars', 'post-media')
  and (select auth.uid())::text = (storage.foldername(name))[1]
);
