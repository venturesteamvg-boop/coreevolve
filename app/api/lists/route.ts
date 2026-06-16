import { requireApiUser } from "@/lib/api/auth";
import { jsonOk, withApiHandler } from "@/lib/api/errors";
import { createReadingListSchema } from "@/lib/validators/lists";
import { createReadingList, getReadingLists } from "@/services/list-service";

export const GET = withApiHandler(async () => {
  const user = await requireApiUser();
  const lists = await getReadingLists(user.id);

  return jsonOk(lists);
});

export const POST = withApiHandler(async (request: Request) => {
  const user = await requireApiUser();
  const payload = createReadingListSchema.parse(await request.json());
  const list = await createReadingList(user.id, payload);

  return jsonOk(list, 201);
});
