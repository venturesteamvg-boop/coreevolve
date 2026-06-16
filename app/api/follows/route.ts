import { requireApiUser } from "@/lib/api/auth";
import { jsonOk, withApiHandler } from "@/lib/api/errors";
import { followProfileSchema } from "@/lib/validators/follows";
import { followProfile } from "@/services/follow-service";

export const POST = withApiHandler(async (request: Request) => {
  const user = await requireApiUser();
  const payload = followProfileSchema.parse(await request.json());
  const follow = await followProfile(user.id, payload.profileId);

  return jsonOk(follow, 201);
});
