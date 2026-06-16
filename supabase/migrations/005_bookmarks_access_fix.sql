-- Repair bookmark access.
-- Users can save/remove their own bookmarks and read only their saved posts.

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
