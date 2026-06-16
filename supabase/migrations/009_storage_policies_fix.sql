-- Repair Storage buckets and policies.
-- Blogs stay in public.posts.content; uploaded files go in these buckets.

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
