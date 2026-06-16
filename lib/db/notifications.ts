import { throwDbError } from "@/lib/db/errors";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Notification, Profile } from "@/types/database";

export type NotificationWithActor = Notification & {
  actor: Pick<Profile, "username" | "full_name" | "avatar_url"> | null;
};

export async function listNotificationRecords(userId: string) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(30);

  throwDbError(error);

  const notifications = data ?? [];
  const actorIds = notifications
    .map((notification) => notification.actor_id)
    .filter((id): id is string => Boolean(id));

  if (actorIds.length === 0) {
    return notifications.map((notification) => ({
      ...notification,
      actor: null,
    })) as NotificationWithActor[];
  }

  const { data: actors, error: actorError } = await supabase
    .from("profiles")
    .select("id, username, full_name, avatar_url")
    .in("id", actorIds);

  throwDbError(actorError);

  const actorById = new Map((actors ?? []).map((actor) => [actor.id, actor]));

  return notifications.map((notification) => {
    const actor = notification.actor_id ? actorById.get(notification.actor_id) : null;

    return {
      ...notification,
      actor: actor
        ? {
            username: actor.username,
            full_name: actor.full_name,
            avatar_url: actor.avatar_url,
          }
        : null,
    };
  }) as NotificationWithActor[];
}

export async function markNotificationReadRecord(userId: string, notificationId: string) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("id", notificationId)
    .eq("user_id", userId)
    .select()
    .single();

  throwDbError(error);
  return data;
}
