import { z } from "zod";
import { requireApiUser } from "@/lib/api/auth";
import { jsonOk, withApiHandler } from "@/lib/api/errors";
import { archivePost } from "@/services/post-service";

const idSchema = z.string().uuid();

export const POST = withApiHandler(
  async (_request: Request, context: { params: Promise<{ id: string }> }) => {
    await requireApiUser();
    const { id } = await context.params;
    const post = await archivePost(idSchema.parse(id));

    return jsonOk(post);
  },
);
