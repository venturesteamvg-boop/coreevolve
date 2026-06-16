-- Enforce one post reaction per user and repair counters from actual rows.

delete from public.reactions a
using public.reactions b
where a.user_id = b.user_id
  and a.post_id = b.post_id
  and a.created_at > b.created_at;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.reactions'::regclass
      and conname = 'reactions_user_id_post_id_key'
  ) then
    alter table public.reactions
    add constraint reactions_user_id_post_id_key unique (user_id, post_id);
  end if;
end $$;

update public.posts
set likes_count = (
  select count(*)::integer
  from public.reactions
  where reactions.post_id = posts.id
);
