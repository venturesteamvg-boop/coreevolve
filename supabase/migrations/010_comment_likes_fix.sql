-- Add per-user likes for comments/responses.

create table if not exists public.comment_reactions (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  comment_id uuid not null references public.comments(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(user_id, comment_id)
);

create index if not exists idx_comment_reactions_comment_id
on public.comment_reactions(comment_id);

create index if not exists idx_comment_reactions_user_id
on public.comment_reactions(user_id);

grant select on public.comment_reactions to anon, authenticated;
grant insert, delete on public.comment_reactions to authenticated;

alter table public.comment_reactions enable row level security;

drop policy if exists "Comment reactions are readable on public posts" on public.comment_reactions;
create policy "Comment reactions are readable on public posts"
on public.comment_reactions
for select
to anon, authenticated
using (
  exists (
    select 1
    from public.comments
    join public.posts on posts.id = comments.post_id
    where comments.id = comment_reactions.comment_id
      and comments.status = 'visible'::public.comment_status
      and posts.status = 'published'::public.post_status
      and posts.visibility = 'public'::public.post_visibility
  )
);

drop policy if exists "Users can like comments as self" on public.comment_reactions;
create policy "Users can like comments as self"
on public.comment_reactions
for insert
to authenticated
with check (
  (select auth.uid()) = user_id
  and exists (
    select 1
    from public.comments
    join public.posts on posts.id = comments.post_id
    where comments.id = comment_reactions.comment_id
      and comments.status = 'visible'::public.comment_status
      and posts.status = 'published'::public.post_status
      and posts.visibility = 'public'::public.post_visibility
  )
);

drop policy if exists "Users can unlike comments as self" on public.comment_reactions;
create policy "Users can unlike comments as self"
on public.comment_reactions
for delete
to authenticated
using ((select auth.uid()) = user_id);

create or replace function public.increment_comment_like_counter()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    update public.comments
    set likes_count = likes_count + 1
    where id = new.comment_id;
  elsif tg_op = 'DELETE' then
    update public.comments
    set likes_count = greatest(likes_count - 1, 0)
    where id = old.comment_id;
  end if;

  return coalesce(new, old);
end;
$$;

drop trigger if exists comment_reactions_count_trigger on public.comment_reactions;
create trigger comment_reactions_count_trigger
after insert or delete on public.comment_reactions
for each row
execute procedure public.increment_comment_like_counter();

update public.comments
set likes_count = (
  select count(*)::integer
  from public.comment_reactions
  where comment_reactions.comment_id = comments.id
);

notify pgrst, 'reload schema';
