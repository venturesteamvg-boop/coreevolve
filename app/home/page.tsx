import Link from "next/link";
import { MediumShell } from "@/components/layout/navbar";
import { PostCard } from "@/components/shared/post-card";
import { getFeedPosts } from "@/services/posts";
import { getTags } from "@/services/tag-service";

export default async function HomePage() {
  const [posts, tags] = await Promise.all([getFeedPosts(), getTags()]);

  return (
    <MediumShell active="home" rightRail={<HomeRightRail tags={tags} />}>
      <main className="mx-auto w-full max-w-[1040px] px-5 py-8 md:px-12 md:py-12 xl:px-14">
        <div className="border-b border-[#E6E6E6]">
          <div className="flex gap-8 text-[17px] text-[#6B6B6B] md:text-[15px]">
            <span className="border-b border-[#242424] pb-3 font-medium text-[#242424]">
              For you
            </span>
            <span className="pb-3">Featured</span>
          </div>
        </div>
        <section>
          {posts.length > 0 ? (
            posts.map((post) => <PostCard key={post.id} post={post} />)
          ) : (
            <EmptyFeed />
          )}
        </section>
      </main>
    </MediumShell>
  );
}

function HomeRightRail({
  tags,
}: {
  tags: Awaited<ReturnType<typeof getTags>>;
}) {
  return (
    <div className="space-y-8">
      <section>
        <h2 className="text-[16px] font-bold text-[#242424]">Recommended topics</h2>
        {tags.length > 0 ? (
          <div className="mt-4 flex flex-wrap gap-2">
            {tags.map((tag) => (
              <Link
                key={tag.id}
                href={`/tag/${tag.slug}`}
                className="rounded-full bg-[#F2F2F2] px-4 py-2 text-[14px] text-[#242424]"
              >
                {tag.name}
              </Link>
            ))}
          </div>
        ) : (
          <p className="mt-4 text-[14px] leading-6 text-[#6B6B6B]">
            Topics will appear after you add tags in Supabase.
          </p>
        )}
      </section>
    </div>
  );
}

function EmptyFeed() {
  return (
    <div className="mt-12 flex min-h-[360px] items-center justify-center border border-dashed border-[#DADADA] bg-[#FCFCFC] px-8 text-center">
      <div className="max-w-[420px]">
        <h2 className="text-[24px] font-bold tracking-tight text-[#242424]">
          No stories yet
        </h2>
        <p className="mt-3 text-[16px] leading-7 text-[#6B6B6B]">
          Published posts from Supabase will show here once they exist.
        </p>
        <Link
          href="/new-story"
          className="mt-6 inline-flex rounded-full border border-[#242424] px-5 py-2 text-[15px] text-[#242424] transition hover:bg-[#242424] hover:text-white"
        >
          Write a story
        </Link>
      </div>
    </div>
  );
}
