import { ApiError } from "@/lib/api/errors";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { allowedMediaTypes, maxUploadBytes } from "@/lib/validators/media";

export async function uploadMedia(userId: string, file: File, bucket: "avatars" | "post-media") {
  if (!allowedMediaTypes.has(file.type)) {
    throw new ApiError(400, "UNSUPPORTED_MEDIA_TYPE", "Unsupported media type.");
  }

  if (file.size > maxUploadBytes) {
    throw new ApiError(400, "FILE_TOO_LARGE", "File must be 10MB or smaller.");
  }

  const extension = file.name.split(".").pop()?.toLowerCase() || "bin";
  const path = `${userId}/${crypto.randomUUID()}.${extension}`;
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.storage.from(bucket).upload(path, file, {
    contentType: file.type,
    upsert: false,
  });

  if (error) {
    throw new ApiError(500, "MEDIA_UPLOAD_FAILED", error.message);
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from(bucket).getPublicUrl(path);

  return { bucket, path, publicUrl };
}
