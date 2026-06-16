import Link from "next/link";
import { MoreHorizontal } from "lucide-react";
import { MediumShell } from "@/components/layout/navbar";
import { requireUser } from "@/lib/supabase/auth";
import { getAuthorPosts, getStoryMeta } from "@/services/post-service";

export default async function EditorPage() {
  const user = await requireUser();
  const stories = await getAuthorPosts(user.id).catch(() => []);
  const draftCount = stories.filter((story) => story.status === "draft").length;
  const publishedCount = stories.filter((story) => story.status === "published").length;

  return (
    <MediumShell active="stories">
      <main className="mx-auto w-full max-w-[1040px] px-5 py-10 md:px-8 md:py-16">
        <div className="flex items-center justify-between gap-5">
          <h1 className="text-[36px] font-bold leading-tight tracking-tight text-[#242424] md:text-[42px]">
            Stories
          </h1>
          <Link
            href="/new-story"
            className="shrink-0 rounded-full border border-[#242424] px-4 py-2 text-[15px] text-[#242424] transition hover:bg-[#F9F9F9] md:px-6 md:py-3 md:text-[16px]"
          >
            Write a story
          </Link>
        </div>

        <div className="mt-10 overflow-x-auto border-b border-[#E6E6E6] text-[16px] text-[#6B6B6B] md:mt-12">
          <div className="flex min-w-max gap-7 md:gap-8">
          {[
            `Drafts ${draftCount}`,
            "Scheduled",
            `Published ${publishedCount}`,
            "Unlisted",
            "Submissions",
          ].map((tab, index) => (
            <span
              key={tab}
              className={
                index === 0
                  ? "border-b border-[#242424] pb-4 font-medium text-[#242424]"
                  : "pb-4"
              }
            >
              {tab}
            </span>
          ))}
          </div>
        </div>

        <div className="mt-10 grid grid-cols-[1fr_32px] gap-6 text-[15px] text-[#6B6B6B] md:grid-cols-[1fr_160px_160px_32px]">
          <span>Latest</span>
          <span className="hidden md:block">Publication</span>
          <span className="hidden md:block">Status</span>
          <span />
        </div>

        <section className="mt-2">
          {stories.length > 0 ? (
            stories.map((story) => (
              <article
                key={story.id}
                className="grid grid-cols-[1fr_32px] gap-6 border-b border-[#E6E6E6] py-8 md:grid-cols-[1fr_160px_160px_32px]"
              >
                <div className="flex min-w-0 items-center gap-4 md:gap-5">
                  <div className="flex h-[58px] w-[72px] shrink-0 items-center justify-center rounded-[2px] bg-[#F7F4EC] font-serif text-2xl italic text-[#242424] md:h-[70px] md:w-[86px] md:text-3xl">
                    {(story.title.trim()[0] ?? "C").toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-[18px] font-bold text-[#242424]">{story.title}</h2>
                    <p className="mt-2 text-[14px] text-[#6B6B6B]">{getStoryMeta(story)}</p>
                  </div>
                </div>
                <span className="hidden self-center text-[14px] text-[#6B6B6B] md:block">
                  -
                </span>
                <span className="hidden self-center capitalize text-[14px] text-[#6B6B6B] md:block">
                  {story.status}
                </span>
                <MoreHorizontal className="self-center text-[#6B6B6B]" />
              </article>
            ))
          ) : (
            <div className="mt-8 flex min-h-[260px] items-center justify-center border border-dashed border-[#DADADA] bg-[#FCFCFC] px-8 text-center">
              <div>
                <h2 className="text-[22px] font-bold text-[#242424]">No stories yet</h2>
                <p className="mt-3 text-[16px] text-[#6B6B6B]">
                  Drafts and published stories from your account will appear here.
                </p>
                <Link
                  href="/new-story"
                  className="mt-6 inline-flex rounded-full bg-[#242424] px-5 py-2 text-[15px] text-white"
                >
                  Start writing
                </Link>
              </div>
            </div>
          )}
        </section>
      </main>
    </MediumShell>
  );
}
