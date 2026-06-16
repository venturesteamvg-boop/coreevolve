import { LibraryPageClient } from "@/components/library/library-page-client";
import { MediumShell } from "@/components/layout/navbar";
import { requireUser } from "@/lib/supabase/auth";
import { getBookmarks } from "@/services/bookmark-service";
import { getReadingHistory } from "@/services/reading-history-service";
import { getReadingLists } from "@/services/list-service";
import { getProfileById } from "@/services/profile-service";

export default async function BookmarksPage() {
  const user = await requireUser();
  const profile = await getProfileById(user.id).catch(() => null);
  const metadata = user.user_metadata as Record<string, unknown>;
  const displayName =
    profile?.full_name ||
    (metadata.full_name as string | undefined) ||
    (metadata.name as string | undefined) ||
    (metadata.username as string | undefined) ||
    "You";
  const avatarUrl =
    profile?.avatar_url ||
    (metadata.avatar_url as string | undefined) ||
    (metadata.picture as string | undefined) ||
    null;
  const [bookmarks, history, lists] = await Promise.all([
    getBookmarks(user.id),
    getReadingHistory(user.id),
    getReadingLists(user.id).catch(() => []),
  ]);

  return (
    <MediumShell active="library">
      <LibraryPageClient
        displayName={displayName}
        avatarUrl={avatarUrl}
        bookmarks={bookmarks}
        history={history}
        lists={lists}
      />
    </MediumShell>
  );
}
