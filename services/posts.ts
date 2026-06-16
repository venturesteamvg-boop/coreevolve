import { ApiError } from "@/lib/api/errors";
import { listPublishedPosts, getPostBySlugRecord } from "@/lib/db/posts";
import type { Post, Tag } from "@/types/database";

export type PostPreview = Pick<
  Post,
  | "id"
  | "public_id"
  | "author_id"
  | "title"
  | "slug"
  | "excerpt"
  | "reading_time"
  | "published_at"
  | "cover_image_url"
  | "likes_count"
  | "comments_count"
> & {
  author_name: string;
  author_avatar_url: string | null;
  publication_name: string;
  author_username: string;
  tags: string[];
};

export type PostDetail = PostPreview & Pick<Post, "content" | "bookmarks_count" | "views_count">;

type ProfileRelation = {
  username: string | null;
  full_name: string | null;
  avatar_url: string | null;
} | null;

type PostTagRelation = {
  tags: Pick<Tag, "name" | "slug"> | null;
};

type PublishedPostRecord = Post & {
  profiles?: ProfileRelation;
  post_tags?: PostTagRelation[] | null;
};

export function mapPublishedPost(post: PublishedPostRecord): PostPreview {
  const authorName =
    post.profiles?.full_name || post.profiles?.username || "CoreEvolve writer";
  const authorUsername = post.profiles?.username || "coreevolve";

  return {
    id: post.id,
    public_id: post.public_id,
    author_id: post.author_id,
    title: post.title,
    slug: post.slug,
    excerpt: post.excerpt,
    reading_time: post.reading_time,
    published_at: post.published_at,
    cover_image_url: post.cover_image_url,
    likes_count: post.likes_count,
    comments_count: post.comments_count,
    author_name: authorName,
    author_avatar_url: post.profiles?.avatar_url ?? null,
    author_username: authorUsername,
    publication_name: authorName,
    tags:
      post.post_tags
        ?.map((postTag) => postTag.tags?.slug)
        .filter((tag): tag is string => Boolean(tag)) ?? [],
  };
}

export async function getFeedPosts(): Promise<PostPreview[]> {
  const result = await listPublishedPosts({
    page: 1,
    pageSize: 10,
    sort: "latest",
  });

  return (result.posts as PublishedPostRecord[]).map(mapPublishedPost);
}

export async function getPostBySlug(slug: string): Promise<PostDetail | null> {
  try {
    const post = (await getPostBySlugRecord(slug)) as PublishedPostRecord;
    return {
      ...mapPublishedPost(post),
      content: post.content,
      bookmarks_count: post.bookmarks_count,
      views_count: post.views_count,
    };
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return null;
    }

    throw error;
  }
}

export async function getPostsByTag(slug: string): Promise<PostPreview[]> {
  const result = await listPublishedPosts({
    page: 1,
    pageSize: 10,
    sort: "latest",
    tag: slug,
  });

  return (result.posts as PublishedPostRecord[]).map(mapPublishedPost);
}
