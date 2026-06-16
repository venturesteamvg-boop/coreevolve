import { z } from "zod";
import { requireApiUser } from "@/lib/api/auth";
import { jsonOk, withApiHandler } from "@/lib/api/errors";
import { markNotificationRead } from "@/services/notification-service";

const idSchema = z.string().uuid();

export const POST = withApiHandler(
  async (_request: Request, context: { params: Promise<{ id: string }> }) => {
    const user = await requireApiUser();
    const { id } = await context.params;
    const notification = await markNotificationRead(user.id, idSchema.parse(id));

    return jsonOk(notification);
  },
);
