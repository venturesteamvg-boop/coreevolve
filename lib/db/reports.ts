import { throwDbError } from "@/lib/db/errors";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { CreateReportInput } from "@/lib/validators/reports";

export async function createReportRecord(input: CreateReportInput & { reporterId: string }) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("reports")
    .insert({
      reporter_id: input.reporterId,
      post_id: input.postId ?? null,
      comment_id: input.commentId ?? null,
      reason: input.reason,
    })
    .select()
    .single();

  throwDbError(error);
  return data;
}
