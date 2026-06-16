import { z } from "zod";

export const createReportSchema = z
  .object({
    postId: z.string().uuid().optional().nullable(),
    commentId: z.string().uuid().optional().nullable(),
    reason: z.string().trim().min(3).max(200),
  })
  .refine((value) => Boolean(value.postId) !== Boolean(value.commentId), {
    message: "Provide exactly one of postId or commentId.",
    path: ["postId"],
  });

export type CreateReportInput = z.infer<typeof createReportSchema>;
