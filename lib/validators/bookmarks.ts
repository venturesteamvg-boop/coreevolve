import { z } from "zod";

export const createBookmarkSchema = z.object({
  postId: z.string().uuid(),
});

export type CreateBookmarkInput = z.infer<typeof createBookmarkSchema>;
