import { requireApiUser } from "@/lib/api/auth";
import { ApiError, jsonOk, withApiHandler } from "@/lib/api/errors";
import { mediaBucketSchema } from "@/lib/validators/media";
import { uploadMedia } from "@/services/media-service";

export const POST = withApiHandler(async (request: Request) => {
  const user = await requireApiUser();
  const formData = await request.formData();
  const file = formData.get("file");
  const bucket = mediaBucketSchema.parse(formData.get("bucket") ?? "post-media");

  if (!(file instanceof File)) {
    throw new ApiError(400, "MISSING_FILE", "Upload requires a file field.");
  }

  if (bucket === "avatars" && !file.type.startsWith("image/")) {
    throw new ApiError(400, "AVATAR_REQUIRES_IMAGE", "Avatar uploads must be image files.");
  }

  const media = await uploadMedia(user.id, file, bucket);
  return jsonOk(media, 201);
});
