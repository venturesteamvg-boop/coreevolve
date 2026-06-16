"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FileText, Search, Tag } from "lucide-react";
import { DefaultAvatar } from "@/components/shared/default-avatar";
import { useClickOutside } from "@/hooks/use-click-outside";
import type { SearchResults } from "@/services/search-service";

type ApiResponse<T> = {
  data: T | null;
  error: { message: string } | null;
};

export function SearchBox() {
  const router = useRouter();
  const [query, setQuery] = React.useState("");
  const [results, setResults] = React.useState<SearchResults | null>(null);
  const [isOpen, setIsOpen] = React.useState(false);
  const [isLoading, setIsLoading] = React.useState(false);
  const rootRef = React.useRef<HTMLDivElement | null>(null);

  useClickOutside(rootRef, () => setIsOpen(false), isOpen);

  React.useEffect(() => {
    const normalized = query.trim();

    if (normalized.length < 2) {
      return;
    }

    const controller = new AbortController();
    const timeout = window.setTimeout(() => {
      setIsLoading(true);
      fetch(`/api/search?q=${encodeURIComponent(normalized)}&limit=4`, {
        signal: controller.signal,
      })
        .then(async (response) => {
          if (!response.ok) {
            return null;
          }

          const result = (await response.json()) as ApiResponse<SearchResults>;
          return result.data;
        })
        .then((data) => setResults(data))
        .catch((error: unknown) => {
          if (!(error instanceof DOMException && error.name === "AbortError")) {
            setResults(null);
          }
        })
        .finally(() => setIsLoading(false));
    }, 180);

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [query]);

  function submitSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalized = query.trim();

    if (!normalized) {
      return;
    }

    setIsOpen(false);
    router.push(`/search?q=${encodeURIComponent(normalized)}`);
  }

  const hasResults =
    Boolean(results?.stories.length) ||
    Boolean(results?.people.length) ||
    Boolean(results?.publications.length) ||
    Boolean(results?.topics.length);

  return (
    <div ref={rootRef} className="relative hidden w-full max-w-[360px] md:block">
      <form
        onSubmit={submitSearch}
        className="flex h-12 items-center gap-3 rounded-full bg-[#F2F2F2] px-4 text-[#242424] transition shadow-[0_1px_8px_rgba(0,0,0,0.08)]"
      >
        <Search data-preserve-color="true" className="h-5 w-5 shrink-0 text-[#008080]" />
        <input
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          placeholder="Search"
          className="h-full min-w-0 flex-1 bg-transparent text-[16px] text-[#242424] outline-none placeholder:text-[#6B6B6B]"
          aria-label="Search"
        />
      </form>
      {isOpen && query.trim().length >= 2 ? (
        <div className="absolute left-0 top-[58px] z-50 w-[420px] rounded-[4px] border border-[#E6E6E6] bg-white shadow-[0_3px_18px_rgba(0,0,0,0.14)]">
          <div className="absolute left-10 top-[-8px] h-4 w-4 rotate-45 border-l border-t border-[#E6E6E6] bg-white" />
          <div className="relative max-h-[min(620px,calc(100vh-120px))] overflow-y-auto px-5 py-5">
            {isLoading && !results ? (
              <p className="py-5 text-[14px] text-[#6B6B6B]">Searching...</p>
            ) : hasResults && results ? (
              <SearchSuggestions results={results} onNavigate={() => setIsOpen(false)} />
            ) : (
              <div className="py-5 text-[15px] leading-6 text-[#6B6B6B]">
                No matching stories found.
                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    router.push(`/search?q=${encodeURIComponent(query.trim())}`);
                  }}
                  className="mt-3 block text-[#1A8917]"
                >
                  See full search results
                </button>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function SearchSuggestions({
  results,
  onNavigate,
}: {
  results: SearchResults;
  onNavigate: () => void;
}) {
  return (
    <div className="space-y-5">
      <SuggestionSection title="Stories" visible={results.stories.length > 0}>
        {results.stories.map((story) => (
          <Link
            key={story.id}
            href={`/post/${story.slug}`}
            onClick={onNavigate}
            className="flex items-start gap-3 py-2 text-[#242424] hover:text-[#1A8917]"
          >
            <span className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-[3px] bg-[#242424] text-[12px] font-bold text-white">
              {story.publication_name.slice(0, 1)}
            </span>
            <span>
              <span className="block text-[17px] font-medium leading-6">{story.title}</span>
              <span className="mt-0.5 block text-[13px] text-[#6B6B6B]">
                {story.author_name}
              </span>
            </span>
          </Link>
        ))}
      </SuggestionSection>

      <SuggestionSection title="People" visible={results.people.length > 0}>
        {results.people.map((person) => (
          <Link
            key={person.id}
            href={`/profile/${person.username}`}
            onClick={onNavigate}
            className="flex items-center gap-3 py-2 text-[18px] text-[#242424] hover:text-[#1A8917]"
          >
            <DefaultAvatar name={person.full_name} src={person.avatar_url} size="sm" />
            {person.full_name}
          </Link>
        ))}
      </SuggestionSection>

      <SuggestionSection title="Publications" visible={results.publications.length > 0}>
        {results.publications.map((publication) => (
          <Link
            key={publication.id}
            href={`/profile/${publication.username}`}
            onClick={onNavigate}
            className="flex items-center gap-3 py-2 text-[18px] text-[#242424] hover:text-[#1A8917]"
          >
            <DefaultAvatar
              name={publication.full_name}
              src={publication.avatar_url}
              size="sm"
              variant="publication"
            />
            {publication.full_name}
          </Link>
        ))}
      </SuggestionSection>

      <SuggestionSection title="Topics" visible={results.topics.length > 0}>
        {results.topics.map((topic) => (
          <Link
            key={topic.id}
            href={`/tag/${topic.slug}`}
            onClick={onNavigate}
            className="flex items-center gap-4 py-2 text-[18px] text-[#242424] hover:text-[#1A8917]"
          >
            <FileText className="h-5 w-5 text-[#6B6B6B]" />
            {topic.name}
          </Link>
        ))}
      </SuggestionSection>
      <Link
        href={`/search?q=${encodeURIComponent(results.query)}`}
        onClick={onNavigate}
        className="flex items-center gap-3 border-t border-[#E6E6E6] pt-4 text-[15px] text-[#1A8917]"
      >
        <Tag className="h-4 w-4" />
        Search all results for {results.query}
      </Link>
    </div>
  );
}

function SuggestionSection({
  title,
  visible,
  children,
}: {
  title: string;
  visible: boolean;
  children: React.ReactNode;
}) {
  if (!visible) {
    return null;
  }

  return (
    <section>
      <h2 className="text-[15px] uppercase tracking-[0.12em] text-[#6B6B6B]">{title}</h2>
      <div className="mt-3 border-t border-[#E6E6E6] pt-3">{children}</div>
    </section>
  );
}
