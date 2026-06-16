create table if not exists public.reading_lists (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  description text,
  is_private boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint reading_lists_name_length check (char_length(name) between 1 and 60)
);

create table if not exists public.reading_list_items (
  id uuid primary key default uuid_generate_v4(),
  list_id uuid not null references public.reading_lists(id) on delete cascade,
  post_id uuid not null references public.posts(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(list_id, post_id)
);

create index if not exists idx_reading_lists_user_id on public.reading_lists(user_id);
create index if not exists idx_reading_list_items_list_id on public.reading_list_items(list_id);
create index if not exists idx_reading_list_items_post_id on public.reading_list_items(post_id);

drop trigger if exists reading_lists_updated_at on public.reading_lists;
create trigger reading_lists_updated_at
before update on public.reading_lists
for each row
execute procedure public.handle_updated_at();

alter table public.reading_lists enable row level security;
alter table public.reading_list_items enable row level security;

grant select, insert, update, delete on public.reading_lists to authenticated;
grant select, insert, update, delete on public.reading_list_items to authenticated;

drop policy if exists "reading lists owner select" on public.reading_lists;
create policy "reading lists owner select"
on public.reading_lists
for select
using (auth.uid() = user_id);

drop policy if exists "reading lists owner insert" on public.reading_lists;
create policy "reading lists owner insert"
on public.reading_lists
for insert
with check (auth.uid() = user_id);

drop policy if exists "reading lists owner update" on public.reading_lists;
create policy "reading lists owner update"
on public.reading_lists
for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "reading lists owner delete" on public.reading_lists;
create policy "reading lists owner delete"
on public.reading_lists
for delete
using (auth.uid() = user_id);

drop policy if exists "reading list items owner select" on public.reading_list_items;
create policy "reading list items owner select"
on public.reading_list_items
for select
using (
  exists (
    select 1
    from public.reading_lists rl
    where rl.id = reading_list_items.list_id
      and rl.user_id = auth.uid()
  )
);

drop policy if exists "reading list items owner insert" on public.reading_list_items;
create policy "reading list items owner insert"
on public.reading_list_items
for insert
with check (
  exists (
    select 1
    from public.reading_lists rl
    where rl.id = reading_list_items.list_id
      and rl.user_id = auth.uid()
  )
);

drop policy if exists "reading list items owner delete" on public.reading_list_items;
create policy "reading list items owner delete"
on public.reading_list_items
for delete
using (
  exists (
    select 1
    from public.reading_lists rl
    where rl.id = reading_list_items.list_id
      and rl.user_id = auth.uid()
  )
);

notify pgrst, 'reload schema';
