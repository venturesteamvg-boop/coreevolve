import { jsonOk, withApiHandler } from "@/lib/api/errors";
import { getTags } from "@/services/tag-service";

export const GET = withApiHandler(async () => {
  const tags = await getTags();
  return jsonOk(tags);
});
