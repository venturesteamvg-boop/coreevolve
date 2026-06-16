import { MediumStoryComposer } from "@/components/editor/medium-story-composer";
import { requireUser } from "@/lib/supabase/auth";
import { getProfileById } from "@/services/profile-service";

export default async function NewStoryPage() {
  const user = await requireUser();
  const profile = await getProfileById(user.id).catch(() => null);
  const metadata = user.user_metadata as Record<string, unknown>;
  const username = profile?.username ?? (metadata.username as string | undefined) ?? "profile";
  const displayName =
    profile?.full_name ??
    (metadata.full_name as string | undefined) ??
    (metadata.name as string | undefined) ??
    username;
  const avatarUrl =
    profile?.avatar_url ??
    (typeof metadata.avatar_url === "string"
      ? metadata.avatar_url
      : typeof metadata.picture === "string"
        ? metadata.picture
        : null);

  return <MediumStoryComposer displayName={displayName} avatarUrl={avatarUrl} />;
}
