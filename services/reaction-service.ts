import {
  createReactionRecord,
  deleteReactionRecord,
  getPostReactionCount,
  getReactionRecord,
} from "@/lib/db/reactions";

export async function likePost(userId: string, postId: string) {
  await createReactionRecord(userId, postId);
  const likesCount = await getPostReactionCount(postId);
  return { postId, liked: true, likesCount };
}

export async function unlikePost(userId: string, postId: string) {
  await deleteReactionRecord(userId, postId);
  const likesCount = await getPostReactionCount(postId);
  return { postId, liked: false, likesCount };
}

export async function getPostReactionState(userId: string, postId: string) {
  const [reaction, likesCount] = await Promise.all([
    getReactionRecord(userId, postId),
    getPostReactionCount(postId),
  ]);
  return { postId, liked: Boolean(reaction), likesCount };
}
