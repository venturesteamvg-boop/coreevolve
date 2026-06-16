import { Sparkles } from "lucide-react";
import { MediumShell } from "@/components/layout/navbar";
import { ProfilePageClient } from "@/components/profile/profile-page-client";
import { EditProfileModal } from "@/components/profile/edit-profile-modal";
import { DefaultAvatar } from "@/components/shared/default-avatar";
import {
  getProfileById,
  getProfileByUsername,
  getProfilePosts,
} from "@/services/profile-service";
import { getCurrentUser } from "@/lib/supabase/auth";
import { getBookmarks } from "@/services/bookmark-service";
import { getFollowCounts } from "@/services/follow-service";
import type { LibraryPost } from "@/types/library";
import type { Profile } from "@/types/database";

export default async function ProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const user = await getCurrentUser();
  const profile = await getProfile(username, user?.id);
  const resolvedUsername = profile?.username ?? username;
  const displayName = profile?.full_name || resolvedUsername;
  const [postsResult, bookmarks, followCounts] = await Promise.all([
    profile ? getProfilePosts(profile.id).catch(() => ({ posts: [] })) : Promise.resolve({ posts: [] }),
    user ? getBookmarks(user.id).catch(() => []) : Promise.resolve([]),
    profile
      ? getFollowCounts(profile.id).catch(() => ({ followersCount: 0, followingCount: 0 }))
      : Promise.resolve({ followersCount: 0, followingCount: 0 }),
  ]);
  const bookmarkedPosts = bookmarks
    .map((bookmark) => bookmark.posts)
    .filter((post): post is LibraryPost => Boolean(post));
  const posts = postsResult.posts ?? [];
  const isOwnProfile = Boolean(user && profile?.id === user.id);

  return (
    <MediumShell
      active="profile"
      rightRail={
        <ProfileRail
          name={displayName}
          bio={profile?.bio ?? "Mental wellbeing essays."}
          avatarUrl={profile?.avatar_url ?? null}
          isVerifiedAuthor={Boolean(profile?.is_verified_author)}
          verificationLabel={profile?.verification_label ?? null}
          isOwnProfile={isOwnProfile}
          followersCount={followCounts.followersCount}
        />
      }
    >
      <ProfilePageClient
        displayName={displayName}
        username={resolvedUsername}
        bio={profile?.bio ?? null}
        bannerUrl={resolvedUsername === "coreevolve" ? "/logo.png" : null}
        isVerifiedAuthor={Boolean(profile?.is_verified_author)}
        followersCount={followCounts.followersCount}
        followingCount={followCounts.followingCount}
        posts={posts}
        bookmarkedPosts={bookmarkedPosts}
        defaultTab="home"
      />
    </MediumShell>
  );
}

async function getProfile(username: string, currentUserId?: string): Promise<Profile | null> {
  try {
    if ((username === "dev" || username === "profile") && currentUserId) {
      return await getProfileById(currentUserId);
    }

    return await getProfileByUsername(username);
  } catch {
    return null;
  }
}

function ProfileRail({
  name,
  bio,
  avatarUrl,
  isVerifiedAuthor,
  verificationLabel,
  isOwnProfile,
  followersCount,
}: {
  name: string;
  bio: string;
  avatarUrl: string | null;
  isVerifiedAuthor: boolean;
  verificationLabel: string | null;
  isOwnProfile: boolean;
  followersCount: number;
}) {
  return (
    <div className="space-y-7">
      <DefaultAvatar name={name} src={avatarUrl} size="xl" />
      <div>
        <h2 className="text-[18px] font-bold text-[#242424]">{name}</h2>
        <p className="mt-4 text-[18px] text-[#6B6B6B]">
          {followersCount} {followersCount === 1 ? "follower" : "followers"}
        </p>
      </div>
      {isVerifiedAuthor ? (
        <div className="flex items-center gap-2 text-[15px] font-medium text-[#4B7DFF]">
          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#4B7DFF] text-white">
            <Sparkles className="h-3.5 w-3.5 fill-current" />
          </span>
          {verificationLabel ?? "Verified Author"}
        </div>
      ) : null}
      <p className="text-[16px] leading-6 text-[#6B6B6B]">{bio}</p>
      {isOwnProfile ? (
        <EditProfileModal name={name} bio={bio} avatarUrl={avatarUrl} />
      ) : (
        <button className="rounded-full bg-[#242424] px-6 py-2.5 text-[16px] text-white">
          Follow
        </button>
      )}
    </div>
  );
}
