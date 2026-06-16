import { createReportRecord } from "@/lib/db/reports";
import type { CreateReportInput } from "@/lib/validators/reports";

export async function createReport(input: CreateReportInput, reporterId: string) {
  return createReportRecord({ ...input, reporterId });
}
