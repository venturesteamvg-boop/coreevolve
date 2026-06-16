import { requireApiUser } from "@/lib/api/auth";
import { jsonOk, withApiHandler } from "@/lib/api/errors";
import { upsertReadingHistorySchema } from "@/lib/validators/reading-history";
import {
  clearReadingHistory,
  getReadingHistory,
  saveReadingProgress,
} from "@/services/reading-history-service";

export const GET = withApiHandler(async () => {
  const user = await requireApiUser();
  const history = await getReadingHistory(user.id);

  return jsonOk(history);
});

export const POST = withApiHandler(async (request: Request) => {
  const user = await requireApiUser();
  const payload = upsertReadingHistorySchema.parse(await request.json());
  const history = await saveReadingProgress(user.id, payload.postId, payload.readProgress);

  return jsonOk(history, 201);
});

export const DELETE = withApiHandler(async () => {
  const user = await requireApiUser();
  const result = await clearReadingHistory(user.id);

  return jsonOk(result);
});
