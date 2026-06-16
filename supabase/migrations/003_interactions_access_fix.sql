-- Allow logged-in users to create/delete their own reactions and comments.
-- This keeps public reads open while private mutations remain owner-scoped.

grant insert, delete on public.reactions to authenticated;
grant insert, delete on public.comments to authenticated;

drop policy if exists "Users can create own reactions" on public.reactions;
create policy "Users can create own reactions"
on public.reactions
for insert
to authenticated
with check (
  (select auth.uid()) = user_id
  and exists (
    select 1
    from public.posts
    where posts.id = reactions.post_id
      and posts.status = 'published'::public.post_status
      and posts.visibility = 'public'::public.post_visibility
  )
);

drop policy if exists "Users can delete own reactions" on public.reactions;
create policy "Users can delete own reactions"
on public.reactions
for delete
to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists "Users can create own comments" on public.comments;
create policy "Users can create own comments"
on public.comments
for insert
to authenticated
with check (
  (select auth.uid()) = user_id
  and exists (
    select 1
    from public.posts
    where posts.id = comments.post_id
      and posts.status = 'published'::public.post_status
      and posts.visibility = 'public'::public.post_visibility
  )
);

drop policy if exists "Users can delete own comments" on public.comments;
create policy "Users can delete own comments"
on public.comments
for delete
to authenticated
using ((select auth.uid()) = user_id);
