import { ApiError } from "@/lib/api/errors";
import { throwDbError } from "@/lib/db/errors";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function listTagsRecord() {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("tags").select("*").order("name");

  throwDbError(error);
  return data ?? [];
}

export async function getTagBySlugRecord(slug: string) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("tags").select("*").eq("slug", slug).maybeSingle();

  throwDbError(error);

  if (!data) {
    throw new ApiError(404, "TAG_NOT_FOUND", "Tag not found.");
  }

  return data;
}
