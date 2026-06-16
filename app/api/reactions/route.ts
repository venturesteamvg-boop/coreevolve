import { requireApiUser } from "@/lib/api/auth";
import { ApiError, jsonOk, withApiHandler } from "@/lib/api/errors";
import { createBookmarkSchema } from "@/lib/validators/bookmarks";
import { getPostReactionState, likePost } from "@/services/reaction-service";

export const GET = withApiHandler(async (request: Request) => {
  const user = await requireApiUser();
  const { searchParams } = new URL(request.url);
  const postId = searchParams.get("postId");

  if (!postId) {
    throw new ApiError(400, "MISSING_POST_ID", "postId query parameter is required.");
  }

  const reaction = await getPostReactionState(user.id, createBookmarkSchema.shape.postId.parse(postId));
  return jsonOk(reaction);
});

export const POST = withApiHandler(async (request: Request) => {
  const user = await requireApiUser();
  const payload = createBookmarkSchema.parse(await request.json());
  const reaction = await likePost(user.id, payload.postId);

  return jsonOk(reaction, 201);
});
