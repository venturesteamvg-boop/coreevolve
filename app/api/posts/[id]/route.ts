import { z } from "zod";
import { requireApiUser } from "@/lib/api/auth";
import { jsonOk, withApiHandler } from "@/lib/api/errors";
import { updatePostSchema } from "@/lib/validators/posts";
import { deletePost, getPublishedPostBySlug, updatePost } from "@/services/post-service";

const idSchema = z.string().uuid();
const slugSchema = z.string().min(1).max(120);

export const GET = withApiHandler(
  async (_request: Request, context: { params: Promise<{ id: string }> }) => {
    const { id } = await context.params;
    const slug = slugSchema.parse(id);
    const post = await getPublishedPostBySlug(slug);

    return jsonOk(post);
  },
);

export const PATCH = withApiHandler(
  async (request: Request, context: { params: Promise<{ id: string }> }) => {
    await requireApiUser();
    const { id } = await context.params;
    const postId = idSchema.parse(id);
    const payload = updatePostSchema.parse(await request.json());
    const post = await updatePost(postId, payload);

    return jsonOk(post);
  },
);

export const DELETE = withApiHandler(
  async (_request: Request, context: { params: Promise<{ id: string }> }) => {
    await requireApiUser();
    const { id } = await context.params;
    const result = await deletePost(idSchema.parse(id));

    return jsonOk(result);
  },
);
