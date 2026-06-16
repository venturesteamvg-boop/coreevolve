import {
  clearReadingHistoryRecords,
  listReadingHistoryRecords,
  upsertReadingHistoryRecord,
} from "@/lib/db/reading-history";

export async function saveReadingProgress(userId: string, postId: string, readProgress: number) {
  return upsertReadingHistoryRecord(userId, postId, readProgress);
}

export async function getReadingHistory(userId: string) {
  return listReadingHistoryRecords(userId);
}

export async function clearReadingHistory(userId: string) {
  await clearReadingHistoryRecords(userId);
  return { cleared: true };
}
