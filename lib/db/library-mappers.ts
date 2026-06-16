import type { PostWithProfileRecord, LibraryPost } from "@/types/library";

export function mapLibraryPost(post: PostWithProfileRecord | null | undefined): LibraryPost | null {
  if (!post) {
    return null;
  }

  const authorName =
    post.profiles?.full_name || post.profiles?.username || "CoreEvolve writer";
  const authorUsername = post.profiles?.username || "coreevolve";

  return {
    id: post.id,
    public_id: post.public_id,
    title: post.title,
    slug: post.slug,
    excerpt: post.excerpt,
    cover_image_url: post.cover_image_url,
    likes_count: post.likes_count,
    comments_count: post.comments_count,
    reading_time: post.reading_time,
    published_at: post.published_at,
    author_name: authorName,
    author_avatar_url: post.profiles?.avatar_url ?? null,
    author_username: authorUsername,
    publication_name: authorName,
  };
}
