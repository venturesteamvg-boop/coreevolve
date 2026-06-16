import { throwDbError } from "@/lib/db/errors";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Post, Profile, Tag } from "@/types/database";

const POST_SELECT = "*, profiles(username, full_name, avatar_url), post_tags(tags(name, slug))";

type SearchPostRecord = Post & {
  profiles?: Pick<Profile, "username" | "full_name" | "avatar_url"> | null;
  post_tags?: Array<{ tags: Pick<Tag, "name" | "slug"> | null }> | null;
};

type SearchProfileRecord = Omit<Profile, "is_verified_author" | "verification_label"> & {
  is_verified_author?: boolean;
  verification_label?: string | null;
};

function normalizeSearchTerm(query: string) {
  return query.trim().replace(/\s+/g, " ").slice(0, 80);
}

function escapeLikePattern(value: string) {
  return value.replace(/[%_]/g, (match) => `\\${match}`);
}

export async function searchPostsRecord(query: string, limit = 10) {
  const searchTerm = normalizeSearchTerm(query);

  if (!searchTerm) {
    return [];
  }

  const supabase = await createSupabaseServerClient();
  const likeTerm = `%${escapeLikePattern(searchTerm)}%`;
  const [fullTextResult, titleResult, excerptResult] = await Promise.all([
    supabase
      .from("posts")
      .select(POST_SELECT)
      .eq("status", "published")
      .eq("visibility", "public")
      .textSearch("search_vector", searchTerm, {
        type: "websearch",
        config: "english",
      })
      .order("published_at", { ascending: false })
      .limit(limit),
    supabase
      .from("posts")
      .select(POST_SELECT)
      .eq("status", "published")
      .eq("visibility", "public")
      .ilike("title", likeTerm)
      .order("published_at", { ascending: false })
      .limit(limit),
    supabase
      .from("posts")
      .select(POST_SELECT)
      .eq("status", "published")
      .eq("visibility", "public")
      .ilike("excerpt", likeTerm)
      .order("published_at", { ascending: false })
      .limit(limit),
  ]);

  const missingSearchVector =
    fullTextResult.error?.message.includes("search_vector") ||
    fullTextResult.error?.message.includes("schema cache");

  if (!missingSearchVector) {
    throwDbError(fullTextResult.error);
  }

  throwDbError(titleResult.error);
  throwDbError(excerptResult.error);

  const byId = new Map<string, SearchPostRecord>();
  const fullTextPosts = missingSearchVector
    ? []
    : ((fullTextResult.data ?? []) as unknown as SearchPostRecord[]);
  const titlePosts = (titleResult.data ?? []) as unknown as SearchPostRecord[];
  const excerptPosts = (excerptResult.data ?? []) as unknown as SearchPostRecord[];

  for (const post of fullTextPosts) {
    byId.set(post.id, post);
  }

  for (const post of titlePosts) {
    byId.set(post.id, post);
  }

  for (const post of excerptPosts) {
    byId.set(post.id, post);
  }

  return Array.from(byId.values()).slice(0, limit);
}

export async function searchProfilesRecord(query: string, limit = 6) {
  const searchTerm = normalizeSearchTerm(query);

  if (!searchTerm) {
    return [];
  }

  const supabase = await createSupabaseServerClient();
  const likeTerm = `%${escapeLikePattern(searchTerm)}%`;
  const selectFields =
    "id, username, full_name, bio, avatar_url, role, followers_count, following_count, posts_count, created_at, updated_at";
  const [nameResult, usernameResult, bioResult] = await Promise.all([
    supabase
      .from("profiles")
      .select(selectFields)
      .ilike("full_name", likeTerm)
      .order("followers_count", { ascending: false })
      .limit(limit),
    supabase
      .from("profiles")
      .select(selectFields)
      .ilike("username", likeTerm)
      .order("followers_count", { ascending: false })
      .limit(limit),
    supabase
      .from("profiles")
      .select(selectFields)
      .ilike("bio", likeTerm)
      .order("followers_count", { ascending: false })
      .limit(limit),
  ]);

  throwDbError(nameResult.error);
  throwDbError(usernameResult.error);
  throwDbError(bioResult.error);

  const byId = new Map<string, SearchProfileRecord>();
  const nameProfiles = (nameResult.data ?? []) as SearchProfileRecord[];
  const usernameProfiles = (usernameResult.data ?? []) as SearchProfileRecord[];
  const bioProfiles = (bioResult.data ?? []) as SearchProfileRecord[];

  for (const profile of nameProfiles) {
    byId.set(profile.id, profile);
  }

  for (const profile of usernameProfiles) {
    byId.set(profile.id, profile);
  }

  for (const profile of bioProfiles) {
    byId.set(profile.id, profile);
  }

  return Array.from(byId.values())
    .map((profile) => ({
      ...profile,
      is_verified_author: profile.is_verified_author ?? false,
      verification_label: profile.verification_label ?? null,
    }))
    .slice(0, limit);
}

export async function searchTagsRecord(query: string, limit = 8) {
  const searchTerm = normalizeSearchTerm(query);

  if (!searchTerm) {
    return [];
  }

  const supabase = await createSupabaseServerClient();
  const likeTerm = `%${escapeLikePattern(searchTerm)}%`;
  const [nameResult, slugResult] = await Promise.all([
    supabase.from("tags").select("*").ilike("name", likeTerm).order("name").limit(limit),
    supabase.from("tags").select("*").ilike("slug", likeTerm).order("name").limit(limit),
  ]);

  throwDbError(nameResult.error);
  throwDbError(slugResult.error);

  const byId = new Map<string, Tag>();
  const nameTags = (nameResult.data ?? []) as Tag[];
  const slugTags = (slugResult.data ?? []) as Tag[];

  for (const tag of nameTags) {
    byId.set(tag.id, tag);
  }

  for (const tag of slugTags) {
    byId.set(tag.id, tag);
  }

  return Array.from(byId.values()).slice(0, limit);
}
