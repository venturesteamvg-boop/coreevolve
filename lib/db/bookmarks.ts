import { throwDbError } from "@/lib/db/errors";
import { mapLibraryPost } from "@/lib/db/library-mappers";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { BookmarkWithPost, PostWithProfileRecord } from "@/types/library";

export async function createBookmarkRecord(userId: string, postId: string) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("bookmarks")
    .insert({ user_id: userId, post_id: postId })
    .select()
    .single();

  throwDbError(error);
  return data;
}

export async function deleteBookmarkRecord(userId: string, postId: string) {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("bookmarks")
    .delete()
    .eq("user_id", userId)
    .eq("post_id", postId);

  throwDbError(error);
}

export async function listBookmarkRecords(userId: string) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("bookmarks")
    .select("id, post_id, created_at, posts(*, profiles(username, full_name, avatar_url))")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  throwDbError(error);

  return ((data ?? []) as unknown as Array<{
    id: string;
    post_id: string;
    created_at: string;
    posts: PostWithProfileRecord | null;
  }>).map(
    (bookmark): BookmarkWithPost => ({
      id: bookmark.id,
      post_id: bookmark.post_id,
      created_at: bookmark.created_at,
      posts: mapLibraryPost(bookmark.posts),
    }),
  );
}
