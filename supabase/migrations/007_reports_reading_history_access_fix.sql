-- Repair reports and reading history access.
-- Reports are create/read-own for users, admin-reviewable.
-- Reading history is private to each user.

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
