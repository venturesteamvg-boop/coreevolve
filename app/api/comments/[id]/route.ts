import { z } from "zod";
import { requireApiUser } from "@/lib/api/auth";
import { jsonOk, withApiHandler } from "@/lib/api/errors";
import { deleteComment } from "@/services/comment-service";

const idSchema = z.string().uuid();

export const DELETE = withApiHandler(
  async (_request: Request, context: { params: Promise<{ id: string }> }) => {
    const user = await requireApiUser();
    const { id } = await context.params;
    const result = await deleteComment(idSchema.parse(id), user.id);

    return jsonOk(result);
  },
);
