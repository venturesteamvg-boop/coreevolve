import { ApiError } from "@/lib/api/errors";
import {
  createFollowRecord,
  deleteFollowRecord,
  getFollowCountsRecord,
} from "@/lib/db/follows";

export async function followProfile(followerId: string, followingId: string) {
  if (followerId === followingId) {
    throw new ApiError(400, "SELF_FOLLOW_NOT_ALLOWED", "You cannot follow yourself.");
  }

  return createFollowRecord(followerId, followingId);
}

export async function unfollowProfile(followerId: string, followingId: string) {
  await deleteFollowRecord(followerId, followingId);
  return { profileId: followingId };
}

export async function getFollowCounts(profileId: string) {
  return getFollowCountsRecord(profileId);
}
