import {
  createBookmarkRecord,
  deleteBookmarkRecord,
  listBookmarkRecords,
} from "@/lib/db/bookmarks";

export async function createBookmark(userId: string, postId: string) {
  return createBookmarkRecord(userId, postId);
}

export async function deleteBookmark(userId: string, postId: string) {
  await deleteBookmarkRecord(userId, postId);
  return { postId };
}

export async function getBookmarks(userId: string) {
  return listBookmarkRecords(userId);
}
