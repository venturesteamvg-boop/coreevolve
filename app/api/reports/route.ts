import { requireApiUser } from "@/lib/api/auth";
import { jsonOk, withApiHandler } from "@/lib/api/errors";
import { createReportSchema } from "@/lib/validators/reports";
import { createReport } from "@/services/report-service";

export const POST = withApiHandler(async (request: Request) => {
  const user = await requireApiUser();
  const payload = createReportSchema.parse(await request.json());
  const report = await createReport(payload, user.id);

  return jsonOk(report, 201);
});
