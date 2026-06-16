import type { User } from "@supabase/supabase-js";
import { ApiError } from "@/lib/api/errors";
import { throwDbError } from "@/lib/db/errors";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/service-role";
import type { UpdateProfileInput } from "@/lib/validators/profiles";

function cleanUsername(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 24);
}

function getAuthAvatarUrl(metadata: User["user_metadata"]) {
  if (typeof metadata.avatar_url === "string") {
    return metadata.avatar_url;
  }

  if (typeof metadata.picture === "string") {
    return metadata.picture;
  }

  return null;
}

export async function ensureProfileForUser(user: User) {
  const supabase = createSupabaseServiceRoleClient();

  if (!supabase) {
    return;
  }

  const { data: existing, error: existingError } = await supabase
    .from("profiles")
    .select("id, avatar_url")
    .eq("id", user.id)
    .maybeSingle();

  if (existingError) {
    throw existingError;
  }

  const metadata = user.user_metadata;
  const authAvatarUrl = getAuthAvatarUrl(metadata);

  if (existing) {
    if (!existing.avatar_url && authAvatarUrl) {
      const { error } = await supabase
        .from("profiles")
        .update({ avatar_url: authAvatarUrl })
        .eq("id", user.id);

      if (error) {
        throw error;
      }
    }

    return;
  }

  const emailPrefix = user.email?.split("@")[0] ?? "reader";
  const preferredUsername =
    typeof metadata.username === "string"
      ? metadata.username
      : typeof metadata.name === "string"
        ? metadata.name
        : emailPrefix;
  const usernameBase = cleanUsername(preferredUsername) || "reader";
  const username = `${usernameBase}_${user.id.slice(0, 8)}`;
  const fullName =
    typeof metadata.full_name === "string"
      ? metadata.full_name
      : typeof metadata.name === "string"
        ? metadata.name
        : usernameBase;
  const { error } = await supabase.from("profiles").insert({
    id: user.id,
    username,
    full_name: fullName,
    avatar_url: authAvatarUrl,
  });

  if (error) {
    throw error;
  }
}

export async function getProfileByIdRecord(userId: string) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle();

  throwDbError(error);
  return data;
}

export async function getProfileByUsernameRecord(username: string) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("username", username)
    .maybeSingle();

  throwDbError(error);

  if (!data) {
    throw new ApiError(404, "PROFILE_NOT_FOUND", "Profile not found.");
  }

  return data;
}

export async function getProfilePostsRecord(profileId: string, page = 1, pageSize = 10) {
  const supabase = await createSupabaseServerClient();
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  const { data, error, count } = await supabase
    .from("posts")
    .select("*, profiles(username, full_name, avatar_url), post_tags(tags(name, slug))", { count: "exact" })
    .eq("author_id", profileId)
    .eq("status", "published")
    .eq("visibility", "public")
    .order("published_at", { ascending: false })
    .range(from, to);

  throwDbError(error);
  return { posts: data ?? [], page, pageSize, total: count ?? 0 };
}

export async function updateProfileRecord(userId: string, input: UpdateProfileInput) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("profiles")
    .update(input)
    .eq("id", userId)
    .select()
    .single();

  throwDbError(error);
  return data;
}
