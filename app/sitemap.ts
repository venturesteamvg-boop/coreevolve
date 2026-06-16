import type { MetadataRoute } from "next";
import { env } from "@/lib/env";
import { getFeedPosts } from "@/services/posts";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = await getFeedPosts();
  const baseUrl = env.siteUrl.replace(/\/$/, "");

  return [
    {
      url: baseUrl,
      lastModified: new Date(),
    },
    {
      url: `${baseUrl}/home`,
      lastModified: new Date(),
    },
    ...posts.map((post) => ({
      url: `${baseUrl}/post/${post.slug}`,
      lastModified: post.published_at ? new Date(post.published_at) : new Date(),
    })),
  ];
}
