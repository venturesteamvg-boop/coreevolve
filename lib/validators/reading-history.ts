import { z } from "zod";

export const upsertReadingHistorySchema = z.object({
  postId: z.string().uuid(),
  readProgress: z.number().int().min(0).max(100).default(0),
});

export type UpsertReadingHistoryInput = z.infer<typeof upsertReadingHistorySchema>;
