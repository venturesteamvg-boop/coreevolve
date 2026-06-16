-- Fix public read access for the Supabase Data API.
-- Run this if seeded published posts exist with the service role,
-- but the browser/publishable key receives zero rows.

grant usage on schema public to anon, authenticated;

grant select on public.profiles to anon, authenticated;
grant select on public.posts to anon, authenticated;
grant select on public.tags to anon, authenticated;
grant select on public.post_tags to anon, authenticated;
grant select on public.comments to anon, authenticated;
grant select on public.reactions to anon, authenticated;
grant select on public.follows to anon, authenticated;

alter table public.profiles enable row level security;
alter table public.posts enable row level security;
alter table public.tags enable row level security;
alter table public.post_tags enable row level security;
alter table public.comments enable row level security;
alter table public.reactions enable row level security;
alter table public.follows enable row level security;

drop policy if exists "Profiles are publicly readable" on public.profiles;
create policy "Profiles are publicly readable"
on public.profiles
for select
to anon, authenticated
using (true);

drop policy if exists "Published public posts are readable" on public.posts;
create policy "Published public posts are readable"
on public.posts
for select
to anon, authenticated
using (
  status = 'published'::public.post_status
  and visibility = 'public'::public.post_visibility
);

drop policy if exists "Tags are publicly readable" on public.tags;
create policy "Tags are publicly readable"
on public.tags
for select
to anon, authenticated
using (true);

drop policy if exists "Post tags readable for readable posts" on public.post_tags;
create policy "Post tags readable for readable posts"
on public.post_tags
for select
to anon, authenticated
using (
  exists (
    select 1
    from public.posts
    where posts.id = post_tags.post_id
      and posts.status = 'published'::public.post_status
      and posts.visibility = 'public'::public.post_visibility
  )
);

drop policy if exists "Visible comments on public posts are readable" on public.comments;
create policy "Visible comments on public posts are readable"
on public.comments
for select
to anon, authenticated
using (
  status = 'visible'::public.comment_status
  and exists (
    select 1
    from public.posts
    where posts.id = comments.post_id
      and posts.status = 'published'::public.post_status
      and posts.visibility = 'public'::public.post_visibility
  )
);

drop policy if exists "Reactions are readable on public posts" on public.reactions;
create policy "Reactions are readable on public posts"
on public.reactions
for select
to anon, authenticated
using (
  exists (
    select 1
    from public.posts
    where posts.id = reactions.post_id
      and posts.status = 'published'::public.post_status
      and posts.visibility = 'public'::public.post_visibility
  )
);

drop policy if exists "Follows are publicly readable" on public.follows;
create policy "Follows are publicly readable"
on public.follows
for select
to anon, authenticated
using (true);
