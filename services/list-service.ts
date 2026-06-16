import {
  addReadingListItemRecord,
  createReadingListRecord,
  listReadingListRecords,
} from "@/lib/db/lists";
import type { CreateReadingListInput } from "@/lib/validators/lists";

export async function createReadingList(userId: string, input: CreateReadingListInput) {
  return createReadingListRecord(userId, input);
}

export async function getReadingLists(userId: string) {
  return listReadingListRecords(userId);
}

export async function addReadingListItem(userId: string, listId: string, postId: string) {
  return addReadingListItemRecord(userId, listId, postId);
}
