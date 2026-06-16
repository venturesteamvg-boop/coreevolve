import Link from "next/link";
import { FileText, Search, Sparkles } from "lucide-react";
import { MediumShell } from "@/components/layout/navbar";
import { DefaultAvatar } from "@/components/shared/default-avatar";
import { PostCard } from "@/components/shared/post-card";
import { searchEverything } from "@/services/search-service";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q = "" } = await searchParams;
  const query = q.trim().slice(0, 80);
  const results = await searchEverything(query, 12);
  const hasAnyResults =
    results.stories.length > 0 ||
    results.people.length > 0 ||
    results.publications.length > 0 ||
    results.topics.length > 0;

  return (
    <MediumShell active="home" rightRail={<SearchRightRail query={query} />}>
      <main className="mx-auto w-full max-w-[1040px] px-5 py-8 md:px-12 md:py-12 xl:px-14">
        <form
          action="/search"
          className="mb-8 flex h-14 items-center gap-3 rounded-full border border-[#E6E6E6] bg-white px-5 text-[#242424] md:hidden"
        >
          <Search className="h-5 w-5 shrink-0" />
          <input
            name="q"
            defaultValue={query}
            placeholder="Search"
            className="min-w-0 flex-1 bg-transparent text-[17px] outline-none placeholder:text-[#8A8A8A]"
          />
        </form>

        <h1 className="max-w-[900px] text-[34px] font-extrabold leading-tight tracking-tight text-[#242424] md:text-[44px]">
          <span className="text-[#8A8A8A]">Results for </span>
          {query || "Search"}
        </h1>

        <div className="mt-9 overflow-x-auto border-b border-[#E6E6E6] md:mt-12">
          <div className="flex min-w-max gap-8 text-[15px] text-[#6B6B6B]">
            <span className="border-b border-[#242424] pb-3 font-medium text-[#242424]">
              Stories
            </span>
            <span className="pb-3">People</span>
            <span className="pb-3">Publications</span>
            <span className="pb-3">Topics</span>
            <span className="pb-3">Lists</span>
          </div>
        </div>

        {query ? (
          <div className="mt-6">
            {hasAnyResults ? (
              <div className="space-y-10">
                {results.stories.length > 0 ? (
                  <section>
                    {results.stories.map((post) => (
                      <PostCard key={post.id} post={post} />
                    ))}
                  </section>
                ) : (
                  <NoStoryResults />
                )}

                <ProfileResults title="People" profiles={results.people} />
                <ProfileResults title="Publications" profiles={results.publications} />
                <TopicResults topics={results.topics} />
              </div>
            ) : (
              <NoSearchResults />
            )}
          </div>
        ) : (
          <div className="mt-14 text-[18px] leading-7 text-[#6B6B6B]">
            Search for stories, people, publications, and topics.
          </div>
        )}
      </main>
    </MediumShell>
  );
}

function NoSearchResults() {
  return (
    <div className="mt-14 text-[18px] leading-8 text-[#6B6B6B]">
      <p>Make sure all words are spelled correctly.</p>
      <p>Try different keywords.</p>
      <p>Try more general keywords.</p>
    </div>
  );
}

function NoStoryResults() {
  return (
    <div className="border-b border-[#E6E6E6] py-10 text-[17px] leading-7 text-[#6B6B6B]">
      No stories or blogs found for this search.
    </div>
  );
}

function ProfileResults({
  title,
  profiles,
}: {
  title: string;
  profiles: Awaited<ReturnType<typeof searchEverything>>["people"];
}) {
  if (profiles.length === 0) {
    return null;
  }

  return (
    <section className="border-b border-[#E6E6E6] pb-8">
      <h2 className="mb-5 text-[22px] font-bold text-[#242424]">{title}</h2>
      <div className="space-y-5">
        {profiles.map((profile) => (
          <Link
            key={profile.id}
            href={`/profile/${profile.username}`}
            className="flex items-start gap-4"
          >
            <DefaultAvatar
              name={profile.full_name}
              src={profile.avatar_url}
              size="lg"
              variant={title === "Publications" ? "publication" : "person"}
            />
            <span>
              <span className="flex items-center gap-2 text-[18px] font-bold text-[#242424]">
                {profile.full_name}
                {profile.is_verified_author ? (
                  <Sparkles className="h-4 w-4 fill-[#4B7DFF] text-[#4B7DFF]" />
                ) : null}
              </span>
              {profile.bio ? (
                <span className="mt-1 line-clamp-2 block text-[15px] leading-6 text-[#6B6B6B]">
                  {profile.bio}
                </span>
              ) : null}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

function TopicResults({
  topics,
}: {
  topics: Awaited<ReturnType<typeof searchEverything>>["topics"];
}) {
  if (topics.length === 0) {
    return null;
  }

  return (
    <section className="border-b border-[#E6E6E6] pb-8">
      <h2 className="mb-5 text-[22px] font-bold text-[#242424]">Topics</h2>
      <div className="space-y-4">
        {topics.map((topic) => (
          <Link
            key={topic.id}
            href={`/tag/${topic.slug}`}
            className="flex items-center gap-4 text-[18px] text-[#242424]"
          >
            <FileText className="h-5 w-5 text-[#6B6B6B]" />
            {topic.name}
          </Link>
        ))}
      </div>
    </section>
  );
}

function SearchRightRail({ query }: { query: string }) {
  return (
    <div>
      <h2 className="text-[16px] font-bold text-[#242424]">Search</h2>
      <p className="mt-4 text-[14px] leading-6 text-[#6B6B6B]">
        {query
          ? "Results come from published stories, profiles, and topics in Supabase."
          : "Type a keyword to search CoreEvolve."}
      </p>
    </div>
  );
}
