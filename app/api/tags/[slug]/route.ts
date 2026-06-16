import { z } from "zod";
import { jsonOk, withApiHandler } from "@/lib/api/errors";
import { getTagBySlug } from "@/services/tag-service";

const slugSchema = z.string().min(1).max(120);

export const GET = withApiHandler(
  async (_request: Request, context: { params: Promise<{ slug: string }> }) => {
    const { slug } = await context.params;
    const tag = await getTagBySlug(slugSchema.parse(slug));

    return jsonOk(tag);
  },
);
