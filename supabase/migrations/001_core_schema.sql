-- CoreEvolve production-minded MVP schema for Supabase
create extension if not exists "uuid-ossp";
create extension if not exists pg_trgm;

create type public.user_role as enum ('reader', 'author', 'admin');
create type public.post_status as enum ('draft', 'published', 'archived');
create type public.post_visibility as enum ('public', 'private');
create type public.comment_status as enum ('visible', 'hidden', 'reported');
create type public.report_status as enum ('pending', 'reviewed', 'resolved');
create type public.notification_type as enum ('follow', 'comment', 'like', 'bookmark');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  full_name text not null,
  bio text,
  avatar_url text,
  role public.user_role not null default 'reader',
  followers_count integer not null default 0 check (followers_count >= 0),
  following_count integer not null default 0 check (following_count >= 0),
  posts_count integer not null default 0 check (posts_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_username_format check (username ~ '^[a-zA-Z0-9_]{3,30}$'),
  constraint profiles_full_name_length check (char_length(full_name) between 1 and 120),
  constraint profiles_bio_length check (bio is null or char_length(bio) <= 500)
);

create index idx_profiles_username on public.profiles(username);
create index idx_profiles_role on public.profiles(role);

create table public.posts (
  id uuid primary key default uuid_generate_v4(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  slug text unique not null,
  content jsonb not null,
  excerpt text,
  cover_image_url text,
  status public.post_status not null default 'draft',
  visibility public.post_visibility not null default 'public',
  reading_time integer not null default 0 check (reading_time >= 0),
  views_count integer not null default 0 check (views_count >= 0),
  likes_count integer not null default 0 check (likes_count >= 0),
  comments_count integer not null default 0 check (comments_count >= 0),
  bookmarks_count integer not null default 0 check (bookmarks_count >= 0),
  search_vector tsvector generated always as (
    setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(excerpt, '')), 'B')
  ) stored,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint posts_title_length check (char_length(title) between 1 and 180),
  constraint posts_slug_format check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  constraint posts_excerpt_length check (excerpt is null or char_length(excerpt) <= 500),
  constraint posts_published_at_required check ((status = 'published' and published_at is not null) or status <> 'published')
);

create index idx_posts_author_id on public.posts(author_id);
create index idx_posts_slug on public.posts(slug);
create index idx_posts_status on public.posts(status);
create index idx_posts_visibility on public.posts(visibility);
create index idx_posts_created_at on public.posts(created_at desc);
create index idx_posts_published_at on public.posts(published_at desc) where status = 'published' and visibility = 'public';
create index idx_posts_search_vector on public.posts using gin(search_vector);
create index idx_posts_title_trgm on public.posts using gin(title gin_trgm_ops);

create table public.tags (
  id uuid primary key default uuid_generate_v4(),
  name text unique not null,
  slug text unique not null,
  created_at timestamptz not null default now(),
  constraint tags_name_length check (char_length(name) between 1 and 60),
  constraint tags_slug_format check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$')
);

create index idx_tags_slug on public.tags(slug);

create table public.post_tags (
  id uuid primary key default uuid_generate_v4(),
  post_id uuid not null references public.posts(id) on delete cascade,
  tag_id uuid not null references public.tags(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(post_id, tag_id)
);

create index idx_post_tags_post_id on public.post_tags(post_id);
create index idx_post_tags_tag_id on public.post_tags(tag_id);

create table public.comments (
  id uuid primary key default uuid_generate_v4(),
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  parent_id uuid references public.comments(id) on delete cascade,
  content text not null,
  likes_count integer not null default 0 check (likes_count >= 0),
  status public.comment_status not null default 'visible',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint comments_content_length check (char_length(content) between 1 and 5000)
);

create index idx_comments_post_id on public.comments(post_id);
create index idx_comments_user_id on public.comments(user_id);
create index idx_comments_parent_id on public.comments(parent_id);
create index idx_comments_post_visible_created_at on public.comments(post_id, created_at asc) where status = 'visible';

create table public.reactions (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  post_id uuid not null references public.posts(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(user_id, post_id)
);

create index idx_reactions_post_id on public.reactions(post_id);
create index idx_reactions_user_id on public.reactions(user_id);

create table public.bookmarks (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  post_id uuid not null references public.posts(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(user_id, post_id)
);

create index idx_bookmarks_user_id on public.bookmarks(user_id);
create index idx_bookmarks_post_id on public.bookmarks(post_id);

create table public.follows (
  id uuid primary key default uuid_generate_v4(),
  follower_id uuid not null references public.profiles(id) on delete cascade,
  following_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(follower_id, following_id),
  check (follower_id <> following_id)
);

create index idx_follows_follower_id on public.follows(follower_id);
create index idx_follows_following_id on public.follows(following_id);

create table public.reports (
  id uuid primary key default uuid_generate_v4(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  post_id uuid references public.posts(id) on delete cascade,
  comment_id uuid references public.comments(id) on delete cascade,
  reason text not null,
  status public.report_status not null default 'pending',
  created_at timestamptz not null default now(),
  check ((post_id is not null and comment_id is null) or (post_id is null and comment_id is not null)),
  constraint reports_reason_length check (char_length(reason) between 3 and 200)
);

create index idx_reports_status on public.reports(status);
create index idx_reports_reporter_id on public.reports(reporter_id);

create table public.reading_history (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  post_id uuid not null references public.posts(id) on delete cascade,
  read_progress integer not null default 0 check (read_progress between 0 and 100),
  last_read_at timestamptz not null default now(),
  unique(user_id, post_id)
);

create index idx_reading_history_user_id on public.reading_history(user_id);
create index idx_reading_history_post_id on public.reading_history(post_id);
create index idx_reading_history_last_read_at on public.reading_history(user_id, last_read_at desc);

create table public.notifications (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete cascade,
  type public.notification_type not null,
  entity_id uuid,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index idx_notifications_user_id on public.notifications(user_id);
create index idx_notifications_unread on public.notifications(user_id, created_at desc) where is_read = false;

create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger profiles_updated_at before update on public.profiles for each row execute procedure public.handle_updated_at();
create trigger posts_updated_at before update on public.posts for each row execute procedure public.handle_updated_at();
create trigger comments_updated_at before update on public.comments for each row execute procedure public.handle_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  base_username text;
  candidate_username text;
  suffix integer := 0;
begin
  base_username := regexp_replace(lower(coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1), 'reader')), '[^a-z0-9_]', '_', 'g');
  base_username := substring(coalesce(nullif(base_username, ''), 'reader') from 1 for 24);
  candidate_username := base_username;

  while exists (select 1 from public.profiles where username = candidate_username) loop
    suffix := suffix + 1;
    candidate_username := substring(base_username from 1 for 24) || '_' || suffix::text;
  end loop;

  insert into public.profiles (id, username, full_name, avatar_url)
  values (
    new.id,
    candidate_username,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', candidate_username),
    new.raw_user_meta_data->>'avatar_url'
  );

  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
    and role = 'admin'
  );
$$;

create or replace function public.increment_post_counter()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if tg_table_name = 'comments' then
    if tg_op = 'INSERT' then
      update public.posts set comments_count = comments_count + 1 where id = new.post_id;
    elsif tg_op = 'DELETE' then
      update public.posts set comments_count = greatest(comments_count - 1, 0) where id = old.post_id;
    end if;
  elsif tg_table_name = 'reactions' then
    if tg_op = 'INSERT' then
      update public.posts set likes_count = likes_count + 1 where id = new.post_id;
    elsif tg_op = 'DELETE' then
      update public.posts set likes_count = greatest(likes_count - 1, 0) where id = old.post_id;
    end if;
  elsif tg_table_name = 'bookmarks' then
    if tg_op = 'INSERT' then
      update public.posts set bookmarks_count = bookmarks_count + 1 where id = new.post_id;
    elsif tg_op = 'DELETE' then
      update public.posts set bookmarks_count = greatest(bookmarks_count - 1, 0) where id = old.post_id;
    end if;
  end if;
  return coalesce(new, old);
end;
$$;

create trigger comments_count_trigger after insert or delete on public.comments for each row execute procedure public.increment_post_counter();
create trigger reactions_count_trigger after insert or delete on public.reactions for each row execute procedure public.increment_post_counter();
create trigger bookmarks_count_trigger after insert or delete on public.bookmarks for each row execute procedure public.increment_post_counter();

create or replace function public.update_follow_counts()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    update public.profiles set following_count = following_count + 1 where id = new.follower_id;
    update public.profiles set followers_count = followers_count + 1 where id = new.following_id;
  elsif tg_op = 'DELETE' then
    update public.profiles set following_count = greatest(following_count - 1, 0) where id = old.follower_id;
    update public.profiles set followers_count = greatest(followers_count - 1, 0) where id = old.following_id;
  end if;
  return coalesce(new, old);
end;
$$;

create trigger follows_count_trigger after insert or delete on public.follows for each row execute procedure public.update_follow_counts();

alter table public.profiles enable row level security;
alter table public.posts enable row level security;
alter table public.tags enable row level security;
alter table public.post_tags enable row level security;
alter table public.comments enable row level security;
alter table public.reactions enable row level security;
alter table public.bookmarks enable row level security;
alter table public.follows enable row level security;
alter table public.reports enable row level security;
alter table public.reading_history enable row level security;
alter table public.notifications enable row level security;

create policy "Profiles are publicly readable" on public.profiles for select using (true);
create policy "Users can update own profile" on public.profiles for update using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
create policy "Users can insert own profile" on public.profiles for insert with check ((select auth.uid()) = id);

create policy "Published public posts are readable" on public.posts for select using (status = 'published' and visibility = 'public');
create policy "Authors can read own posts" on public.posts for select using ((select auth.uid()) = author_id);
create policy "Admins can read all posts" on public.posts for select using (public.is_admin());
create policy "Users can create own posts" on public.posts for insert with check ((select auth.uid()) = author_id);
create policy "Authors can update own posts" on public.posts for update using ((select auth.uid()) = author_id) with check ((select auth.uid()) = author_id);
create policy "Authors can delete own posts" on public.posts for delete using ((select auth.uid()) = author_id);
create policy "Admins can moderate posts" on public.posts for update using (public.is_admin()) with check (public.is_admin());

create policy "Tags are publicly readable" on public.tags for select using (true);
create policy "Admins can manage tags" on public.tags for all using (public.is_admin()) with check (public.is_admin());

create policy "Post tags readable for readable posts" on public.post_tags for select using (exists (select 1 from public.posts where posts.id = post_tags.post_id));
create policy "Authors can attach tags to own posts" on public.post_tags for insert with check (exists (select 1 from public.posts where posts.id = post_tags.post_id and posts.author_id = (select auth.uid())));
create policy "Authors can remove tags from own posts" on public.post_tags for delete using (exists (select 1 from public.posts where posts.id = post_tags.post_id and posts.author_id = (select auth.uid())));

create policy "Visible comments on public posts are readable" on public.comments for select using (status = 'visible' and exists (select 1 from public.posts where posts.id = comments.post_id and posts.status = 'published' and posts.visibility = 'public'));
create policy "Users can read own comments" on public.comments for select using ((select auth.uid()) = user_id);
create policy "Admins can read all comments" on public.comments for select using (public.is_admin());
create policy "Users can create own comments" on public.comments for insert with check ((select auth.uid()) = user_id and exists (select 1 from public.posts where posts.id = comments.post_id and posts.status = 'published' and posts.visibility = 'public'));
create policy "Users can update own comments" on public.comments for update using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Users can delete own comments" on public.comments for delete using ((select auth.uid()) = user_id);
create policy "Admins can moderate comments" on public.comments for update using (public.is_admin()) with check (public.is_admin());

create policy "Reactions are readable on public posts" on public.reactions for select using (exists (select 1 from public.posts where posts.id = reactions.post_id and posts.status = 'published' and posts.visibility = 'public'));
create policy "Users can create own reactions" on public.reactions for insert with check ((select auth.uid()) = user_id);
create policy "Users can delete own reactions" on public.reactions for delete using ((select auth.uid()) = user_id);

create policy "Bookmarks only accessible by owner" on public.bookmarks for select using ((select auth.uid()) = user_id);
create policy "Users can create own bookmarks" on public.bookmarks for insert with check ((select auth.uid()) = user_id);
create policy "Users can delete own bookmarks" on public.bookmarks for delete using ((select auth.uid()) = user_id);

create policy "Follows are publicly readable" on public.follows for select using (true);
create policy "Users can follow as self" on public.follows for insert with check ((select auth.uid()) = follower_id);
create policy "Users can unfollow as self" on public.follows for delete using ((select auth.uid()) = follower_id);

create policy "Users can create reports" on public.reports for insert with check ((select auth.uid()) = reporter_id);
create policy "Users can read own reports" on public.reports for select using ((select auth.uid()) = reporter_id);
create policy "Admins can review reports" on public.reports for select using (public.is_admin());
create policy "Admins can update reports" on public.reports for update using (public.is_admin()) with check (public.is_admin());

create policy "Reading history only accessible by owner" on public.reading_history for select using ((select auth.uid()) = user_id);
create policy "Users can upsert own reading history" on public.reading_history for insert with check ((select auth.uid()) = user_id);
create policy "Users can update own reading history" on public.reading_history for update using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Users can delete own reading history" on public.reading_history for delete using ((select auth.uid()) = user_id);

create policy "Notifications only accessible by owner" on public.notifications for select using ((select auth.uid()) = user_id);
create policy "Users can update own notifications" on public.notifications for update using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Admins can create notifications" on public.notifications for insert with check (public.is_admin());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('avatars', 'avatars', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/gif']),
  ('post-media', 'post-media', true, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "Public media is readable"
on storage.objects for select
using (bucket_id in ('avatars', 'post-media'));

create policy "Users can upload own media"
on storage.objects for insert
with check (
  bucket_id in ('avatars', 'post-media')
  and (select auth.uid())::text = (storage.foldername(name))[1]
);

create policy "Users can update own media"
on storage.objects for update
using (
  bucket_id in ('avatars', 'post-media')
  and (select auth.uid())::text = (storage.foldername(name))[1]
)
with check (
  bucket_id in ('avatars', 'post-media')
  and (select auth.uid())::text = (storage.foldername(name))[1]
);

create policy "Users can delete own media"
on storage.objects for delete
using (
  bucket_id in ('avatars', 'post-media')
  and (select auth.uid())::text = (storage.foldername(name))[1]
);
