-- Repair follows and notifications access.
-- Follow relationships are public-readable, but users can only create/delete as self.
-- Notifications are private to the owner.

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
