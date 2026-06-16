import { ApiError } from "@/lib/api/errors";
import { throwDbError } from "@/lib/db/errors";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { CreatePostInput, ListPostsQuery, UpdatePostInput } from "@/lib/validators/posts";
import type { Json } from "@/types/database";
import type { Database } from "@/types/supabase";

export async function postSlugExists(slug: string) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("posts")
    .select("id")
    .eq("slug", slug)
    .maybeSingle();

  throwDbError(error);
  return Boolean(data);
}

export async function createPostRecord(input: CreatePostInput & { authorId: string; slug: string; readingTime: number }) {
  const supabase = await createSupabaseServerClient();
  const { tagIds, authorId, readingTime, ...postInput } = input;
  const { data, error } = await supabase
    .from("posts")
    .insert({
      author_id: authorId,
      title: postInput.title,
      slug: postInput.slug,
      excerpt: postInput.excerpt ?? null,
      content: postInput.content as Json,
      cover_image_url: postInput.cover_image_url ?? null,
      visibility: postInput.visibility,
      reading_time: readingTime,
      status: "draft",
      published_at: null,
    })
    .select()
    .single();

  throwDbError(error);

  if (!data) {
    throw new ApiError(500, "POST_CREATE_FAILED", "Post was not created.");
  }

  if (tagIds.length > 0) {
    await replacePostTags(data.id, tagIds);
  }

  return data;
}

export async function listPublishedPosts(query: ListPostsQuery) {
  const supabase = await createSupabaseServerClient();
  const from = (query.page - 1) * query.pageSize;
  const to = from + query.pageSize - 1;

  const selectFields = query.tag
    ? "*, profiles(username, full_name, avatar_url), post_tags!inner(tags!inner(name, slug))"
    : "*, profiles(username, full_name, avatar_url), post_tags(tags(name, slug))";

  let request = supabase
    .from("posts")
    .select(selectFields, { count: "exact" })
    .eq("status", "published")
    .eq("visibility", "public");

  if (query.q) {
    request = request.textSearch("search_vector", query.q, {
      type: "websearch",
      config: "english",
    });
  }

  if (query.tag) {
    request = request.eq("post_tags.tags.slug", query.tag);
  }

  if (query.sort === "trending") {
    request = request.order("likes_count", { ascending: false }).order("published_at", { ascending: false });
  } else {
    request = request.order("published_at", { ascending: false });
  }

  const { data, error, count } = await request.range(from, to);

  throwDbError(error);
  return { posts: data ?? [], page: query.page, pageSize: query.pageSize, total: count ?? 0 };
}

export async function listAuthorPostsRecord(authorId: string) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("posts")
    .select("*")
    .eq("author_id", authorId)
    .order("updated_at", { ascending: false });

  throwDbError(error);
  return data ?? [];
}

export async function getPostBySlugRecord(slug: string) {
  const supabase = await createSupabaseServerClient();
  const locator = parsePostLocator(slug);
  let request = supabase
    .from("posts")
    .select("*, profiles(username, full_name, avatar_url), post_tags(tags(name, slug))")
    .eq("status", "published")
    .eq("visibility", "public");

  request = locator.publicId
    ? request.eq("public_id", locator.publicId)
    : request.eq("slug", locator.slug);

  const { data, error } = await request.maybeSingle();

  throwDbError(error);

  if (!data) {
    throw new ApiError(404, "POST_NOT_FOUND", "Post not found.");
  }

  return data;
}

function parsePostLocator(value: string) {
  const match = value.match(/^(.*)-([a-f0-9]{10})$/i);

  if (!match) {
    return { slug: value, publicId: null };
  }

  return { slug: match[1], publicId: match[2] };
}

export async function getPostByIdRecord(id: string) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("posts").select("*").eq("id", id).maybeSingle();

  throwDbError(error);

  if (!data) {
    throw new ApiError(404, "POST_NOT_FOUND", "Post not found.");
  }

  return data;
}

export async function updatePostRecord(id: string, input: UpdatePostInput & { readingTime?: number }) {
  const supabase = await createSupabaseServerClient();
  const { tagIds, readingTime, ...fields } = input;
  const updatePayload: Database["public"]["Tables"]["posts"]["Update"] = {};

  if (fields.title !== undefined) updatePayload.title = fields.title;
  if (fields.excerpt !== undefined) updatePayload.excerpt = fields.excerpt ?? null;
  if (fields.content !== undefined) updatePayload.content = fields.content as Json;
  if (fields.cover_image_url !== undefined) updatePayload.cover_image_url = fields.cover_image_url ?? null;
  if (fields.status !== undefined) updatePayload.status = fields.status;
  if (fields.visibility !== undefined) updatePayload.visibility = fields.visibility;
  if (readingTime !== undefined) updatePayload.reading_time = readingTime;

  const { data, error } = await supabase
    .from("posts")
    .update(updatePayload)
    .eq("id", id)
    .select()
    .single();

  throwDbError(error);

  if (tagIds) {
    await replacePostTags(id, tagIds);
  }

  return data;
}

export async function publishPostRecord(id: string) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("posts")
    .update({
      status: "published",
      published_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select()
    .single();

  throwDbError(error);
  return data;
}

export async function archivePostRecord(id: string) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("posts")
    .update({ status: "archived" })
    .eq("id", id)
    .select()
    .single();

  throwDbError(error);
  return data;
}

export async function deletePostRecord(id: string) {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("posts").delete().eq("id", id);
  throwDbError(error);
}

export async function replacePostTags(postId: string, tagIds: string[]) {
  const supabase = await createSupabaseServerClient();
  const deleteResult = await supabase.from("post_tags").delete().eq("post_id", postId);
  throwDbError(deleteResult.error);

  if (tagIds.length === 0) {
    return;
  }

  const insertResult = await supabase.from("post_tags").insert(
    tagIds.map((tagId) => ({
      post_id: postId,
      tag_id: tagId,
      created_at: new Date().toISOString(),
    })),
  );
  throwDbError(insertResult.error);
}
