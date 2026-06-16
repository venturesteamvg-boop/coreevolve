import {
  listNotificationRecords,
  markNotificationReadRecord,
} from "@/lib/db/notifications";

export async function getNotifications(userId: string) {
  return listNotificationRecords(userId);
}

export async function markNotificationRead(userId: string, notificationId: string) {
  return markNotificationReadRecord(userId, notificationId);
}
