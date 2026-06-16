import {
  getProfileByIdRecord,
  getProfileByUsernameRecord,
  getProfilePostsRecord,
  updateProfileRecord,
} from "@/lib/db/profiles";
import { mapPublishedPost } from "@/services/posts";
import type { UpdateProfileInput } from "@/lib/validators/profiles";

export async function getProfileByUsername(username: string) {
  return getProfileByUsernameRecord(username);
}

export async function getProfileById(userId: string) {
  return getProfileByIdRecord(userId);
}

export async function getProfilePosts(profileId: string, page?: number, pageSize?: number) {
  const result = await getProfilePostsRecord(profileId, page, pageSize);

  return {
    ...result,
    posts: result.posts.map((post) => mapPublishedPost(post)),
  };
}

export async function updateProfile(userId: string, input: UpdateProfileInput) {
  return updateProfileRecord(userId, input);
}
