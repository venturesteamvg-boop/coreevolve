import { throwDbError } from "@/lib/db/errors";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { CreateReadingListInput } from "@/lib/validators/lists";
import type { ReadingListSummary } from "@/types/library";

export async function createReadingListRecord(userId: string, input: CreateReadingListInput) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("reading_lists")
    .insert({
      user_id: userId,
      name: input.name,
      description: input.description || null,
      is_private: input.isPrivate,
    })
    .select()
    .single();

  throwDbError(error);
  return data;
}

export async function listReadingListRecords(userId: string) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("reading_lists")
    .select("id, name, description, is_private, created_at, reading_list_items(id)")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  throwDbError(error);

  return ((data ?? []) as unknown as Array<{
    id: string;
    name: string;
    description: string | null;
    is_private: boolean;
    created_at: string;
    reading_list_items?: Array<{ id: string }> | null;
  }>).map(
    (list): ReadingListSummary => ({
      id: list.id,
      name: list.name,
      description: list.description,
      is_private: list.is_private,
      created_at: list.created_at,
      item_count: list.reading_list_items?.length ?? 0,
    }),
  );
}

export async function addReadingListItemRecord(userId: string, listId: string, postId: string) {
  const supabase = await createSupabaseServerClient();
  const { data: list, error: listError } = await supabase
    .from("reading_lists")
    .select("id")
    .eq("id", listId)
    .eq("user_id", userId)
    .maybeSingle();

  throwDbError(listError);

  if (!list) {
    return null;
  }

  const { data, error } = await supabase
    .from("reading_list_items")
    .insert({ list_id: listId, post_id: postId })
    .select()
    .single();

  throwDbError(error);
  return data;
}
