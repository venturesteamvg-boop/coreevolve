import {
  listReportsForReviewRecord,
  moderateCommentRecord,
  moderatePostRecord,
  updateReportStatusRecord,
} from "@/lib/db/admin";

export async function listReportsForReview() {
  return listReportsForReviewRecord();
}

export async function updateReportStatus(reportId: string, status: "pending" | "reviewed" | "resolved") {
  return updateReportStatusRecord(reportId, status);
}

export async function moderatePost(postId: string, status: "draft" | "published" | "archived") {
  return moderatePostRecord(postId, status);
}

export async function moderateComment(commentId: string, status: "visible" | "hidden" | "reported") {
  return moderateCommentRecord(commentId, status);
}
