import { requireApiUser } from "@/lib/api/auth";
import { jsonOk, withApiHandler } from "@/lib/api/errors";
import { createBookmarkSchema } from "@/lib/validators/bookmarks";
import { createBookmark, getBookmarks } from "@/services/bookmark-service";

export const GET = withApiHandler(async () => {
  const user = await requireApiUser();
  const bookmarks = await getBookmarks(user.id);

  return jsonOk(bookmarks);
});

export const POST = withApiHandler(async (request: Request) => {
  const user = await requireApiUser();
  const payload = createBookmarkSchema.parse(await request.json());
  const bookmark = await createBookmark(user.id, payload.postId);

  return jsonOk(bookmark, 201);
});
