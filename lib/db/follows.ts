import { throwDbError } from "@/lib/db/errors";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/service-role";

export async function createFollowRecord(followerId: string, followingId: string) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("follows")
    .insert({ follower_id: followerId, following_id: followingId })
    .select()
    .single();

  throwDbError(error);
  return data;
}

export async function deleteFollowRecord(followerId: string, followingId: string) {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("follows")
    .delete()
    .eq("follower_id", followerId)
    .eq("following_id", followingId);

  throwDbError(error);
}

export async function getFollowCountsRecord(profileId: string) {
  const supabase = createSupabaseServiceRoleClient() ?? (await createSupabaseServerClient());
  const [{ count: followersCount, error: followersError }, { count: followingCount, error: followingError }] =
    await Promise.all([
      supabase
        .from("follows")
        .select("id", { count: "exact", head: true })
        .eq("following_id", profileId),
      supabase
        .from("follows")
        .select("id", { count: "exact", head: true })
        .eq("follower_id", profileId),
    ]);

  throwDbError(followersError);
  throwDbError(followingError);

  return {
    followersCount: followersCount ?? 0,
    followingCount: followingCount ?? 0,
  };
}
