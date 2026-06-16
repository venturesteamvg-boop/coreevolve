import { z } from "zod";
import { requireApiUser } from "@/lib/api/auth";
import { ApiError, jsonOk, withApiHandler } from "@/lib/api/errors";
import { createCommentSchema } from "@/lib/validators/comments";
import { createComment, getComments } from "@/services/comment-service";

const postIdSchema = z.string().uuid();

export const GET = withApiHandler(async (request: Request) => {
  const { searchParams } = new URL(request.url);
  const postId = searchParams.get("postId");

  if (!postId) {
    throw new ApiError(400, "MISSING_POST_ID", "postId query parameter is required.");
  }

  const comments = await getComments(postIdSchema.parse(postId));
  return jsonOk(comments);
});

export const POST = withApiHandler(async (request: Request) => {
  const user = await requireApiUser();
  const payload = createCommentSchema.parse(await request.json());
  const comment = await createComment(payload, user.id);

  return jsonOk(comment, 201);
});
