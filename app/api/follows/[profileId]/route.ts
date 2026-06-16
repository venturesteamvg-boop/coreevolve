import { z } from "zod";
import { requireApiUser } from "@/lib/api/auth";
import { jsonOk, withApiHandler } from "@/lib/api/errors";
import { unfollowProfile } from "@/services/follow-service";

const profileIdSchema = z.string().uuid();

export const DELETE = withApiHandler(
  async (_request: Request, context: { params: Promise<{ profileId: string }> }) => {
    const user = await requireApiUser();
    const { profileId } = await context.params;
    const result = await unfollowProfile(user.id, profileIdSchema.parse(profileId));

    return jsonOk(result);
  },
);
