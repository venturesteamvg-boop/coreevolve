import { throwDbError } from "@/lib/db/errors";
import { mapLibraryPost } from "@/lib/db/library-mappers";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { PostWithProfileRecord, ReadingHistoryWithPost } from "@/types/library";

export async function upsertReadingHistoryRecord(userId: string, postId: string, readProgress: number) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("reading_history")
    .upsert(
      {
        user_id: userId,
        post_id: postId,
        read_progress: readProgress,
        last_read_at: new Date().toISOString(),
      },
      { onConflict: "user_id,post_id" },
    )
    .select()
    .single();

  throwDbError(error);
  return data;
}

export async function listReadingHistoryRecords(userId: string, limit = 20) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("reading_history")
    .select("id, post_id, read_progress, last_read_at, posts(*, profiles(username, full_name, avatar_url))")
    .eq("user_id", userId)
    .order("last_read_at", { ascending: false })
    .limit(limit);

  throwDbError(error);

  return ((data ?? []) as unknown as Array<{
    id: string;
    post_id: string;
    read_progress: number;
    last_read_at: string;
    posts: PostWithProfileRecord | null;
  }>).map(
    (item): ReadingHistoryWithPost => ({
      id: item.id,
      post_id: item.post_id,
      read_progress: item.read_progress,
      last_read_at: item.last_read_at,
      posts: mapLibraryPost(item.posts),
    }),
  );
}

export async function clearReadingHistoryRecords(userId: string) {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("reading_history").delete().eq("user_id", userId);

  throwDbError(error);
}
