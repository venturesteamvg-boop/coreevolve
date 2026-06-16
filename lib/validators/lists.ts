import { z } from "zod";

export const createReadingListSchema = z.object({
  name: z.string().trim().min(1).max(60),
  description: z.string().trim().max(240).optional().nullable(),
  isPrivate: z.boolean().default(true),
});

export const addReadingListItemSchema = z.object({
  postId: z.string().uuid(),
});

export type CreateReadingListInput = z.infer<typeof createReadingListSchema>;
export type AddReadingListItemInput = z.infer<typeof addReadingListItemSchema>;
