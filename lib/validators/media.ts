import { z } from "zod";

export const mediaBucketSchema = z.enum(["avatars", "post-media"]);

export const allowedMediaTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "video/mp4",
  "video/webm",
]);

export const maxUploadBytes = 10 * 1024 * 1024;
