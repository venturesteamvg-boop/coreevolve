alter table public.profiles
alter column role set default 'author';

update public.profiles
set role = 'author'
where role = 'reader';

alter table public.profiles
add column if not exists is_verified_author boolean not null default false,
add column if not exists verification_label text;

alter table public.posts
add column if not exists public_id text;

update public.posts
set public_id = substr(replace(id::text, '-', ''), 1, 10)
where public_id is null;

alter table public.posts
alter column public_id set default substr(replace(uuid_generate_v4()::text, '-', ''), 1, 10);

alter table public.posts
alter column public_id set not null;

create unique index if not exists idx_posts_public_id on public.posts(public_id);

notify pgrst, 'reload schema';
