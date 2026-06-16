export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type UserRole = "reader" | "author" | "admin";
export type PostStatus = "draft" | "published" | "archived";
export type PostVisibility = "public" | "private";
export type CommentStatus = "visible" | "hidden" | "reported";
export type ReportStatus = "pending" | "reviewed" | "resolved";
export type NotificationType = "follow" | "comment" | "like" | "bookmark";

export type Profile = {
  id: string;
  username: string;
  full_name: string;
  bio: string | null;
  avatar_url: string | null;
  role: UserRole;
  is_verified_author: boolean;
  verification_label: string | null;
  followers_count: number;
  following_count: number;
  posts_count: number;
  created_at: string;
  updated_at: string;
};

export type Post = {
  id: string;
  public_id: string;
  author_id: string;
  title: string;
  slug: string;
  content: Json;
  excerpt: string | null;
  cover_image_url: string | null;
  status: PostStatus;
  visibility: PostVisibility;
  reading_time: number;
  views_count: number;
  likes_count: number;
  comments_count: number;
  bookmarks_count: number;
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

export type Tag = {
  id: string;
  name: string;
  slug: string;
  created_at: string;
};

export type PostTag = {
  id: string;
  post_id: string;
  tag_id: string;
  created_at: string;
};

export type Comment = {
  id: string;
  post_id: string;
  user_id: string;
  parent_id: string | null;
  content: string;
  likes_count: number;
  status: CommentStatus;
  created_at: string;
  updated_at: string;
};

export type Reaction = {
  id: string;
  user_id: string;
  post_id: string;
  created_at: string;
};

export type CommentReaction = {
  id: string;
  user_id: string;
  comment_id: string;
  created_at: string;
};

export type Bookmark = {
  id: string;
  user_id: string;
  post_id: string;
  created_at: string;
};

export type ReadingList = {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  is_private: boolean;
  created_at: string;
  updated_at: string;
};

export type ReadingListItem = {
  id: string;
  list_id: string;
  post_id: string;
  created_at: string;
};

export type Follow = {
  id: string;
  follower_id: string;
  following_id: string;
  created_at: string;
};

export type Report = {
  id: string;
  reporter_id: string;
  post_id: string | null;
  comment_id: string | null;
  reason: string;
  status: ReportStatus;
  created_at: string;
};

export type ReadingHistory = {
  id: string;
  user_id: string;
  post_id: string;
  read_progress: number;
  last_read_at: string;
};

export type Notification = {
  id: string;
  user_id: string;
  actor_id: string | null;
  type: NotificationType;
  entity_id: string | null;
  is_read: boolean;
  created_at: string;
};
