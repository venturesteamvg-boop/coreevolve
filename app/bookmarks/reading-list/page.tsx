import { Bookmark, MessageCircle, MoreHorizontal, ThumbsUp } from "lucide-react";
import { LibraryStoryRow } from "@/components/library/library-page-client";
import { MediumShell } from "@/components/layout/navbar";
import { DefaultAvatar } from "@/components/shared/default-avatar";
import { requireUser } from "@/lib/supabase/auth";
import { getBookmarks } from "@/services/bookmark-service";
import { getProfileById } from "@/services/profile-service";
import type { LibraryPost } from "@/types/library";

export default async function ReadingListPage() {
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
  const bookmarks = await getBookmarks(user.id);
  const posts = bookmarks.map((bookmark) => bookmark.posts).filter((post): post is LibraryPost => Boolean(post));

  return (
    <MediumShell active="library">
      <main className="mx-auto w-full max-w-[760px] px-5 py-10 md:px-8 md:py-14">
        <div className="flex items-center gap-5">
          <DefaultAvatar name={displayName} src={avatarUrl} size="lg" />
          <div>
            <h2 className="text-[18px] font-medium text-[#242424]">{displayName}</h2>
            <p className="mt-1 flex items-center gap-2 text-[15px] text-[#6B6B6B]">
              {posts.length} {posts.length === 1 ? "story" : "stories"} <span>private</span>
            </p>
          </div>
        </div>

        <h1 className="mt-10 text-[34px] font-bold tracking-tight text-[#242424] md:mt-12 md:text-[36px]">
          Reading list
        </h1>

        <div className="relative mt-8 flex items-center justify-between border-y border-[#E6E6E6] py-4 text-[#CFCFCF]">
          <div className="flex items-center gap-6 md:gap-8">
            <ThumbsUp className="h-5 w-5" />
            <MessageCircle className="h-5 w-5 fill-current" />
          </div>
          <ReadingListMenu />
        </div>

        <div className="mt-8 border-l-4 border-[#F2F2F2] pl-4 md:pl-6">
          <input
            placeholder="Add a note..."
            className="h-12 w-full rounded-[4px] bg-[#F9F9F9] px-4 text-[15px] italic outline-none placeholder:text-[#8A8A8A] md:h-14 md:px-5 md:text-[16px]"
          />
        </div>

        <section className="mt-8">
          {posts.length > 0 ? (
            posts.map((post) => <LibraryStoryRow key={post.id} post={post} />)
          ) : (
            <div className="border border-dashed border-[#DADADA] bg-[#FCFCFC] px-6 py-12 text-center md:px-8 md:py-14">
              <h2 className="text-[22px] font-bold text-[#242424]">No saved stories yet</h2>
              <p className="mt-3 text-[15px] text-[#6B6B6B]">
                Bookmark an article and it will appear in this reading list.
              </p>
            </div>
          )}
        </section>
      </main>
    </MediumShell>
  );
}

function ReadingListMenu() {
  return (
    <div className="group relative">
      <button type="button" className="cursor-pointer p-2 text-[#6B6B6B]">
        <MoreHorizontal className="h-5 w-5" />
      </button>
      <div className="invisible absolute right-0 top-11 z-20 w-48 rounded-[4px] bg-white py-3 text-[15px] text-[#6B6B6B] opacity-0 shadow-[0_2px_16px_rgba(0,0,0,0.14)] transition group-hover:visible group-hover:opacity-100">
        {["Copy link", "Edit list info", "Remove items", "Make list public", "Reorder items", "Hide responses"].map(
          (item) => (
            <button key={item} type="button" className="block w-full cursor-pointer px-5 py-2.5 text-left hover:bg-[#F9F9F9]">
              {item}
            </button>
          ),
        )}
      </div>
      <Bookmark className="absolute -left-16 top-3 h-5 w-5 fill-[#6B6B6B] text-[#6B6B6B]" />
    </div>
  );
}
