"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import {
  Bookmark,
  Check,
  Copy,
  ExternalLink,
  Flag,
  Link as LinkIcon,
  Loader2,
  Lock,
  MessageCircle,
  MoreHorizontal,
  PlayCircle,
  Share,
  ShieldCheck,
  ThumbsUp,
} from "lucide-react";
import { DefaultAvatar } from "@/components/shared/default-avatar";
import { CreateListModal } from "@/components/library/library-page-client";
import { useClickOutside } from "@/hooks/use-click-outside";
import { cn } from "@/lib/utils";

type ApiResponse<T> = {
  data: T | null;
  error: { code: string; message: string } | null;
};

type CommentItem = {
  id: string;
  post_id: string;
  user_id: string;
  parent_id: string | null;
  content: string;
  likes_count: number;
  created_at: string;
  liked_by_current_user?: boolean;
  owned_by_current_user?: boolean;
  profiles?: {
    username: string | null;
    full_name: string | null;
    avatar_url: string | null;
  } | null;
};

type CommentNode = CommentItem & {
  replies: CommentNode[];
};

type PostEngagementProps = {
  postId: string;
  publicId?: string;
  slug: string;
  title: string;
  initialLikesCount: number;
  initialCommentsCount: number;
  children: ReactNode;
};

type DialogState =
  | { type: "delete"; comment: CommentItem }
  | { type: "report"; comment: CommentItem }
  | null;

export function PostEngagement({
  postId,
  publicId,
  slug,
  title,
  initialLikesCount,
  initialCommentsCount,
  children,
}: PostEngagementProps) {
  const [liked, setLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(initialLikesCount);
  const [commentsCount, setCommentsCount] = useState(initialCommentsCount);
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [commentText, setCommentText] = useState("");
  const [replyTargetId, setReplyTargetId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [openReplies, setOpenReplies] = useState<Record<string, boolean>>({});
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [bookmarked, setBookmarked] = useState(false);
  const [readingLists, setReadingLists] = useState<Array<{ id: string; name: string; is_private: boolean }>>([]);
  const [bookmarkMenuOpen, setBookmarkMenuOpen] = useState(false);
  const [createListOpen, setCreateListOpen] = useState(false);
  const [shareMenuOpen, setShareMenuOpen] = useState(false);
  const [postMenuOpen, setPostMenuOpen] = useState(false);
  const [postReportOpen, setPostReportOpen] = useState(false);
  const [postReportReason, setPostReportReason] = useState("Harassment");
  const [copyMessage, setCopyMessage] = useState("");
  const [dialog, setDialog] = useState<DialogState>(null);
  const [reportReason, setReportReason] = useState("Harassment");
  const [blockAuthor, setBlockAuthor] = useState(false);
  const [isLiking, setIsLiking] = useState(false);
  const [pendingCommentLikeId, setPendingCommentLikeId] = useState<string | null>(null);
  const [isPostingComment, setIsPostingComment] = useState(false);
  const [isDialogSubmitting, setIsDialogSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const bookmarkPopoverRef = useRef<HTMLDivElement | null>(null);
  const sharePopoverRef = useRef<HTMLDivElement | null>(null);
  const postMenuRef = useRef<HTMLDivElement | null>(null);

  const commentTree = useMemo(() => buildCommentTree(comments), [comments]);
  const shareUrl = useMemo(
    () => `https://coreevolve.org/post/${publicId ? `${slug}-${publicId}` : slug}`,
    [publicId, slug],
  );
  const canSubmitComment = commentText.trim().length > 0 && !isPostingComment;

  useClickOutside(bookmarkPopoverRef, () => setBookmarkMenuOpen(false), bookmarkMenuOpen);
  useClickOutside(sharePopoverRef, () => setShareMenuOpen(false), shareMenuOpen);
  useClickOutside(postMenuRef, () => setPostMenuOpen(false), postMenuOpen);

  useEffect(() => {
    let cancelled = false;

    async function loadEngagement() {
      const [reactionResponse, commentsResponse] = await Promise.all([
        fetch(`/api/reactions?postId=${postId}`),
        fetch(`/api/comments?postId=${postId}`),
      ]);

      if (cancelled) {
        return;
      }

      if (reactionResponse.ok) {
        const reaction = (await reactionResponse.json()) as ApiResponse<{ liked: boolean; likesCount?: number }>;
        setLiked(Boolean(reaction.data?.liked));
        if (typeof reaction.data?.likesCount === "number") {
          setLikesCount(reaction.data.likesCount);
        }
      }

      if (commentsResponse.ok) {
        const commentResult = (await commentsResponse.json()) as ApiResponse<CommentItem[]>;
        const nextComments = commentResult.data ?? [];
        setComments(nextComments);
        setCommentsCount(Math.max(initialCommentsCount, nextComments.length));
        setOpenReplies(defaultOpenReplies(nextComments));
      }
    }

    loadEngagement().catch(() => {
      if (!cancelled) {
        setMessage("Could not load responses.");
      }
    });

    return () => {
      cancelled = true;
    };
  }, [initialCommentsCount, postId]);

  useEffect(() => {
    let cancelled = false;

    async function loadBookmarkState() {
      const response = await fetch("/api/bookmarks");
      if (!response.ok || cancelled) {
        return;
      }
      const result = (await response.json()) as ApiResponse<Array<{ post_id: string }>>;
      setBookmarked(Boolean(result.data?.some((bookmark) => bookmark.post_id === postId)));
    }

    loadBookmarkState().catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, [postId]);

  useEffect(() => {
    if (!bookmarkMenuOpen) {
      return;
    }

    fetch("/api/lists")
      .then((response) => (response.ok ? response.json() : null))
      .then((result: ApiResponse<Array<{ id: string; name: string; is_private: boolean }>> | null) => {
        setReadingLists(result?.data ?? []);
      })
      .catch(() => undefined);
  }, [bookmarkMenuOpen]);

  useEffect(() => {
    fetch("/api/reading-history", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ postId, readProgress: 1 }),
    }).catch(() => undefined);
  }, [postId]);

  async function togglePostLike() {
    if (isLiking || liked) {
      return;
    }

    setIsLiking(true);
    setMessage("");

    const response = await fetch("/api/reactions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ postId }),
    });

    if (response.status === 401) {
      redirectToLogin();
      return;
    }

    if (!response.ok) {
      const result = (await response.json().catch(() => null)) as ApiResponse<unknown> | null;
      setMessage(result?.error?.message ?? "Could not update like.");
      setIsLiking(false);
      return;
    }

    const result = (await response.json().catch(() => null)) as ApiResponse<{ liked: boolean; likesCount: number }> | null;
    setLiked(Boolean(result?.data?.liked));
    if (typeof result?.data?.likesCount === "number") {
      setLikesCount(result.data.likesCount);
    }
    setIsLiking(false);
  }

  async function toggleBookmark() {
    const nextBookmarked = !bookmarked;
    setBookmarked(nextBookmarked);
    setBookmarkMenuOpen(true);
    setMessage("");

    const response = await fetch(nextBookmarked ? "/api/bookmarks" : `/api/bookmarks/${postId}`, {
      method: nextBookmarked ? "POST" : "DELETE",
      headers: nextBookmarked ? { "Content-Type": "application/json" } : undefined,
      body: nextBookmarked ? JSON.stringify({ postId }) : undefined,
    });

    if (response.status === 401) {
      redirectToLogin();
      return;
    }

    if (!response.ok) {
      setBookmarked(!nextBookmarked);
      const result = (await response.json().catch(() => null)) as ApiResponse<unknown> | null;
      setMessage(result?.error?.message ?? "Could not update bookmark.");
    }
  }

  async function copyShareLink() {
    await navigator.clipboard.writeText(shareUrl);
    setCopyMessage("Copied");
    window.setTimeout(() => setCopyMessage(""), 1200);
  }

  async function reportPost() {
    setIsDialogSubmitting(true);
    const response = await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ postId, reason: postReportReason }),
    });

    if (response.status === 401) {
      redirectToLogin();
      return;
    }

    if (response.ok) {
      setPostReportOpen(false);
      setPostMenuOpen(false);
      setPostReportReason("Harassment");
      setIsDialogSubmitting(false);
      return;
    }

    const result = (await response.json().catch(() => null)) as ApiResponse<unknown> | null;
    setMessage(result?.error?.message ?? "Could not report story.");
    setIsDialogSubmitting(false);
  }

  async function submitComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await createComment(commentText, null);
  }

  async function submitReply(event: FormEvent<HTMLFormElement>, parentId: string) {
    event.preventDefault();
    await createComment(replyText, parentId);
  }

  async function createComment(content: string, parentId: string | null) {
    const trimmed = content.trim();

    if (!trimmed || isPostingComment) {
      return;
    }

    setIsPostingComment(true);
    setMessage("");

    const response = await fetch("/api/comments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ postId, parentId, content: trimmed }),
    });

    if (response.status === 401) {
      redirectToLogin();
      return;
    }

    const result = (await response.json().catch(() => null)) as ApiResponse<CommentItem> | null;

    if (!response.ok || !result?.data) {
      setMessage(result?.error?.message ?? "Could not post response.");
      setIsPostingComment(false);
      return;
    }

    setComments((items) => [...items, result.data as CommentItem]);
    setCommentsCount((count) => count + 1);

    if (parentId) {
      setReplyText("");
      setReplyTargetId(null);
      setOpenReplies((state) => ({ ...state, [parentId]: true }));
    } else {
      setCommentText("");
    }

    setIsPostingComment(false);
  }

  async function toggleCommentLike(comment: CommentItem) {
    if (pendingCommentLikeId) {
      return;
    }

    const nextLiked = !comment.liked_by_current_user;
    setPendingCommentLikeId(comment.id);
    setComments((items) =>
      items.map((item) =>
        item.id === comment.id
          ? {
              ...item,
              liked_by_current_user: nextLiked,
              likes_count: Math.max(item.likes_count + (nextLiked ? 1 : -1), 0),
            }
          : item,
      ),
    );

    const response = await fetch(`/api/comments/${comment.id}/like`, {
      method: nextLiked ? "POST" : "DELETE",
    });

    if (response.status === 401) {
      redirectToLogin();
      return;
    }

    if (!response.ok) {
      setComments((items) =>
        items.map((item) =>
          item.id === comment.id
            ? {
                ...item,
                liked_by_current_user: !nextLiked,
                likes_count: Math.max(item.likes_count + (nextLiked ? -1 : 1), 0),
              }
            : item,
        ),
      );
      const result = (await response.json().catch(() => null)) as ApiResponse<unknown> | null;
      setMessage(result?.error?.message ?? "Could not update response like.");
    }

    setPendingCommentLikeId(null);
  }

  async function deleteComment(comment: CommentItem) {
    setIsDialogSubmitting(true);
    const response = await fetch(`/api/comments/${comment.id}`, { method: "DELETE" });

    if (response.status === 401) {
      redirectToLogin();
      return;
    }

    if (!response.ok) {
      const result = (await response.json().catch(() => null)) as ApiResponse<unknown> | null;
      setMessage(result?.error?.message ?? "Could not delete response.");
      setIsDialogSubmitting(false);
      return;
    }

    const idsToRemove = collectCommentBranchIds(comment.id, comments);
    setComments((items) => items.filter((item) => !idsToRemove.has(item.id)));
    setCommentsCount((count) => Math.max(count - idsToRemove.size, 0));
    setDialog(null);
    setIsDialogSubmitting(false);
  }

  async function reportComment(comment: CommentItem) {
    setIsDialogSubmitting(true);
    const response = await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        commentId: comment.id,
        reason: blockAuthor ? `${reportReason}; also block author` : reportReason,
      }),
    });

    if (response.status === 401) {
      redirectToLogin();
      return;
    }

    if (!response.ok) {
      const result = (await response.json().catch(() => null)) as ApiResponse<unknown> | null;
      setMessage(result?.error?.message ?? "Could not report response.");
      setIsDialogSubmitting(false);
      return;
    }

    setDialog(null);
    setBlockAuthor(false);
    setReportReason("Harassment");
    setIsDialogSubmitting(false);
  }

  function redirectToLogin() {
    window.location.href = `/login?next=${encodeURIComponent(window.location.pathname)}`;
  }

  return (
    <>
      <div className="mt-9 flex items-center justify-between border-y border-[#E6E6E6] py-4 text-[#6B6B6B] md:mt-10">
        <div className="flex items-center gap-6 md:gap-8">
          <button
            type="button"
            onClick={togglePostLike}
            disabled={isLiking || liked}
            className={cn(
              "inline-flex cursor-pointer items-center gap-2 transition-colors hover:text-[#242424] disabled:cursor-wait",
              liked && "text-[#242424]",
            )}
            aria-pressed={liked}
          >
            <ThumbsUp className={cn("h-5 w-5", liked && "fill-current")} />
            {formatCompactCount(likesCount)}
          </button>
          <a href="#responses" className="inline-flex cursor-pointer items-center gap-2 hover:text-[#242424]">
            <MessageCircle className="h-5 w-5" />
            {commentsCount}
          </a>
        </div>
        <div className="flex items-center gap-5 md:gap-7">
          <div ref={bookmarkPopoverRef} className="relative">
            <button
              type="button"
              onClick={toggleBookmark}
              className={cn("cursor-pointer hover:text-[#242424]", bookmarked && "text-[#242424]")}
              aria-pressed={bookmarked}
              aria-label="Bookmark story"
            >
              <Bookmark className={cn("h-5 w-5", bookmarked && "fill-current")} />
            </button>
            {bookmarkMenuOpen ? (
              <BookmarkPopover
                bookmarked={bookmarked}
                lists={readingLists}
                onToggle={toggleBookmark}
                onAddToList={async (listId) => {
                  const response = await fetch(`/api/lists/${listId}/items`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ postId }),
                  });
                  if (response.status === 401) {
                    redirectToLogin();
                  }
                }}
                onCreateList={() => {
                  setBookmarkMenuOpen(false);
                  setCreateListOpen(true);
                }}
              />
            ) : null}
          </div>
          <button type="button" className="cursor-pointer hover:text-[#242424]" aria-label="Listen">
            <PlayCircle className="h-6 w-6" />
          </button>
          <div ref={sharePopoverRef} className="relative">
            <button
              type="button"
              onClick={() => setShareMenuOpen((value) => !value)}
              className="cursor-pointer hover:text-[#242424]"
              aria-label="Share story"
            >
              <Share className="h-5 w-5" />
            </button>
            {shareMenuOpen ? (
              <SharePopover
                title={title}
                shareUrl={shareUrl}
                copyMessage={copyMessage}
                onCopy={copyShareLink}
              />
            ) : null}
          </div>
          <div ref={postMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setPostMenuOpen((value) => !value)}
              className="cursor-pointer hover:text-[#242424]"
              aria-label="Story actions"
            >
              <MoreHorizontal className="h-5 w-5" />
            </button>
            {postMenuOpen ? (
              <div className="absolute right-0 top-9 z-20 w-44 rounded-[4px] bg-white py-2 text-[15px] text-[#242424] shadow-[0_2px_18px_rgba(0,0,0,0.14)]">
                <button
                  type="button"
                  onClick={() => setPostReportOpen(true)}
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

      {children}

      <section id="responses" className="mt-14 border-t border-[#E6E6E6] pt-10 md:mt-20 md:pt-12">
        <div className="flex items-center justify-between">
          <h2 className="text-[32px] font-bold tracking-tight text-[#242424] md:text-[36px]">
            Responses ({commentsCount})
          </h2>
          <ShieldCheck className="h-6 w-6 text-[#6B6B6B]" />
        </div>

        <form onSubmit={submitComment} className="mt-9 border-b border-[#E6E6E6] pb-10 md:mt-12">
          <div className="flex items-center gap-5">
            <DefaultAvatar name="You" size="lg" />
            <span className="text-[18px] text-[#242424] md:text-[20px]">You</span>
          </div>
          <textarea
            value={commentText}
            onChange={(event) => setCommentText(event.target.value)}
            placeholder="What are your thoughts?"
            className="mt-6 min-h-24 w-full resize-none rounded-[4px] bg-[#F2F2F2] px-5 py-5 text-[18px] text-[#242424] outline-none placeholder:text-[#B3B3B3] focus:ring-1 focus:ring-[#CFCFCF] md:mt-8 md:min-h-28 md:px-7 md:py-6 md:text-[20px]"
          />
          <div className="mt-6 flex items-center justify-between gap-4 md:mt-7">
            <p className="text-[14px] text-[#C94A4A]">{message}</p>
            <button
              type="submit"
              disabled={!canSubmitComment}
              className="inline-flex min-w-28 cursor-pointer items-center justify-center rounded-full bg-[#1A8917] px-6 py-2.5 text-[16px] font-medium text-white transition-opacity disabled:cursor-not-allowed disabled:bg-[#A7CFA3] md:min-w-32 md:px-7 md:py-3 md:text-[18px]"
            >
              {isPostingComment && !replyTargetId ? <Loader2 className="h-5 w-5 animate-spin" /> : "Respond"}
            </button>
          </div>
        </form>

        <div className="space-y-0">
          {commentTree.map((comment) => (
            <CommentThread
              key={comment.id}
              comment={comment}
              openMenuId={openMenuId}
              replyTargetId={replyTargetId}
              replyText={replyText}
              openReplies={openReplies}
              isPostingComment={isPostingComment}
              pendingCommentLikeId={pendingCommentLikeId}
              onMenuToggle={setOpenMenuId}
              onDialogOpen={setDialog}
              onReplyTargetChange={setReplyTargetId}
              onReplyTextChange={setReplyText}
              onRepliesToggle={(id) =>
                setOpenReplies((state) => ({ ...state, [id]: !state[id] }))
              }
              onReplySubmit={submitReply}
              onLikeToggle={toggleCommentLike}
            />
          ))}
        </div>
      </section>

      {dialog?.type === "delete" ? (
        <DeleteDialog
          isSubmitting={isDialogSubmitting}
          onCancel={() => setDialog(null)}
          onConfirm={() => deleteComment(dialog.comment)}
        />
      ) : null}

      {dialog?.type === "report" ? (
        <ReportDialog
          reason={reportReason}
          blockAuthor={blockAuthor}
          isSubmitting={isDialogSubmitting}
          onReasonChange={setReportReason}
          onBlockAuthorChange={setBlockAuthor}
          onCancel={() => setDialog(null)}
          onConfirm={() => reportComment(dialog.comment)}
        />
      ) : null}

      {postReportOpen ? (
        <ReportDialog
          title="Report Story"
          reason={postReportReason}
          blockAuthor={false}
          isSubmitting={isDialogSubmitting}
          onReasonChange={setPostReportReason}
          onBlockAuthorChange={() => undefined}
          onCancel={() => setPostReportOpen(false)}
          onConfirm={reportPost}
        />
      ) : null}

      {createListOpen ? (
        <CreateListModal
          onClose={() => setCreateListOpen(false)}
          onCreated={() => setCreateListOpen(false)}
        />
      ) : null}
    </>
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
  lists: Array<{ id: string; name: string; is_private: boolean }>;
  onToggle: () => void;
  onAddToList: (listId: string) => void;
  onCreateList: () => void;
}) {
  return (
    <div className="absolute right-[-64px] top-10 z-30 w-[min(300px,calc(100vw-40px))] rounded-[4px] bg-white text-[#242424] shadow-[0_2px_18px_rgba(0,0,0,0.16)] md:right-[-116px]">
      <span className="absolute right-[74px] top-[-8px] h-4 w-4 rotate-45 bg-white md:right-[126px]" />
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full cursor-pointer items-center justify-between px-6 py-5 text-left text-[19px]"
      >
        <span className="flex items-center gap-4">
          <span className={cn("flex h-6 w-6 items-center justify-center rounded-[3px]", bookmarked ? "bg-[#1A8917] text-white" : "border border-[#6B6B6B]")}>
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

function SharePopover({
  title,
  shareUrl,
  copyMessage,
  onCopy,
}: {
  title: string;
  shareUrl: string;
  copyMessage: string;
  onCopy: () => void;
}) {
  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedTitle = encodeURIComponent(title);
  const links = [
    { label: "Share on Bluesky", href: `https://bsky.app/intent/compose?text=${encodedTitle}%20${encodedUrl}` },
    { label: "Share on Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}` },
    { label: "Share on LinkedIn", href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}` },
    { label: "Share on Threads", href: `https://www.threads.net/intent/post?text=${encodedTitle}%20${encodedUrl}` },
    { label: "Share on X", href: `https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}` },
  ];

  return (
    <div className="absolute right-[-80px] top-10 z-30 w-[min(300px,calc(100vw-40px))] rounded-[4px] bg-white py-2 text-[17px] text-[#6B6B6B] shadow-[0_2px_18px_rgba(0,0,0,0.16)] md:right-[-150px]">
      <span className="absolute right-[84px] top-[-8px] h-4 w-4 rotate-45 bg-white md:right-[154px]" />
      <button
        type="button"
        onClick={onCopy}
        className="flex w-full cursor-pointer items-center gap-5 px-6 py-4 text-left hover:bg-[#F9F9F9]"
      >
        <Copy className="h-6 w-6" />
        {copyMessage || "Copy link"}
      </button>
      <div className="border-t border-[#E6E6E6]" />
      <button
        type="button"
        onClick={onCopy}
        className="flex w-full cursor-pointer items-center justify-between px-6 py-4 text-left hover:bg-[#F9F9F9]"
      >
        <span className="flex items-center gap-5">
          <LinkIcon className="h-6 w-6" />
          Friend Link
        </span>
        <ExternalLink className="h-4 w-4" />
      </button>
      <div className="border-t border-[#E6E6E6]" />
      {links.map((link) => (
        <a
          key={link.label}
          href={link.href}
          target="_blank"
          rel="noreferrer"
          className="flex cursor-pointer items-center gap-5 px-6 py-3.5 hover:bg-[#F9F9F9]"
        >
          <Share className="h-5 w-5" />
          {link.label}
        </a>
      ))}
    </div>
  );
}

type CommentThreadProps = {
  comment: CommentNode;
  openMenuId: string | null;
  replyTargetId: string | null;
  replyText: string;
  openReplies: Record<string, boolean>;
  isPostingComment: boolean;
  pendingCommentLikeId: string | null;
  onMenuToggle: (id: string | null) => void;
  onDialogOpen: (dialog: DialogState) => void;
  onReplyTargetChange: (id: string | null) => void;
  onReplyTextChange: (value: string) => void;
  onRepliesToggle: (id: string) => void;
  onReplySubmit: (event: FormEvent<HTMLFormElement>, parentId: string) => void;
  onLikeToggle: (comment: CommentItem) => void;
};

function CommentThread({
  comment,
  openMenuId,
  replyTargetId,
  replyText,
  openReplies,
  isPostingComment,
  pendingCommentLikeId,
  onMenuToggle,
  onDialogOpen,
  onReplyTargetChange,
  onReplyTextChange,
  onRepliesToggle,
  onReplySubmit,
  onLikeToggle,
}: CommentThreadProps) {
  const repliesAreOpen = openReplies[comment.id] ?? false;

  return (
    <article className="border-b border-[#E6E6E6] py-8 md:py-9">
      <CommentContent
        comment={comment}
        openMenuId={openMenuId}
        pendingCommentLikeId={pendingCommentLikeId}
        onMenuToggle={onMenuToggle}
        onDialogOpen={onDialogOpen}
        onReplyTargetChange={onReplyTargetChange}
        onLikeToggle={onLikeToggle}
      />

      <div className="mt-6 flex flex-wrap items-center gap-6 text-[16px] text-[#6B6B6B] md:gap-8 md:text-[18px]">
        <button
          type="button"
          onClick={() => onLikeToggle(comment)}
          disabled={pendingCommentLikeId === comment.id}
          className={cn(
            "inline-flex cursor-pointer items-center gap-2 hover:text-[#242424] disabled:cursor-wait",
            comment.liked_by_current_user && "text-[#242424]",
          )}
        >
          <ThumbsUp className={cn("h-5 w-5", comment.liked_by_current_user && "fill-current")} />
          {formatCompactCount(comment.likes_count)}
        </button>
        {comment.replies.length > 0 ? (
          <button
            type="button"
            className="inline-flex cursor-pointer items-center gap-2 hover:text-[#242424]"
            onClick={() => onRepliesToggle(comment.id)}
          >
            <MessageCircle className="h-5 w-5" />
            {repliesAreOpen ? "Hide replies" : `${comment.replies.length} ${comment.replies.length === 1 ? "reply" : "replies"}`}
          </button>
        ) : null}
        <button
          type="button"
          className="cursor-pointer underline underline-offset-2 hover:text-[#242424]"
          onClick={() => onReplyTargetChange(replyTargetId === comment.id ? null : comment.id)}
        >
          Reply
        </button>
      </div>

      {replyTargetId === comment.id ? (
        <form onSubmit={(event) => onReplySubmit(event, comment.id)} className="mt-5 md:ml-14">
          <textarea
            value={replyText}
            onChange={(event) => onReplyTextChange(event.target.value)}
            placeholder="Write a reply..."
            className="min-h-20 w-full resize-none rounded-[4px] bg-[#F2F2F2] px-5 py-4 text-[16px] text-[#242424] outline-none placeholder:text-[#B3B3B3] focus:ring-1 focus:ring-[#CFCFCF]"
          />
          <div className="mt-3 flex justify-end gap-4">
            <button
              type="button"
              onClick={() => onReplyTargetChange(null)}
              className="cursor-pointer rounded-full border border-[#242424] px-5 py-2 text-[15px]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={replyText.trim().length === 0 || isPostingComment}
              className="inline-flex min-w-24 cursor-pointer items-center justify-center rounded-full bg-[#1A8917] px-5 py-2 text-[15px] text-white disabled:cursor-not-allowed disabled:bg-[#A7CFA3]"
            >
              {isPostingComment ? <Loader2 className="h-4 w-4 animate-spin" /> : "Reply"}
            </button>
          </div>
        </form>
      ) : null}

      {repliesAreOpen && comment.replies.length > 0 ? (
        <div className="mt-7 ml-4 border-l-4 border-[#F2F2F2] pl-5 md:ml-12 md:pl-12">
          {comment.replies.map((reply) => (
            <article key={reply.id} className="border-b border-[#E6E6E6] py-7 last:border-b-0">
              <CommentContent
                comment={reply}
                openMenuId={openMenuId}
                pendingCommentLikeId={pendingCommentLikeId}
                onMenuToggle={onMenuToggle}
                onDialogOpen={onDialogOpen}
                onReplyTargetChange={onReplyTargetChange}
                onLikeToggle={onLikeToggle}
              />
              <div className="mt-5 flex items-center gap-6 text-[16px] text-[#6B6B6B] md:gap-8 md:text-[17px]">
                <button
                  type="button"
                  onClick={() => onLikeToggle(reply)}
                  disabled={pendingCommentLikeId === reply.id}
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-2 hover:text-[#242424] disabled:cursor-wait",
                    reply.liked_by_current_user && "text-[#242424]",
                  )}
                >
                  <ThumbsUp className={cn("h-5 w-5", reply.liked_by_current_user && "fill-current")} />
                  {formatCompactCount(reply.likes_count)}
                </button>
                <button
                  type="button"
                  className="cursor-pointer underline underline-offset-2 hover:text-[#242424]"
                  onClick={() => onReplyTargetChange(comment.id)}
                >
                  Reply
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : null}
    </article>
  );
}

function CommentContent({
  comment,
  openMenuId,
  onMenuToggle,
  onDialogOpen,
}: {
  comment: CommentItem;
  openMenuId: string | null;
  pendingCommentLikeId: string | null;
  onMenuToggle: (id: string | null) => void;
  onDialogOpen: (dialog: DialogState) => void;
  onReplyTargetChange: (id: string | null) => void;
  onLikeToggle: (comment: CommentItem) => void;
}) {
  const authorName = comment.profiles?.full_name || comment.profiles?.username || "CoreEvolve reader";
  const menuOpen = openMenuId === comment.id;
  const menuRef = useRef<HTMLDivElement | null>(null);

  useClickOutside(menuRef, () => onMenuToggle(null), menuOpen);

  return (
    <div ref={menuRef} className="relative">
      <div className="flex items-start justify-between gap-4 md:gap-6">
        <div className="flex items-center gap-3 md:gap-4">
          <DefaultAvatar name={authorName} src={comment.profiles?.avatar_url} size="lg" />
          <div>
            <div className="flex items-center gap-2">
              <p className="text-[17px] font-medium text-[#242424] md:text-[18px]">{authorName}</p>
              {comment.owned_by_current_user ? (
                <span className="text-[14px] text-[#6B6B6B]">You</span>
              ) : null}
            </div>
            <p className="mt-1 text-[15px] text-[#6B6B6B] md:text-[17px]">{formatDate(comment.created_at)}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onMenuToggle(menuOpen ? null : comment.id)}
          className="cursor-pointer rounded-full p-2 text-[#6B6B6B] hover:bg-[#F2F2F2] hover:text-[#242424]"
          aria-label="Response actions"
        >
          <MoreHorizontal className="h-5 w-5" />
        </button>
      </div>

      {menuOpen ? (
        <div className="absolute right-0 top-10 z-10 min-w-48 rounded-[3px] bg-white py-2 shadow-[0_2px_18px_rgba(0,0,0,0.12)]">
          {comment.owned_by_current_user ? (
            <button
              type="button"
              className="block w-full cursor-pointer px-5 py-3 text-left text-[15px] text-[#C94A4A] hover:bg-[#F9F9F9]"
              onClick={() => {
                onMenuToggle(null);
                onDialogOpen({ type: "delete", comment });
              }}
            >
              Delete response
            </button>
          ) : (
            <button
              type="button"
              className="block w-full cursor-pointer px-5 py-3 text-left text-[15px] text-[#242424] hover:bg-[#F9F9F9]"
              onClick={() => {
                onMenuToggle(null);
                onDialogOpen({ type: "report", comment });
              }}
            >
              Report response
            </button>
          )}
        </div>
      ) : null}

      <p className="mt-6 whitespace-pre-wrap text-[18px] leading-8 text-[#242424] md:mt-7 md:text-[20px] md:leading-9">
        {comment.content}
      </p>
    </div>
  );
}

function DeleteDialog({
  isSubmitting,
  onCancel,
  onConfirm,
}: {
  isSubmitting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-white/90 px-5">
      <div className="text-center">
        <h2 className="text-[28px] font-bold text-[#242424]">Delete</h2>
        <p className="mt-5 text-[18px] leading-7 text-[#242424]">
          Deleted responses are gone forever.
          <br />
          Are you sure?
        </p>
        <div className="mt-12 flex items-center justify-center gap-5">
          <button type="button" onClick={onCancel} className="cursor-pointer text-[17px] text-[#242424]">
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isSubmitting}
            className="inline-flex min-w-40 cursor-pointer items-center justify-center rounded-full bg-[#D24A4A] px-7 py-3 text-[17px] font-medium text-white disabled:cursor-wait disabled:opacity-60"
          >
            {isSubmitting ? <Loader2 className="h-5 w-5 animate-spin" /> : "Delete Response"}
          </button>
        </div>
      </div>
    </div>
  );
}

function ReportDialog({
  title = "Report Response",
  reason,
  blockAuthor,
  isSubmitting,
  onReasonChange,
  onBlockAuthorChange,
  onCancel,
  onConfirm,
}: {
  title?: string;
  reason: string;
  blockAuthor: boolean;
  isSubmitting: boolean;
  onReasonChange: (reason: string) => void;
  onBlockAuthorChange: (value: boolean) => void;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const reasons = ["Harassment", "Rules Violation", "Spam", "AI-generated"];

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-white/95 px-5">
      <div className="w-full max-w-[420px]">
        <h2 className="text-[26px] font-bold text-[#242424]">{title}</h2>
        <div className="mt-8 space-y-5">
          {reasons.map((item) => (
            <label key={item} className="flex cursor-pointer items-center gap-4 text-[18px] text-[#242424]">
              <span
                className={cn(
                  "flex h-6 w-6 items-center justify-center rounded-full border border-[#242424]",
                  reason === item && "border-[#242424]",
                )}
              >
                {reason === item ? <span className="h-3 w-3 rounded-full bg-[#242424]" /> : null}
              </span>
              <input
                type="radio"
                name="report-reason"
                value={item}
                checked={reason === item}
                onChange={() => onReasonChange(item)}
                className="sr-only"
              />
              {item}
            </label>
          ))}
        </div>

        {title === "Report Response" ? (
          <label className="mt-20 flex cursor-pointer items-center gap-4 text-[17px] text-[#242424]">
            <span className="flex h-6 w-6 items-center justify-center border border-[#6B6B6B]">
              {blockAuthor ? <span className="h-3 w-3 bg-[#242424]" /> : null}
            </span>
            <input
              type="checkbox"
              checked={blockAuthor}
              onChange={(event) => onBlockAuthorChange(event.target.checked)}
              className="sr-only"
            />
            Also block the author of this response
          </label>
        ) : null}

        <div className="mt-10 flex items-center gap-4">
          <button
            type="button"
            onClick={onCancel}
            className="cursor-pointer rounded-full border border-[#242424] px-7 py-3 text-[17px] text-[#242424]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isSubmitting}
            className="inline-flex min-w-28 cursor-pointer items-center justify-center rounded-full bg-[#D24A4A] px-7 py-3 text-[17px] font-medium text-white disabled:cursor-wait disabled:opacity-70"
          >
            {isSubmitting ? <Loader2 className="h-5 w-5 animate-spin" /> : "Report"}
          </button>
        </div>

        <div className="mt-20 text-[16px] leading-7 text-[#6B6B6B]">
          <p className="underline">Report a different issue, or submit a request with more information.</p>
          <p>
            Read <span className="underline">our rules.</span>
          </p>
        </div>
      </div>
    </div>
  );
}

function buildCommentTree(comments: CommentItem[]) {
  const byId = new Map<string, CommentNode>();
  const roots: CommentNode[] = [];

  for (const comment of comments) {
    byId.set(comment.id, { ...comment, replies: [] });
  }

  for (const comment of byId.values()) {
    if (comment.parent_id && byId.has(comment.parent_id)) {
      byId.get(comment.parent_id)?.replies.push(comment);
    } else {
      roots.push(comment);
    }
  }

  return roots;
}

function defaultOpenReplies(comments: CommentItem[]) {
  const state: Record<string, boolean> = {};

  for (const comment of comments) {
    if (!comment.parent_id) {
      state[comment.id] = true;
    }
  }

  return state;
}

function collectCommentBranchIds(rootId: string, comments: CommentItem[]) {
  const ids = new Set([rootId]);
  let changed = true;

  while (changed) {
    changed = false;
    for (const comment of comments) {
      if (comment.parent_id && ids.has(comment.parent_id) && !ids.has(comment.id)) {
        ids.add(comment.id);
        changed = true;
      }
    }
  }

  return ids;
}

function formatCompactCount(count: number) {
  if (count >= 1000) {
    return `${(count / 1000).toFixed(count >= 10000 ? 0 : 1)}K`;
  }

  return `${count}`;
}

function formatDate(date: string) {
  const parsed = new Date(date);
  const now = Date.now();

  if (now - parsed.getTime() < 60_000) {
    return "Just now";
  }

  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(parsed);
}
