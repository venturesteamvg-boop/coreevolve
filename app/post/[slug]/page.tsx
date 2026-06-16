import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import type * as React from "react";
import type { Metadata } from "next";
import { MediumShell } from "@/components/layout/navbar";
import { PostEngagement } from "@/components/post/post-engagement";
import { DefaultAvatar } from "@/components/shared/default-avatar";
import { env } from "@/lib/env";
import { getCurrentUser } from "@/lib/supabase/auth";
import { getPostBySlug } from "@/services/posts";
import type { Json } from "@/types/database";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(slug);

  if (!post) {
    return {};
  }

  const url = `${env.siteUrl.replace(/\/$/, "")}/post/${post.slug}`;

  return {
    title: post.title,
    description: post.excerpt ?? undefined,
    alternates: {
      canonical: url,
    },
    openGraph: {
      title: post.title,
      description: post.excerpt ?? undefined,
      url,
      type: "article",
      images: post.cover_image_url ? [{ url: post.cover_image_url }] : undefined,
    },
  };
}

export default async function PostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [post, user] = await Promise.all([getPostBySlug(slug), getCurrentUser()]);

  if (!post) {
    notFound();
  }

  const isOwnPost = Boolean(user && user.id === post.author_id);

  return (
    <MediumShell active="home">
      <main className="mx-auto w-full max-w-[760px] px-5 py-8 md:px-8 md:py-10">
        <article>
          <p className="border-b-4 border-[#3F7197] pb-4 text-[16px] font-bold text-[#242424] md:pb-5 md:text-[18px]">
            {post.publication_name}
          </p>

          <h1 className="mt-10 text-[42px] font-bold leading-[1.02] tracking-tight text-[#242424] [font-family:var(--font-cormorant-garamond)] md:mt-14 md:text-[62px] md:leading-[0.98]">
            {post.title}
          </h1>
          <p className="mt-4 text-[23px] leading-7 text-[#6B6B6B] [font-family:var(--font-cormorant-garamond)] md:text-[25px] md:leading-8">
            {post.excerpt}
          </p>

          <div className="mt-8 flex items-start gap-4 md:items-center">
            <DefaultAvatar name={post.author_name} src={post.author_avatar_url} size="lg" />
            <div className="flex flex-wrap items-center gap-3 text-[15px] text-[#6B6B6B]">
              <Link
                href={`/profile/${post.author_username}`}
                className="font-medium text-[#242424] hover:underline"
              >
                {post.author_name}
              </Link>
              {!isOwnPost ? (
                <button className="rounded-full border border-[#242424] px-4 py-1 text-[#242424]">
                  Follow
                </button>
              ) : null}
              <span>{post.reading_time} min read</span>
              <span>·</span>
              <span>{formatDate(post.published_at)}</span>
            </div>
          </div>

          <PostEngagement
            postId={post.id}
            publicId={post.public_id}
            slug={post.slug}
            title={post.title}
            initialLikesCount={post.likes_count}
            initialCommentsCount={post.comments_count}
          >
            {post.cover_image_url ? (
              <div className="mt-10 md:mt-16">
                <Image
                  src={post.cover_image_url}
                  alt=""
                  width={1200}
                  height={760}
                  priority
                  className="h-auto w-full object-cover"
                />
              </div>
            ) : null}

            <TipTapContent content={post.content} />
          </PostEngagement>
        </article>
      </main>
    </MediumShell>
  );
}

function formatDate(date: string | null) {
  if (!date) {
    return "Unpublished";
  }

  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(date));
}

type TipTapNode = {
  type?: string;
  text?: string;
  attrs?: Record<string, unknown>;
  content?: TipTapNode[];
};

function toTipTapNode(value: Json): TipTapNode | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  return value as TipTapNode;
}

function TipTapContent({ content }: { content: Json }) {
  const doc = toTipTapNode(content);
  const nodes = doc?.content ?? [];

  if (nodes.length === 0) {
    return (
      <div className="mt-14 border border-dashed border-[#DADADA] bg-[#FCFCFC] px-8 py-12 text-center text-[16px] text-[#6B6B6B]">
        This story has no body content yet.
      </div>
    );
  }

  return (
    <div className="mt-10 space-y-7 text-[21px] leading-[1.68] text-[#242424] [font-family:var(--font-cormorant-garamond)] md:mt-14 md:space-y-8 md:text-[23px] md:leading-[1.72]">
      {nodes.map((node, index) => (
        <TipTapBlock key={index} node={node} />
      ))}
    </div>
  );
}

function TipTapBlock({ node }: { node: TipTapNode }) {
  const children = renderInlineContent(node.content);

  if (node.type === "heading") {
    const level = node.attrs?.level === 1 ? 1 : 2;
    const className =
      level === 1
        ? "text-[32px] font-bold leading-tight [font-family:var(--font-cormorant-garamond)] md:text-[38px]"
        : "text-[27px] font-bold leading-tight [font-family:var(--font-cormorant-garamond)] md:text-[30px]";

    return <h2 className={className}>{children}</h2>;
  }

  if (node.type === "blockquote") {
    return (
      <blockquote className="border-l-4 border-[#242424] pl-5 italic">
        {children}
      </blockquote>
    );
  }

  if (node.type === "bulletList") {
    return (
      <ul className="list-disc space-y-3 pl-8">
        {node.content?.map((item, index) => (
          <li key={index}>{renderInlineContent(item.content)}</li>
        ))}
      </ul>
    );
  }

  if (node.type === "orderedList") {
    return (
      <ol className="list-decimal space-y-3 pl-8">
        {node.content?.map((item, index) => (
          <li key={index}>{renderInlineContent(item.content)}</li>
        ))}
      </ol>
    );
  }

  if (node.type === "codeBlock") {
    return (
      <pre className="overflow-x-auto rounded-[4px] bg-[#F7F7F7] p-5 font-mono text-[15px] leading-7">
        <code>{collectText(node)}</code>
      </pre>
    );
  }

  if (node.type === "image" && typeof node.attrs?.src === "string") {
    return (
      <Image
        src={node.attrs.src}
        alt={typeof node.attrs.alt === "string" ? node.attrs.alt : ""}
        width={1200}
        height={760}
        className="h-auto w-full object-cover"
      />
    );
  }

  return <p>{children}</p>;
}

function renderInlineContent(nodes: TipTapNode[] | undefined): React.ReactNode {
  return nodes?.map((node, index) => {
    if (node.type === "text") {
      return <span key={index}>{node.text}</span>;
    }

    return <TipTapBlock key={index} node={node} />;
  });
}

function collectText(node: TipTapNode): string {
  if (node.text) {
    return node.text;
  }

  return node.content?.map(collectText).join("") ?? "";
}
