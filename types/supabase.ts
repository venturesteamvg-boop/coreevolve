import type {
  Bookmark,
  Comment,
  CommentReaction,
  Follow,
  Notification,
  Post,
  PostTag,
  Profile,
  Reaction,
  ReadingList,
  ReadingListItem,
  ReadingHistory,
  Report,
  Tag,
  UserRole,
  PostStatus,
  PostVisibility,
  CommentStatus,
  ReportStatus,
  NotificationType,
} from "@/types/database";

type Insert<T, TOptional extends keyof T = never> = Omit<T, TOptional> & Partial<Pick<T, TOptional>>;

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: Insert<Profile, "created_at" | "updated_at" | "role" | "is_verified_author" | "verification_label" | "followers_count" | "following_count" | "posts_count" | "bio" | "avatar_url">;
        Update: Partial<Omit<Profile, "id" | "created_at" | "updated_at">>;
        Relationships: [];
      };
      posts: {
        Row: Post;
        Insert: Insert<Post, "id" | "public_id" | "excerpt" | "cover_image_url" | "status" | "visibility" | "reading_time" | "views_count" | "likes_count" | "comments_count" | "bookmarks_count" | "published_at" | "created_at" | "updated_at">;
        Update: Partial<Omit<Post, "id" | "author_id" | "created_at" | "updated_at">>;
        Relationships: [];
      };
      tags: {
        Row: Tag;
        Insert: Insert<Tag, "id" | "created_at">;
        Update: Partial<Omit<Tag, "id" | "created_at">>;
        Relationships: [];
      };
      post_tags: {
        Row: PostTag;
        Insert: Insert<PostTag, "id" | "created_at">;
        Update: never;
        Relationships: [];
      };
      comments: {
        Row: Comment;
        Insert: Insert<Comment, "id" | "likes_count" | "status" | "created_at" | "updated_at">;
        Update: Partial<Pick<Comment, "content" | "status" | "likes_count">>;
        Relationships: [];
      };
      reactions: {
        Row: Reaction;
        Insert: Insert<Reaction, "id" | "created_at">;
        Update: never;
        Relationships: [];
      };
      comment_reactions: {
        Row: CommentReaction;
        Insert: Insert<CommentReaction, "id" | "created_at">;
        Update: never;
        Relationships: [];
      };
      bookmarks: {
        Row: Bookmark;
        Insert: Insert<Bookmark, "id" | "created_at">;
        Update: never;
        Relationships: [];
      };
      reading_lists: {
        Row: ReadingList;
        Insert: Insert<ReadingList, "id" | "description" | "is_private" | "created_at" | "updated_at">;
        Update: Partial<Pick<ReadingList, "name" | "description" | "is_private">>;
        Relationships: [];
      };
      reading_list_items: {
        Row: ReadingListItem;
        Insert: Insert<ReadingListItem, "id" | "created_at">;
        Update: never;
        Relationships: [];
      };
      follows: {
        Row: Follow;
        Insert: Insert<Follow, "id" | "created_at">;
        Update: never;
        Relationships: [];
      };
      reports: {
        Row: Report;
        Insert: Insert<Report, "id" | "status" | "created_at">;
        Update: Partial<Pick<Report, "status">>;
        Relationships: [];
      };
      reading_history: {
        Row: ReadingHistory;
        Insert: Insert<ReadingHistory, "id" | "read_progress" | "last_read_at">;
        Update: Partial<Pick<ReadingHistory, "read_progress" | "last_read_at">>;
        Relationships: [];
      };
      notifications: {
        Row: Notification;
        Insert: Insert<Notification, "id" | "actor_id" | "entity_id" | "is_read" | "created_at">;
        Update: Partial<Pick<Notification, "is_read">>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: {
      user_role: UserRole;
      post_status: PostStatus;
      post_visibility: PostVisibility;
      comment_status: CommentStatus;
      report_status: ReportStatus;
      notification_type: NotificationType;
    };
    CompositeTypes: Record<string, never>;
  };
};
