"use client";

import { useState } from "react";
import Image from "next/image";
import { ImageIcon, MoreHorizontal, Sparkles } from "lucide-react";
import { PostCard } from "@/components/shared/post-card";
import { ReadingListCard } from "@/components/library/library-page-client";
import type { LibraryPost } from "@/types/library";
import type { PostPreview } from "@/services/posts";
import { cn } from "@/lib/utils";

type ProfilePageClientProps = {
  displayName: string;
  username: string;
  bio: string | null;
  bannerUrl?: string | null;
  isVerifiedAuthor: boolean;
  followersCount: number;
  followingCount: number;
  posts: PostPreview[];
  bookmarkedPosts: LibraryPost[];
  defaultTab?: ProfileTab;
};

type ProfileTab = "home" | "activity" | "lists" | "about";

const tabs: Array<{ key: ProfileTab; label: string }> = [
  { key: "home", label: "Home" },
  { key: "activity", label: "Activity" },
  { key: "lists", label: "Lists" },
  { key: "about", label: "About" },
];

export function ProfilePageClient({
  displayName,
  username,
  bio,
  bannerUrl,
  isVerifiedAuthor,
  followersCount,
  followingCount,
  posts,
  bookmarkedPosts,
  defaultTab = "home",
}: ProfilePageClientProps) {
  const [activeTab, setActiveTab] = useState<ProfileTab>(defaultTab);
  const [editingAbout, setEditingAbout] = useState(false);
  const [aboutText, setAboutText] = useState(bio ?? "");

  async function saveAbout() {
    await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bio: aboutText }),
    }).catch(() => undefined);
    setEditingAbout(false);
  }

  return (
    <main className="mx-auto w-full max-w-[760px] px-5 py-0 md:px-8">
      {bannerUrl ? (
        <div className="-mx-5 h-[120px] overflow-hidden bg-[#F2F2F2] md:-mx-8 md:h-[150px]">
          <Image src={bannerUrl} alt="" width={1200} height={260} className="h-full w-full object-cover" />
        </div>
      ) : null}

      <div className={cn("flex items-center justify-between", bannerUrl ? "mt-10 md:mt-14" : "mt-10 md:mt-16")}>
        <h1 className="flex min-w-0 items-center gap-3 text-[36px] font-bold leading-tight tracking-tight text-[#242424] md:text-[42px]">
          {displayName}
          {isVerifiedAuthor ? (
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#4B7DFF] text-white">
              <Sparkles className="h-4 w-4 fill-current" />
            </span>
          ) : null}
        </h1>
        <MoreHorizontal className="h-6 w-6 text-[#6B6B6B]" />
      </div>

      <div className="mt-9 flex gap-8 overflow-x-auto border-b border-[#E6E6E6] text-[16px] text-[#6B6B6B] md:mt-12">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={cn(
              "shrink-0 cursor-pointer pb-4",
              activeTab === tab.key && "border-b border-[#242424] font-medium text-[#242424]",
            )}
          >
            {tab.label}
            {tab.key === "activity" ? (
              <span className="ml-2 rounded-[4px] bg-[#1A8917] px-2 py-1 text-xs font-bold text-white">
                New
              </span>
            ) : null}
          </button>
        ))}
      </div>

      {activeTab === "home" ? (
        <section>
          {posts.length > 0 ? (
            posts.map((post) => <PostCard key={post.id} post={post} />)
          ) : (
            <EmptyProfileState title="Nothing to show" />
          )}
        </section>
      ) : null}

      {activeTab === "lists" ? (
        <ReadingListCard displayName={displayName} posts={bookmarkedPosts} href="/bookmarks/reading-list" />
      ) : null}

      {activeTab === "activity" ? (
        <EmptyProfileState title="No recent public activity" />
      ) : null}

      {activeTab === "about" ? (
        <section className="mt-8">
          {editingAbout ? (
            <div>
              <textarea
                value={aboutText}
                onChange={(event) => setAboutText(event.target.value)}
                autoFocus
                className="min-h-[120px] w-full resize-none px-0 py-2 font-serif text-[20px] leading-8 text-[#242424] outline-none md:text-[22px] md:leading-9"
              />
              <div className="mt-10 flex flex-col gap-6 border-b border-[#E6E6E6] pb-10 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="button"
                  className="inline-flex cursor-pointer items-center gap-3 text-[16px] text-[#1A8917]"
                >
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#1A8917]">
                    <ImageIcon className="h-4 w-4" />
                  </span>
                  Insert photo
                </button>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setEditingAbout(false)}
                    className="cursor-pointer rounded-full border border-[#242424] px-6 py-2 text-[16px]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={saveAbout}
                    className="cursor-pointer rounded-full bg-[#242424] px-7 py-2 text-[16px] text-white"
                  >
                    Save
                  </button>
                </div>
              </div>
            </div>
          ) : bio ? (
            <div className="border-b border-[#E6E6E6] pb-12 font-serif text-[20px] leading-8 text-[#242424] md:text-[22px] md:leading-9">
              {bio}
            </div>
          ) : (
            <div className="flex min-h-[280px] items-center justify-center bg-[#F9F9F9] px-6 text-center md:min-h-[310px] md:px-8">
              <div className="max-w-[470px]">
                <h2 className="text-[18px] font-bold text-[#242424]">Tell the world about yourself</h2>
                <p className="mt-7 text-[16px] leading-7 text-[#242424]">
                  Here&apos;s where you can share more about yourself: your history, work
                  experience, accomplishments, interests, dreams, and more. You can even
                  add images and use rich text to personalize your bio.
                </p>
                <button
                  type="button"
                  onClick={() => setEditingAbout(true)}
                  className="mt-8 cursor-pointer rounded-full border border-[#242424] px-7 py-2 text-[16px]"
                >
                  Get started
                </button>
              </div>
            </div>
          )}

          <div className="mt-14 text-[16px] text-[#1A8917]">
            {followersCount} {followersCount === 1 ? "follower" : "followers"}{" "}
            <span className="mx-3 text-[#6B6B6B]">·</span>
            {followingCount} following
          </div>
        </section>
      ) : null}

      <span className="sr-only">{username}</span>
    </main>
  );
}

function EmptyProfileState({ title }: { title: string }) {
  return (
    <div className="mt-10 border-b border-[#E6E6E6] py-12">
      <p className="text-[16px] text-[#6B6B6B]">{title}</p>
    </div>
  );
}
