import { throwDbError } from "@/lib/db/errors";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function listReportsForReviewRecord() {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("reports")
    .select("*")
    .order("created_at", { ascending: false });

  throwDbError(error);
  return data ?? [];
}

export async function updateReportStatusRecord(reportId: string, status: "pending" | "reviewed" | "resolved") {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("reports")
    .update({ status })
    .eq("id", reportId)
    .select()
    .single();

  throwDbError(error);
  return data;
}

export async function moderatePostRecord(postId: string, status: "draft" | "published" | "archived") {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("posts")
    .update({ status })
    .eq("id", postId)
    .select()
    .single();

  throwDbError(error);
  return data;
}

export async function moderateCommentRecord(commentId: string, status: "visible" | "hidden" | "reported") {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("comments")
    .update({ status })
    .eq("id", commentId)
    .select()
    .single();

  throwDbError(error);
  return data;
}
