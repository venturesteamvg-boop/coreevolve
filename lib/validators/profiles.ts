import { z } from "zod";

export const usernameSchema = z.string().trim().min(3).max(30).regex(/^[a-zA-Z0-9_]+$/);

export const updateProfileSchema = z.object({
  username: usernameSchema.optional(),
  full_name: z.string().trim().min(1).max(120).optional(),
  bio: z.string().trim().max(500).optional().nullable(),
  avatar_url: z.string().url().optional().nullable(),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
