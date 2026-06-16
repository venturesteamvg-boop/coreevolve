"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Bookmark,
  BookmarkPlus,
  Check,
  Lock,
  MessageCircle,
  MoreHorizontal,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  X,
} from "lucide-react";
import { DefaultAvatar } from "@/components/shared/default-avatar";
import { cn } from "@/lib/utils";
import type { BookmarkWithPost, LibraryPost, ReadingHistoryWithPost, ReadingListSummary } from "@/types/library";

type LibraryTab = "lists" | "saved" | "highlights" | "history" | "responses";

type LibraryPageClientProps = {
  displayName: string;
  avatarUrl?: string | null;
  bookmarks: BookmarkWithPost[];
  history: ReadingHistoryWithPost[];
  lists: ReadingListSummary[];
};

const tabs: Array<{ key: LibraryTab; label: string }> = [
  { key: "lists", label: "Your lists" },
  { key: "saved", label: "Saved lists" },
  { key: "highlights", label: "Highlights" },
  { key: "history", label: "Reading history" },
  { key: "responses", label: "Responses" },
];

export function LibraryPageClient({
  displayName,
  avatarUrl = null,
  bookmarks,
  history,
  lists,
}: LibraryPageClientProps) {
  const [activeTab, setActiveTab] = useState<LibraryTab>("lists");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showPromo, setShowPromo] = useState(true);
  const [readingHistory, setReadingHistory] = useState(history);

  const bookmarkedPosts = useMemo(
    () => bookmarks.map((bookmark) => bookmark.posts).filter((post): post is LibraryPost => Boolean(post)),
    [bookmarks],
  );

  async function clearHistory() {
    const response = await fetch("/api/reading-history", { method: "DELETE" });
    if (response.ok) {
      setReadingHistory([]);
    }
  }

  return (
    <main className="mx-auto w-full max-w-[760px] px-5 py-10 md:px-8 md:py-14">
      <div className="flex items-center justify-between">
        <h1 className="text-[34px] font-bold leading-tight tracking-tight text-[#242424] md:text-[40px]">
          Your library
        </h1>
        {activeTab === "lists" ? (
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="cursor-pointer rounded-full bg-[#1A8917] px-5 py-2.5 text-[15px] font-medium text-white md:px-6 md:py-3 md:text-[16px]"
          >
            New list
          </button>
        ) : null}
      </div>

      <div className="mt-9 flex gap-8 overflow-x-auto border-b border-[#E6E6E6] text-[16px] text-[#6B6B6B] md:mt-12">
        {tabs.map((tab) => (
          <button
            type="button"
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={cn(
              "shrink-0 cursor-pointer pb-4",
              activeTab === tab.key && "border-b border-[#242424] font-medium text-[#242424]",
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "lists" ? (
        <>
          {showPromo ? (
            <section className="mt-8 overflow-hidden rounded-[4px] bg-[#149414] text-white md:mt-10">
              <div className="relative flex min-h-[180px] items-center justify-between px-6 py-7 md:px-8 md:py-8">
                <div>
                  <h2 className="max-w-[420px] text-[24px] font-bold leading-tight md:text-[28px]">
                    Create a list to easily organize and share stories
                  </h2>
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(true)}
                    className="mt-6 cursor-pointer rounded-full bg-[#242424] px-6 py-3 text-[15px] font-medium"
                  >
                    Start a list
                  </button>
                </div>
                <div className="hidden h-44 w-44 items-center justify-center rounded-full bg-white/20 md:flex">
                  <BookmarkPlus className="h-12 w-12" />
                </div>
                <button
                  type="button"
                  onClick={() => setShowPromo(false)}
                  className="absolute right-6 top-6 cursor-pointer"
                  aria-label="Hide list prompt"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </section>
          ) : null}

          <ReadingListCard
            displayName={displayName}
            avatarUrl={avatarUrl}
            posts={bookmarkedPosts}
            href="/bookmarks/reading-list"
          />

          {lists.map((list) => (
            <section key={list.id} className="mt-6 overflow-hidden rounded-[4px] border border-[#F2F2F2] bg-[#F9F9F9]">
              <div className="p-6">
                <div className="flex items-center gap-3">
                  <DefaultAvatar name={displayName} src={avatarUrl} size="sm" />
                  <span className="text-[15px] text-[#242424]">{displayName}</span>
                </div>
                <h2 className="mt-6 text-[24px] font-bold text-[#242424]">{list.name}</h2>
                {list.description ? (
                  <p className="mt-2 text-[15px] text-[#6B6B6B]">{list.description}</p>
                ) : null}
                <p className="mt-5 flex items-center gap-2 text-[15px] text-[#6B6B6B]">
                  {list.item_count} {list.item_count === 1 ? "story" : "stories"}
                  {list.is_private ? <Lock className="h-3.5 w-3.5" /> : null}
                </p>
              </div>
            </section>
          ))}
        </>
      ) : null}

      {activeTab === "history" ? (
        <section className="mt-10">
              <div className="flex flex-col gap-5 bg-[#F9F9F9] px-6 py-7 text-[16px] text-[#242424] sm:flex-row sm:items-center sm:justify-between md:px-8 md:py-8">
            <p>You can clear your reading history for a fresh start.</p>
            <button
              type="button"
              onClick={clearHistory}
              className="cursor-pointer rounded-full bg-[#D24A4A] px-5 py-2 text-[15px] font-medium text-white"
            >
              Clear history
            </button>
          </div>
          <div className="mt-8">
            {readingHistory.length > 0 ? (
              readingHistory.map((item) =>
                item.posts ? (
                  <LibraryStoryRow key={item.id} post={item.posts} actions="history" />
                ) : null,
              )
            ) : (
              <EmptyState title="No reading history yet" body="Articles you open will appear here." />
            )}
          </div>
        </section>
      ) : null}

      {activeTab === "saved" || activeTab === "highlights" || activeTab === "responses" ? (
        <EmptyState
          title={
            activeTab === "saved"
              ? "No saved lists yet"
              : activeTab === "highlights"
                ? "No highlights yet"
                : "No responses yet"
          }
          body="Your activity will appear here when it exists."
        />
      ) : null}

      {showCreateModal ? (
        <CreateListModal
          onClose={() => setShowCreateModal(false)}
          onCreated={() => window.location.reload()}
        />
      ) : null}
    </main>
  );
}

export function ReadingListCard({
  displayName,
  avatarUrl,
  posts,
  href,
}: {
  displayName: string;
  avatarUrl?: string | null;
  posts: LibraryPost[];
  href: string;
}) {
  return (
    <Link href={href} className="mt-8 block overflow-hidden rounded-[4px] border border-[#F2F2F2] bg-[#F9F9F9]">
      <div className="grid min-h-[148px] md:grid-cols-[1fr_300px]">
        <div className="p-6">
          <div className="flex items-center gap-3">
            <DefaultAvatar name={displayName} src={avatarUrl} size="sm" />
            <span className="text-[15px] text-[#242424]">{displayName}</span>
          </div>
          <h2 className="mt-6 text-[24px] font-bold text-[#242424]">Reading list</h2>
          <p className="mt-5 flex items-center gap-2 text-[15px] text-[#6B6B6B]">
            {posts.length} {posts.length === 1 ? "story" : "stories"} <Lock className="h-3.5 w-3.5" />
          </p>
        </div>
        <div className="grid grid-cols-2 overflow-hidden bg-[#F2F2F2]">
          {posts.slice(0, 2).map((post) =>
            post.cover_image_url ? (
              <Image
                key={post.id}
                src={post.cover_image_url}
                alt=""
                width={240}
                height={148}
                className="h-full min-h-[148px] w-full object-cover"
              />
            ) : (
              <div key={post.id} className="bg-[#EFEFEF]" />
            ),
          )}
        </div>
      </div>
    </Link>
  );
}

export function LibraryStoryRow({
  post,
  actions = "list",
}: {
  post: LibraryPost;
  actions?: "list" | "history";
}) {
  const date = post.published_at
    ? new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(new Date(post.published_at))
    : "Draft";

  return (
    <article className="border-b border-[#E6E6E6] py-8">
      <div className="grid grid-cols-[minmax(0,1fr)_112px] items-start gap-4 md:grid-cols-[minmax(0,1fr)_170px] md:items-center md:gap-6">
        <div className="min-w-0">
          <div className="mb-4 flex items-center gap-2 text-[14px] text-[#242424]">
            <DefaultAvatar name={post.author_name} src={post.author_avatar_url} size="sm" />
            <Link href={`/profile/${post.author_username}`} className="hover:underline">
              {post.author_name}
            </Link>
          </div>
          <Link href={`/post/${post.slug}`} className="group">
            <h2 className="text-[22px] font-extrabold leading-tight tracking-tight text-[#242424] group-hover:underline md:text-[24px]">
              {post.title}
            </h2>
            <p className="mt-2 line-clamp-2 text-[16px] leading-6 text-[#6B6B6B] md:text-[17px]">{post.excerpt}</p>
          </Link>
          <div className="mt-6 flex items-center justify-between gap-4 text-[#6B6B6B]">
            <div className="flex min-w-0 items-center gap-3 text-[14px] md:gap-4">
              <Sparkles className="h-4 w-4 fill-[#FFC017] text-[#FFC017]" />
              <span>{date}</span>
              <span className="inline-flex items-center gap-1">
                <ThumbsUp className="h-4 w-4" />
                {formatCompactCount(post.likes_count)}
              </span>
              <span className="inline-flex items-center gap-1">
                <MessageCircle className="h-4 w-4 fill-[#6B6B6B]" />
                {formatCompactCount(post.comments_count)}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-4 md:gap-6">
              {actions === "history" ? <Trash2 className="h-5 w-5" /> : null}
              {actions === "history" ? <ThumbsDown className="h-5 w-5" /> : null}
              <Bookmark className="h-5 w-5 fill-current" />
              <MoreHorizontal className="h-5 w-5" />
            </div>
          </div>
        </div>
        {post.cover_image_url ? (
          <Image
            src={post.cover_image_url}
            alt=""
            width={340}
            height={224}
            className="h-[80px] w-full object-cover md:h-[112px]"
          />
        ) : null}
      </div>
    </article>
  );
}

export function CreateListModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [name, setName] = useState("");
  const [descriptionOpen, setDescriptionOpen] = useState(false);
  const [description, setDescription] = useState("");
  const [isPrivate, setIsPrivate] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const canCreate = name.trim().length > 0 && !isSaving;

  async function createList() {
    if (!canCreate) {
      return;
    }

    setIsSaving(true);
    const response = await fetch("/api/lists", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        description: description || null,
        isPrivate,
      }),
    });

    if (response.ok) {
      onCreated();
      return;
    }

    setIsSaving(false);
  }

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-white/88 px-4">
      <div className="relative min-h-[460px] w-full max-w-[760px] rounded-[4px] bg-white px-6 py-16 shadow-[0_2px_18px_rgba(0,0,0,0.12)] md:min-h-[520px] md:px-28 md:py-20">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-8 top-8 cursor-pointer text-[#6B6B6B]"
          aria-label="Close"
        >
          <X className="h-6 w-6" />
        </button>
        <h2 className="text-center text-[28px] font-bold text-[#242424]">Create new list</h2>

        <div className="mx-auto mt-16 max-w-[420px]">
          <input
            value={name}
            onChange={(event) => setName(event.target.value.slice(0, 60))}
            placeholder="Give it a name"
            className="h-12 w-full rounded-[3px] border border-[#242424] px-4 text-[16px] outline-none"
          />
          <p className="mt-3 text-right text-[15px] text-[#6B6B6B]">{name.length}/60</p>

          {descriptionOpen ? (
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value.slice(0, 240))}
              placeholder="Add a description"
              className="mt-7 min-h-20 w-full resize-none rounded-[3px] border border-[#DADADA] px-4 py-3 text-[16px] outline-none"
            />
          ) : (
            <button
              type="button"
              onClick={() => setDescriptionOpen(true)}
              className="mt-7 cursor-pointer text-[16px] text-[#1A8917]"
            >
              Add a description
            </button>
          )}

          <label className="mt-9 flex cursor-pointer items-center gap-3 text-[16px] text-[#242424]">
            <span className="flex h-5 w-5 items-center justify-center border border-[#6B6B6B]">
              {isPrivate ? <Check className="h-4 w-4" /> : null}
            </span>
            <input
              type="checkbox"
              checked={isPrivate}
              onChange={(event) => setIsPrivate(event.target.checked)}
              className="sr-only"
            />
            Make it private
          </label>
        </div>

        <div className="absolute bottom-10 left-0 right-0 flex justify-center gap-4 md:bottom-16">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-full border border-[#242424] px-6 py-2 text-[16px]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={createList}
            disabled={!canCreate}
            className="cursor-pointer rounded-full bg-[#1A8917] px-7 py-2 text-[16px] text-white disabled:cursor-not-allowed disabled:bg-[#BFDDBB]"
          >
            Create
          </button>
        </div>
      </div>
    </div>
  );
}

function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className="mt-12 flex min-h-[240px] items-center justify-center border border-dashed border-[#DADADA] bg-[#FCFCFC] px-8 text-center">
      <div>
        <h2 className="text-[22px] font-bold text-[#242424]">{title}</h2>
        <p className="mt-3 text-[15px] text-[#6B6B6B]">{body}</p>
      </div>
    </div>
  );
}

function formatCompactCount(count: number) {
  if (count >= 1000) {
    return `${(count / 1000).toFixed(count >= 10000 ? 0 : 1)}K`;
  }

  return `${count}`;
}
