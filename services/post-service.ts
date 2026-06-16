import { generateUniqueSlug } from "@/lib/utils/slug";
import { calculateReadingTime } from "@/lib/utils/reading-time";
import {
  archivePostRecord,
  createPostRecord,
  deletePostRecord,
  getPostByIdRecord,
  getPostBySlugRecord,
  listAuthorPostsRecord,
  listPublishedPosts,
  postSlugExists,
  publishPostRecord,
  updatePostRecord,
} from "@/lib/db/posts";
import type { CreatePostInput, ListPostsQuery, UpdatePostInput } from "@/lib/validators/posts";
import type { Post } from "@/types/database";

export async function createDraftPost(input: CreatePostInput, authorId: string) {
  const slug = await generateUniqueSlug(input.title, postSlugExists);
  const readingTime = calculateReadingTime(input.content);

  return createPostRecord({
    ...input,
    authorId,
    slug,
    readingTime,
  });
}

export async function getPublishedPosts(query: ListPostsQuery) {
  return listPublishedPosts(query);
}

export async function getAuthorPosts(authorId: string) {
  return listAuthorPostsRecord(authorId);
}

export function getStoryMeta(post: Pick<Post, "reading_time" | "content" | "updated_at">) {
  const wordCount = countWords(post.content);
  const updatedLabel = new Intl.RelativeTimeFormat("en", { numeric: "auto" }).format(
    Math.ceil((new Date(post.updated_at).getTime() - Date.now()) / (1000 * 60 * 60 * 24)),
    "day",
  );

  return `${post.reading_time || 1} min read (${wordCount} ${wordCount === 1 ? "word" : "words"}) · Updated ${updatedLabel}`;
}

function countWords(content: unknown): number {
  if (!content || typeof content !== "object") {
    return 0;
  }

  const text: string[] = [];
  const visit = (node: unknown) => {
    if (!node || typeof node !== "object") {
      return;
    }

    const record = node as { text?: unknown; content?: unknown };
    if (typeof record.text === "string") {
      text.push(record.text);
    }

    if (Array.isArray(record.content)) {
      record.content.forEach(visit);
    }
  };

  visit(content);
  return text.join(" ").trim().split(/\s+/).filter(Boolean).length;
}

export async function getPublishedPostBySlug(slug: string) {
  return getPostBySlugRecord(slug);
}

export async function updatePost(id: string, input: UpdatePostInput) {
  await getPostByIdRecord(id);
  const readingTime = input.content === undefined ? undefined : calculateReadingTime(input.content);
  return updatePostRecord(id, { ...input, readingTime });
}

export async function publishPost(id: string) {
  await getPostByIdRecord(id);
  return publishPostRecord(id);
}

export async function archivePost(id: string) {
  await getPostByIdRecord(id);
  return archivePostRecord(id);
}

export async function deletePost(id: string) {
  await getPostByIdRecord(id);
  await deletePostRecord(id);
  return { id };
}
