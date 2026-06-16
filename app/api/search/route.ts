import { z } from "zod";
import { jsonOk, withApiHandler } from "@/lib/api/errors";
import { searchEverything } from "@/services/search-service";

const searchQuerySchema = z.object({
  q: z.string().trim().max(80).default(""),
  limit: z.coerce.number().int().min(1).max(12).default(6),
});

export const GET = withApiHandler(async (request: Request) => {
  const query = searchQuerySchema.parse(
    Object.fromEntries(new URL(request.url).searchParams),
  );
  const results = await searchEverything(query.q, query.limit);

  return jsonOk(results);
});
