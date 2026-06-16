import { throwDbError } from "@/lib/db/errors";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function createReactionRecord(userId: string, postId: string) {
  const supabase = await createSupabaseServerClient();

  const existingReaction = await getReactionRecord(userId, postId);
  if (existingReaction) {
    return { user_id: userId, post_id: postId, created: false };
  }

  const { error } = await supabase
    .from("reactions")
    .upsert({ user_id: userId, post_id: postId }, { onConflict: "user_id,post_id", ignoreDuplicates: true })
    .select("id")
    .maybeSingle();

  throwDbError(error);
  return { user_id: userId, post_id: postId, created: true };
}

export async function getReactionRecord(userId: string, postId: string) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("reactions")
    .select("id")
    .eq("user_id", userId)
    .eq("post_id", postId)
    .maybeSingle();

  throwDbError(error);
  return data;
}

export async function deleteReactionRecord(userId: string, postId: string) {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("reactions")
    .delete()
    .eq("user_id", userId)
    .eq("post_id", postId);

  throwDbError(error);
}

export async function getPostReactionCount(postId: string) {
  const supabase = await createSupabaseServerClient();
  const { count, error } = await supabase
    .from("reactions")
    .select("id", { count: "exact", head: true })
    .eq("post_id", postId);

  throwDbError(error);
  return count ?? 0;
}
