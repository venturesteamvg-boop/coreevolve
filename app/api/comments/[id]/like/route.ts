import { z } from "zod";
import { requireApiUser } from "@/lib/api/auth";
import { jsonOk, withApiHandler } from "@/lib/api/errors";
import { likeComment, unlikeComment } from "@/services/comment-service";

const idSchema = z.string().uuid();

export const POST = withApiHandler(
  async (_request: Request, context: { params: Promise<{ id: string }> }) => {
    const user = await requireApiUser();
    const { id } = await context.params;
    const reaction = await likeComment(idSchema.parse(id), user.id);

    return jsonOk(reaction, 201);
  },
);

export const DELETE = withApiHandler(
  async (_request: Request, context: { params: Promise<{ id: string }> }) => {
    const user = await requireApiUser();
    const { id } = await context.params;
    const result = await unlikeComment(idSchema.parse(id), user.id);

    return jsonOk(result);
  },
);
