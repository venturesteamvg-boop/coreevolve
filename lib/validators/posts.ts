import { z } from "zod";

const tiptapNodeSchema: z.ZodType<unknown> = z.lazy(() =>
  z.object({
    type: z.string().min(1),
    attrs: z.record(z.string(), z.unknown()).optional(),
    content: z.array(tiptapNodeSchema).optional(),
    text: z.string().optional(),
    marks: z.array(z.object({ type: z.string().min(1), attrs: z.record(z.string(), z.unknown()).optional() })).optional(),
  }),
);

export const tiptapContentSchema = z.object({
  type: z.literal("doc"),
  content: z.array(tiptapNodeSchema).optional().default([]),
});

export const createPostSchema = z.object({
  title: z.string().trim().min(1).max(180),
  excerpt: z.string().trim().max(500).optional().nullable(),
  content: tiptapContentSchema,
  cover_image_url: z.string().url().optional().nullable(),
  visibility: z.enum(["public", "private"]).optional().default("public"),
  tagIds: z.array(z.string().uuid()).max(5).optional().default([]),
});

export const updatePostSchema = z.object({
  title: z.string().trim().min(1).max(180).optional(),
  excerpt: z.string().trim().max(500).optional().nullable(),
  content: tiptapContentSchema.optional(),
  cover_image_url: z.string().url().optional().nullable(),
  status: z.enum(["draft", "published", "archived"]).optional(),
  visibility: z.enum(["public", "private"]).optional(),
  tagIds: z.array(z.string().uuid()).max(5).optional(),
});

export const listPostsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
  sort: z.enum(["latest", "trending"]).default("latest"),
  tag: z.string().trim().min(1).max(80).optional(),
  q: z.string().trim().min(1).max(120).optional(),
});

export type CreatePostInput = z.infer<typeof createPostSchema>;
export type UpdatePostInput = z.infer<typeof updatePostSchema>;
export type ListPostsQuery = z.infer<typeof listPostsQuerySchema>;
