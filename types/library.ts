import type { Post, Profile, ReadingHistory, ReadingList } from "@/types/database";

export type LibraryPost = Pick<
  Post,
  | "id"
  | "public_id"
  | "title"
  | "slug"
  | "excerpt"
  | "cover_image_url"
  | "likes_count"
  | "comments_count"
  | "reading_time"
  | "published_at"
> & {
  author_name: string;
  author_avatar_url: string | null;
  publication_name: string;
  author_username: string;
};

export type BookmarkWithPost = {
  id: string;
  post_id: string;
  created_at: string;
  posts: LibraryPost | null;
};

export type ReadingHistoryWithPost = Pick<ReadingHistory, "id" | "post_id" | "read_progress" | "last_read_at"> & {
  posts: LibraryPost | null;
};

export type ReadingListSummary = Pick<
  ReadingList,
  "id" | "name" | "description" | "is_private" | "created_at"
> & {
  item_count: number;
};

export type PostWithProfileRecord = Post & {
  profiles?: Pick<Profile, "username" | "full_name" | "avatar_url"> | null;
};
