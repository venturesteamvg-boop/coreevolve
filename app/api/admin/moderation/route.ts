import { z } from "zod";
import { requireApiAdmin } from "@/lib/api/auth";
import { jsonOk, withApiHandler } from "@/lib/api/errors";
import { moderateComment, moderatePost } from "@/services/admin-service";

const moderationSchema = z.discriminatedUnion("target", [
  z.object({
    target: z.literal("post"),
    id: z.string().uuid(),
    status: z.enum(["draft", "published", "archived"]),
  }),
  z.object({
    target: z.literal("comment"),
    id: z.string().uuid(),
    status: z.enum(["visible", "hidden", "reported"]),
  }),
]);

export const PATCH = withApiHandler(async (request: Request) => {
  await requireApiAdmin();
  const payload = moderationSchema.parse(await request.json());
  const result =
    payload.target === "post"
      ? await moderatePost(payload.id, payload.status)
      : await moderateComment(payload.id, payload.status);

  return jsonOk(result);
});
