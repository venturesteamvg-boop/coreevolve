import { getTagBySlugRecord, listTagsRecord } from "@/lib/db/tags";

export async function getTags() {
  return listTagsRecord();
}

export async function getTagBySlug(slug: string) {
  return getTagBySlugRecord(slug);
}
