import { requireApiUser } from "@/lib/api/auth";
import { jsonOk, withApiHandler } from "@/lib/api/errors";
import { updateProfileSchema } from "@/lib/validators/profiles";
import { updateProfile } from "@/services/profile-service";

export const PATCH = withApiHandler(async (request: Request) => {
  const user = await requireApiUser();
  const payload = updateProfileSchema.parse(await request.json());
  const profile = await updateProfile(user.id, payload);

  return jsonOk(profile);
});
