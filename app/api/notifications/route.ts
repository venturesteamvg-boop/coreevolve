import { requireApiUser } from "@/lib/api/auth";
import { jsonOk, withApiHandler } from "@/lib/api/errors";
import { getNotifications } from "@/services/notification-service";

export const GET = withApiHandler(async () => {
  const user = await requireApiUser();
  const notifications = await getNotifications(user.id);

  return jsonOk(notifications);
});
