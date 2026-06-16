import {
  createCommentReactionRecord,
  createCommentRecord,
  deleteCommentReactionRecord,
  deleteCommentRecord,
  getCommentOwnerRecord,
  listCommentRecords,
} from "@/lib/db/comments";
import type { CreateCommentInput } from "@/lib/validators/comments";

export async function createComment(input: CreateCommentInput, authorId: string) {
  const comment = await createCommentRecord({ ...input, authorId });
  return {
    ...comment,
    liked_by_current_user: false,
    owned_by_current_user: true,
  };
}

export async function getComments(postId: string) {
  return listCommentRecords(postId);
}

export async function deleteComment(commentId: string, userId: string) {
  await deleteCommentRecord(userId, commentId);
  return { id: commentId };
}

export async function likeComment(commentId: string, userId: string) {
  return createCommentReactionRecord(userId, commentId);
}

export async function unlikeComment(commentId: string, userId: string) {
  await deleteCommentReactionRecord(userId, commentId);
  return { id: commentId };
}

export async function getCommentOwner(commentId: string) {
  return getCommentOwnerRecord(commentId);
}
