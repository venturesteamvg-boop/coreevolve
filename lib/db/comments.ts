import { ApiError } from "@/lib/api/errors";
import { throwDbError } from "@/lib/db/errors";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Comment, Profile } from "@/types/database";
import type { CreateCommentInput } from "@/lib/validators/comments";

export type CommentWithProfile = Comment & {
  profiles?: Pick<Profile, "username" | "full_name" | "avatar_url"> | null;
  liked_by_current_user?: boolean;
  owned_by_current_user?: boolean;
};

export async function createCommentRecord(input: CreateCommentInput & { authorId: string }) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("comments")
    .insert({
      post_id: input.postId,
      user_id: input.authorId,
      parent_id: input.parentId ?? null,
      content: input.content,
    })
    .select("*, profiles(username, full_name, avatar_url)")
    .single();

  throwDbError(error);
  return data as unknown as CommentWithProfile;
}

export async function listCommentRecords(postId: string) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data, error } = await supabase
    .from("comments")
    .select("*, profiles(username, full_name, avatar_url)")
    .eq("post_id", postId)
    .eq("status", "visible")
    .order("created_at", { ascending: true });

  throwDbError(error);
  const comments = (data ?? []) as unknown as CommentWithProfile[];

  if (!user || comments.length === 0) {
    return comments.map((comment) => ({
      ...comment,
      liked_by_current_user: false,
      owned_by_current_user: false,
    }));
  }

  const { data: reactions, error: reactionsError } = await supabase
    .from("comment_reactions")
    .select("comment_id")
    .eq("user_id", user.id)
    .in("comment_id", comments.map((comment) => comment.id));

  if (reactionsError && !["42P01", "PGRST205"].includes(reactionsError.code ?? "")) {
    throwDbError(reactionsError);
  }

  const likedIds = new Set((reactions ?? []).map((reaction) => reaction.comment_id));
  return comments.map((comment) => ({
    ...comment,
    liked_by_current_user: likedIds.has(comment.id),
    owned_by_current_user: comment.user_id === user.id,
  }));
}

export async function deleteCommentRecord(userId: string, commentId: string) {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("comments")
    .delete()
    .eq("id", commentId)
    .eq("user_id", userId);

  throwDbError(error);
}

export async function createCommentReactionRecord(userId: string, commentId: string) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("comment_reactions")
    .upsert({ user_id: userId, comment_id: commentId }, { onConflict: "user_id,comment_id", ignoreDuplicates: true })
    .select()
    .maybeSingle();

  throwDbError(error);
  return data ?? { user_id: userId, comment_id: commentId };
}

export async function deleteCommentReactionRecord(userId: string, commentId: string) {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("comment_reactions")
    .delete()
    .eq("user_id", userId)
    .eq("comment_id", commentId);

  throwDbError(error);
}

export async function getCommentOwnerRecord(commentId: string) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("comments")
    .select("id,user_id")
    .eq("id", commentId)
    .maybeSingle();

  throwDbError(error);

  if (!data) {
    throw new ApiError(404, "COMMENT_NOT_FOUND", "Comment not found.");
  }

  return data;
}
