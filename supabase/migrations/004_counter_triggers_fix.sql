-- Repair denormalized counters for posts.
-- Required for likes_count, comments_count, and bookmarks_count to update
-- when rows are inserted/deleted.

create or replace function public.increment_post_counter()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_table_name = 'comments' then
    if tg_op = 'INSERT' then
      update public.posts
      set comments_count = comments_count + 1
      where id = new.post_id;
    elsif tg_op = 'DELETE' then
      update public.posts
      set comments_count = greatest(comments_count - 1, 0)
      where id = old.post_id;
    end if;
  elsif tg_table_name = 'reactions' then
    if tg_op = 'INSERT' then
      update public.posts
      set likes_count = likes_count + 1
      where id = new.post_id;
    elsif tg_op = 'DELETE' then
      update public.posts
      set likes_count = greatest(likes_count - 1, 0)
      where id = old.post_id;
    end if;
  elsif tg_table_name = 'bookmarks' then
    if tg_op = 'INSERT' then
      update public.posts
      set bookmarks_count = bookmarks_count + 1
      where id = new.post_id;
    elsif tg_op = 'DELETE' then
      update public.posts
      set bookmarks_count = greatest(bookmarks_count - 1, 0)
      where id = old.post_id;
    end if;
  end if;

  return coalesce(new, old);
end;
$$;

drop trigger if exists comments_count_trigger on public.comments;
create trigger comments_count_trigger
after insert or delete on public.comments
for each row
execute procedure public.increment_post_counter();

drop trigger if exists reactions_count_trigger on public.reactions;
create trigger reactions_count_trigger
after insert or delete on public.reactions
for each row
execute procedure public.increment_post_counter();

drop trigger if exists bookmarks_count_trigger on public.bookmarks;
create trigger bookmarks_count_trigger
after insert or delete on public.bookmarks
for each row
execute procedure public.increment_post_counter();

update public.posts
set
  likes_count = (
    select count(*)::integer
    from public.reactions
    where reactions.post_id = posts.id
  ),
  comments_count = (
    select count(*)::integer
    from public.comments
    where comments.post_id = posts.id
      and comments.status = 'visible'::public.comment_status
  ),
  bookmarks_count = (
    select count(*)::integer
    from public.bookmarks
    where bookmarks.post_id = posts.id
  );
