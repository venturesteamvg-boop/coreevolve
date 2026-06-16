import { requireApiUser } from "@/lib/api/auth";
import { jsonOk, withApiHandler } from "@/lib/api/errors";
import { createPostSchema, listPostsQuerySchema } from "@/lib/validators/posts";
import { createDraftPost, getPublishedPosts } from "@/services/post-service";

export const GET = withApiHandler(async (request: Request) => {
  const query = listPostsQuerySchema.parse(Object.fromEntries(new URL(request.url).searchParams));
  const posts = await getPublishedPosts(query);
  return jsonOk(posts);
});

export const POST = withApiHandler(async (request: Request) => {
  const user = await requireApiUser();
  const payload = createPostSchema.parse(await request.json());
  const post = await createDraftPost(payload, user.id);

  return jsonOk(post, 201);
});
