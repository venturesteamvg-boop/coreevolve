import { MediumShell } from "@/components/layout/navbar";
import { PostCard } from "@/components/shared/post-card";
import { getPostsByTag } from "@/services/posts";

export default async function TagPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const posts = await getPostsByTag(slug);

  return (
    <MediumShell active="home">
      <main className="mx-auto w-full max-w-[720px] px-5 py-10 md:px-8 md:py-14">
        <div className="border-b border-[#E6E6E6] pb-8">
          <p className="text-[15px] text-[#6B6B6B]">Topic</p>
          <h1 className="mt-3 text-[36px] font-bold leading-tight tracking-tight text-[#242424] md:text-[42px]">
            {slug}
          </h1>
          <p className="mt-4 text-[17px] leading-7 text-[#6B6B6B] md:text-[18px]">
            Stories and reflections tagged with {slug}.
          </p>
        </div>
        <section>
          {posts.length > 0 ? (
            posts.map((post) => <PostCard key={post.id} post={post} />)
          ) : (
            <div className="mt-10 flex min-h-[220px] items-center justify-center bg-[#F9F9F9] px-6 text-center md:min-h-[240px] md:px-8">
              <div>
                <h2 className="text-[20px] font-bold text-[#242424]">
                  No stories here yet
                </h2>
                <p className="mt-3 text-[16px] text-[#6B6B6B]">
                  New stories for this topic will appear here.
                </p>
              </div>
            </div>
          )}
        </section>
      </main>
    </MediumShell>
  );
}
