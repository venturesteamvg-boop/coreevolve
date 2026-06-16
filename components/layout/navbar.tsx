import { MediumShellClient } from "@/components/layout/medium-shell-client";
import { getCurrentUser } from "@/lib/supabase/auth";
import { getProfileById } from "@/services/profile-service";

export type MediumNavKey = "home" | "library" | "profile" | "stories";

type MediumShellProps = {
  active: MediumNavKey;
  children: React.ReactNode;
  rightRail?: React.ReactNode;
};

export async function Navbar() {
  return (
    <MediumShell active="home">
      <div />
    </MediumShell>
  );
}

export async function MediumShell({ active, children, rightRail }: MediumShellProps) {
  const user = await getCurrentUser();
  const profile = user ? await getProfileById(user.id).catch(() => null) : null;
  const metadata = (user?.user_metadata ?? {}) as Record<string, unknown>;
  const username =
    profile?.username ?? (metadata.username as string | undefined) ?? "profile";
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

  return (
    <MediumShellClient
      active={active}
      username={username}
      displayName={displayName}
      avatarUrl={avatarUrl}
      rightRail={rightRail}
    >
      {children}
    </MediumShellClient>
  );
}
