import { z } from "zod";
import { jsonOk, withApiHandler } from "@/lib/api/errors";
import { usernameSchema } from "@/lib/validators/profiles";
import { getProfileByUsername, getProfilePosts } from "@/services/profile-service";

const pageSchema = z.coerce.number().int().min(1).default(1);

export const GET = withApiHandler(
  async (request: Request, context: { params: Promise<{ username: string }> }) => {
    const { username } = await context.params;
    const profile = await getProfileByUsername(usernameSchema.parse(username));
    const page = pageSchema.parse(new URL(request.url).searchParams.get("page") ?? "1");
    const posts = await getProfilePosts(profile.id, page);

    return jsonOk({ profile, posts });
  },
);
