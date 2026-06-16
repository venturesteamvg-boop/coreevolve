import {
  searchPostsRecord,
  searchProfilesRecord,
  searchTagsRecord,
} from "@/lib/db/search";
import { mapPublishedPost, type PostPreview } from "@/services/posts";
import type { Profile, Tag } from "@/types/database";

export type SearchResults = {
  query: string;
  stories: PostPreview[];
  people: Profile[];
  publications: Profile[];
  topics: Tag[];
};

function normalizeQuery(query: string) {
  return query.trim().replace(/\s+/g, " ").slice(0, 80);
}

export async function searchEverything(query: string, limit = 8): Promise<SearchResults> {
  const normalizedQuery = normalizeQuery(query);

  if (!normalizedQuery) {
    return {
      query: "",
      stories: [],
      people: [],
      publications: [],
      topics: [],
    };
  }

  const [posts, profiles, topics] = await Promise.all([
    searchPostsRecord(normalizedQuery, limit),
    searchProfilesRecord(normalizedQuery, limit),
    searchTagsRecord(normalizedQuery, limit),
  ]);
  const publications = profiles.filter(
    (profile) => profile.is_verified_author || profile.username === "coreevolve",
  );

  return {
    query: normalizedQuery,
    stories: posts.map(mapPublishedPost),
    people: profiles,
    publications,
    topics,
  };
}
