import { z } from "zod";
import { requireApiUser } from "@/lib/api/auth";
import { ApiError, jsonOk, withApiHandler } from "@/lib/api/errors";
import { addReadingListItemSchema } from "@/lib/validators/lists";
import { addReadingListItem } from "@/services/list-service";

const listIdSchema = z.string().uuid();

export const POST = withApiHandler(
  async (request: Request, context: { params: Promise<{ id: string }> }) => {
    const user = await requireApiUser();
    const { id } = await context.params;
    const payload = addReadingListItemSchema.parse(await request.json());
    const item = await addReadingListItem(user.id, listIdSchema.parse(id), payload.postId);

    if (!item) {
      throw new ApiError(404, "LIST_NOT_FOUND", "List not found.");
    }

    return jsonOk(item, 201);
  },
);
