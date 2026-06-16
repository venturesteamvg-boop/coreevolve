import { z } from "zod";
import { requireApiAdmin } from "@/lib/api/auth";
import { jsonOk, withApiHandler } from "@/lib/api/errors";
import { listReportsForReview, updateReportStatus } from "@/services/admin-service";

const updateReportStatusSchema = z.object({
  reportId: z.string().uuid(),
  status: z.enum(["pending", "reviewed", "resolved"]),
});

export const GET = withApiHandler(async () => {
  await requireApiAdmin();
  const reports = await listReportsForReview();

  return jsonOk(reports);
});

export const PATCH = withApiHandler(async (request: Request) => {
  await requireApiAdmin();
  const payload = updateReportStatusSchema.parse(await request.json());
  const report = await updateReportStatus(payload.reportId, payload.status);

  return jsonOk(report);
});
