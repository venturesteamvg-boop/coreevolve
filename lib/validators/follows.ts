import { z } from "zod";

export const followProfileSchema = z.object({
  profileId: z.string().uuid(),
});

export type FollowProfileInput = z.infer<typeof followProfileSchema>;
