import { z } from "zod";
import { requireApiUser } from "@/lib/api/auth";
import { jsonOk, withApiHandler } from "@/lib/api/errors";
import { unlikePost } from "@/services/reaction-service";

const postIdSchema = z.string().uuid();

export const DELETE = withApiHandler(
  async (_request: Request, context: { params: Promise<{ postId: string }> }) => {
    const user = await requireApiUser();
    const { postId } = await context.params;
    const result = await unlikePost(user.id, postIdSchema.parse(postId));

    return jsonOk(result);
  },
);
