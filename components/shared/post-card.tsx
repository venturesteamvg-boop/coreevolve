"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Bookmark,
  Check,
  Flag,
  Lock,
  MessageCircle,
  MoreHorizontal,
  Sparkles,
  ThumbsUp,
} from "lucide-react";
import { CreateListModal } from "@/components/library/library-page-client";
import { useClickOutside } from "@/hooks/use-click-outside";
import { cn } from "@/lib/utils";
import type { Post } from "@/types/database";

type PostCardProps = {
  post: Pick<
    Post,
    | "id"
    | "title"
    | "slug"
    | "excerpt"
    | "cover_image_url"
    | "reading_time"
    | "published_at"
    | "likes_count"
    | "comments_count"
  > & {
    author_name?: string;
    author_username?: string;
    publication_name?: string;
  };
};

type ApiResponse<T> = {
  data: T | null;
  error: { code: string; message: string } | null;
};

type ReadingList = {
  id: string;
  name: string;
  is_private: boolean;
};

let bookmarkIdsPromise: Promise<Set<string>> | null = null;

async function loadBookmarkedPostIds() {
  bookmarkIdsPromise ??= fetch("/api/bookmarks")
    .then(async (response) => {
      if (!response.ok) {
        return new Set<string>();
      }

      const result = (await response.json()) as ApiResponse<Array<{ post_id: string }>>;
      return new Set(result.data?.map((bookmark) => bookmark.post_id) ?? []);
    })
    .catch(() => new Set<string>());

  return bookmarkIdsPromise;
}

export function PostCard({ post }: PostCardProps) {
  const [bookmarked, setBookmarked] = useState(false);
  const [bookmarkMenuOpen, setBookmarkMenuOpen] = useState(false);
  const [readingLists, setReadingLists] = useState<ReadingList[]>([]);
  const [createListOpen, setCreateListOpen] = useState(false);
  const [postMenuOpen, setPostMenuOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("Harassment");
  const [isReporting, setIsReporting] = useState(false);
  const [message, setMessage] = useState("");
  const bookmarkPopoverRef = useRef<HTMLDivElement | null>(null);
  const postMenuRef = useRef<HTMLDivElement | null>(null);

  const publishedDate = post.published_at
    ? new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(
        new Date(post.published_at),
      )
    : "Draft";
  const postHref = `/post/${post.slug}`;
  const responsesHref = `${postHref}#responses`;

  useClickOutside(bookmarkPopoverRef, () => setBookmarkMenuOpen(false), bookmarkMenuOpen);
  useClickOutside(postMenuRef, () => setPostMenuOpen(false), postMenuOpen);

  const loadReadingLists = useCallback(async () => {
    const response = await fetch("/api/lists");
    if (response.status === 401) {
      return;
    }

    if (response.ok) {
      const result = (await response.json()) as ApiResponse<ReadingList[]>;
      setReadingLists(result.data ?? []);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    loadBookmarkedPostIds()
      .then((bookmarkIds) => {
        if (!cancelled) {
          setBookmarked(bookmarkIds.has(post.id));
        }
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, [post.id]);

  const reportReasons = useMemo(
    () => ["Harassment", "Rules Violation", "Spam", "AI-generated"],
    [],
  );

  function redirectToLogin() {
    window.location.href = `/login?next=${encodeURIComponent(window.location.pathname)}`;
  }

  async function toggleBookmark() {
    const nextBookmarked = !bookmarked;
    setBookmarked(nextBookmarked);
    setBookmarkMenuOpen(true);
    setMessage("");
    loadReadingLists().catch(() => undefined);

    const response = await fetch(nextBookmarked ? "/api/bookmarks" : `/api/bookmarks/${post.id}`, {
      method: nextBookmarked ? "POST" : "DELETE",
      headers: nextBookmarked ? { "Content-Type": "application/json" } : undefined,
      body: nextBookmarked ? JSON.stringify({ postId: post.id }) : undefined,
    });

    if (response.status === 401) {
      redirectToLogin();
      return;
    }

    if (!response.ok) {
      setBookmarked(!nextBookmarked);
      const result = (await response.json().catch(() => null)) as ApiResponse<unknown> | null;
      setMessage(result?.error?.message ?? "Could not update bookmark.");
      return;
    }

    const bookmarkIds = await loadBookmarkedPostIds();
    if (nextBookmarked) {
      bookmarkIds.add(post.id);
    } else {
      bookmarkIds.delete(post.id);
    }
  }

  async function addToList(listId: string) {
    const response = await fetch(`/api/lists/${listId}/items`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ postId: post.id }),
    });

    if (response.status === 401) {
      redirectToLogin();
    }
  }

  async function reportStory() {
    setIsReporting(true);
    setMessage("");

    const response = await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ postId: post.id, reason: reportReason }),
    });

    if (response.status === 401) {
      redirectToLogin();
      return;
    }

    if (response.ok) {
      setReportOpen(false);
      setPostMenuOpen(false);
      setReportReason("Harassment");
      setIsReporting(false);
      return;
    }

    const result = (await response.json().catch(() => null)) as ApiResponse<unknown> | null;
    setMessage(result?.error?.message ?? "Could not report story.");
    setIsReporting(false);
  }

  return (
    <article className="border-b border-[#E6E6E6] py-8 md:py-8">
      <div className="grid grid-cols-[minmax(0,1fr)_112px] items-start gap-4 md:grid-cols-[minmax(0,1fr)_216px] md:gap-6 md:items-center">
        <div className="min-w-0">
          <div className="mb-4 flex min-w-0 items-center gap-2 text-[13px] text-[#242424] md:mb-5 md:text-[14px]">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[3px] bg-[#242424] text-[12px] font-bold text-white">
              {post.publication_name?.slice(0, 1) ?? "C"}
            </span>
            <span className="truncate">
              In {post.publication_name ?? "CoreEvolve"} by{" "}
              <Link href={`/profile/${post.author_username ?? "coreevolve"}`} className="hover:underline">
                {post.author_name ?? "CoreEvolve writer"}
              </Link>
            </span>
          </div>

          <Link href={postHref} className="group block">
            <h2 className="line-clamp-3 text-[24px] font-extrabold leading-[1.12] tracking-tight text-[#242424] group-hover:underline md:text-[26px] md:leading-tight">
              {post.title}
            </h2>
            <p className="mt-2 line-clamp-2 text-[18px] leading-6 text-[#6B6B6B] md:mt-3">
              {post.excerpt}
            </p>
          </Link>

          <div className="mt-7 flex items-center justify-between gap-4 text-[#6B6B6B] md:mt-8">
            <div className="flex min-w-0 items-center gap-3 text-[14px] md:gap-4">
              <Sparkles className="h-4 w-4 shrink-0 fill-[#FFC017] text-[#FFC017]" />
              <span>{publishedDate}</span>
              <Link
                href={postHref}
                className="inline-flex cursor-pointer items-center gap-1 transition-colors hover:text-[#242424]"
                aria-label={`Open ${post.title}`}
              >
                <ThumbsUp className="h-4 w-4" />
                {post.likes_count}
              </Link>
              <Link
                href={responsesHref}
                className="inline-flex cursor-pointer items-center gap-1 transition-colors hover:text-[#242424]"
                aria-label={`Open responses for ${post.title}`}
              >
                <MessageCircle className="h-4 w-4 fill-[#6B6B6B]" />
                {post.comments_count}
              </Link>
            </div>
            <div className="flex shrink-0 items-center gap-5 md:gap-7">
              <div ref={bookmarkPopoverRef} className="relative">
                <button
                  type="button"
                  onClick={toggleBookmark}
                  className={cn("cursor-pointer transition-colors hover:text-[#242424]", bookmarked && "text-[#242424]")}
                  aria-label="Bookmark story"
                  aria-pressed={bookmarked}
                >
                  <Bookmark className={cn("h-5 w-5", bookmarked && "fill-current")} />
                </button>
                {bookmarkMenuOpen ? (
                  <BookmarkPopover
                    bookmarked={bookmarked}
                    lists={readingLists}
                    onToggle={toggleBookmark}
                    onAddToList={addToList}
                    onCreateList={() => {
                      setBookmarkMenuOpen(false);
                      setCreateListOpen(true);
                    }}
                  />
                ) : null}
              </div>
              <div ref={postMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setPostMenuOpen((value) => !value)}
                  className="cursor-pointer transition-colors hover:text-[#242424]"
                  aria-label="Story actions"
                >
                  <MoreHorizontal className="h-5 w-5" />
                </button>
                {postMenuOpen ? (
                  <div className="absolute right-0 top-9 z-20 w-44 rounded-[4px] bg-white py-2 text-[15px] text-[#242424] shadow-[0_2px_18px_rgba(0,0,0,0.14)]">
                    <button
                      type="button"
                      onClick={() => setReportOpen(true)}
                      className="flex w-full cursor-pointer items-center gap-3 px-5 py-3 text-left hover:bg-[#F9F9F9]"
                    >
                      <Flag className="h-4 w-4" />
                      Report story
                    </button>
                  </div>
                ) : null}
              </div>
            </div>
          </div>
          {message ? <p className="mt-3 text-[13px] text-[#C94A4A]">{message}</p> : null}
        </div>

        {post.cover_image_url ? (
          <Link href={postHref} className="block overflow-hidden bg-[#F2F2F2]">
            <Image
              src={post.cover_image_url}
              alt=""
              width={432}
              height={288}
              className="h-[80px] w-full object-cover md:h-[144px]"
            />
          </Link>
        ) : (
          <Link
            href={postHref}
            className="hidden h-[144px] bg-[#F2F2F2] md:block"
            aria-label={post.title}
          />
        )}
      </div>
      {createListOpen ? (
        <CreateListModal
          onClose={() => setCreateListOpen(false)}
          onCreated={() => {
            setCreateListOpen(false);
            setBookmarkMenuOpen(true);
            loadReadingLists().catch(() => undefined);
          }}
        />
      ) : null}
      {reportOpen ? (
        <ReportStoryDialog
          reasons={reportReasons}
          selectedReason={reportReason}
          isSubmitting={isReporting}
          onReasonChange={setReportReason}
          onCancel={() => setReportOpen(false)}
          onSubmit={reportStory}
        />
      ) : null}
    </article>
  );
}

function BookmarkPopover({
  bookmarked,
  lists,
  onToggle,
  onAddToList,
  onCreateList,
}: {
  bookmarked: boolean;
  lists: ReadingList[];
  onToggle: () => void;
  onAddToList: (listId: string) => void;
  onCreateList: () => void;
}) {
  return (
    <div className="absolute right-[-52px] top-10 z-30 w-[min(300px,calc(100vw-40px))] rounded-[4px] bg-white text-[#242424] shadow-[0_2px_18px_rgba(0,0,0,0.16)] md:right-[-116px]">
      <span className="absolute right-[62px] top-[-8px] h-4 w-4 rotate-45 bg-white md:right-[126px]" />
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full cursor-pointer items-center justify-between px-6 py-5 text-left text-[19px]"
      >
        <span className="flex items-center gap-4">
          <span
            className={cn(
              "flex h-6 w-6 items-center justify-center rounded-[3px]",
              bookmarked ? "bg-[#1A8917] text-white" : "border border-[#6B6B6B]",
            )}
          >
            {bookmarked ? <Check className="h-5 w-5" /> : null}
          </span>
          Reading list
        </span>
        <Lock className="h-5 w-5 text-[#242424]" />
      </button>
      {lists.map((list) => (
        <button
          key={list.id}
          type="button"
          onClick={() => onAddToList(list.id)}
          className="flex w-full cursor-pointer items-center justify-between px-6 py-4 text-left text-[17px] hover:bg-[#F9F9F9]"
        >
          <span className="flex items-center gap-4">
            <span className="h-6 w-6 rounded-[3px] border border-[#6B6B6B]" />
            {list.name}
          </span>
          {list.is_private ? <Lock className="h-4 w-4 text-[#242424]" /> : null}
        </button>
      ))}
      <div className="border-t border-[#E6E6E6]" />
      <button
        type="button"
        onClick={onCreateList}
        className="block w-full cursor-pointer px-6 py-5 text-left text-[18px] text-[#1A8917] hover:bg-[#F9F9F9]"
      >
        Create new list
      </button>
    </div>
  );
}

function ReportStoryDialog({
  reasons,
  selectedReason,
  isSubmitting,
  onReasonChange,
  onCancel,
  onSubmit,
}: {
  reasons: string[];
  selectedReason: string;
  isSubmitting: boolean;
  onReasonChange: (reason: string) => void;
  onCancel: () => void;
  onSubmit: () => void;
}) {
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-white/92">
      <div className="w-full max-w-[360px] text-[#242424]">
        <h2 className="text-[28px] font-bold tracking-tight">Report Story</h2>
        <div className="mt-7 space-y-4">
          {reasons.map((reason) => (
            <label key={reason} className="flex cursor-pointer items-center gap-3 text-[16px]">
              <span className="flex h-5 w-5 items-center justify-center rounded-full border border-[#242424]">
                {selectedReason === reason ? <span className="h-3 w-3 rounded-full bg-[#242424]" /> : null}
              </span>
              <input
                type="radio"
                checked={selectedReason === reason}
                onChange={() => onReasonChange(reason)}
                className="sr-only"
              />
              {reason}
            </label>
          ))}
        </div>
        <div className="mt-10 flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="cursor-pointer rounded-full border border-[#242424] px-6 py-2 text-[15px]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onSubmit}
            disabled={isSubmitting}
            className="cursor-pointer rounded-full bg-[#D64E4E] px-6 py-2 text-[15px] text-white disabled:cursor-wait disabled:bg-[#E9B1B1]"
          >
            Report
          </button>
        </div>
      </div>
    </div>
  );
}
