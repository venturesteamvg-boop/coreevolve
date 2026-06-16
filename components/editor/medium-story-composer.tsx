"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import LinkExtension from "@tiptap/extension-link";
import ImageExtension from "@tiptap/extension-image";
import CodeBlockLowlight from "@tiptap/extension-code-block-lowlight";
import { Node } from "@tiptap/core";
import { all, createLowlight } from "lowlight";
import {
  Bell,
  Bold,
  Braces,
  Code,
  Code2,
  Heading2,
  Heading1,
  Image as ImageIcon,
  Italic,
  Link as LinkIcon,
  List,
  MessageSquareLock,
  MoreHorizontal,
  Plus,
  Quote,
  Video,
  X,
} from "lucide-react";
import { DefaultAvatar } from "@/components/shared/default-avatar";
import { useClickOutside } from "@/hooks/use-click-outside";

type MediumStoryComposerProps = {
  displayName: string;
  avatarUrl?: string | null;
};

type ApiResponse<T> = {
  data: T | null;
  error: { message?: string } | null;
};

type PublishedPostResponse = {
  id: string;
  slug: string;
};

const lowlight = createLowlight(all);

const VideoEmbed = Node.create({
  name: "videoEmbed",
  group: "block",
  atom: true,
  addAttributes() {
    return {
      src: { default: null },
    };
  },
  parseHTML() {
    return [{ tag: "div[data-video-embed]" }];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      "div",
      {
        "data-video-embed": "",
        class: "story-video-embed",
      },
      ["video", { src: HTMLAttributes.src, controls: "true" }],
    ];
  },
});

const EmbedCard = Node.create({
  name: "embedCard",
  group: "block",
  atom: true,
  addAttributes() {
    return {
      href: { default: null },
    };
  },
  parseHTML() {
    return [{ tag: "div[data-embed-card]" }];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      "div",
      {
        "data-embed-card": "",
        class: "story-embed-card",
      },
      ["a", { href: HTMLAttributes.href, target: "_blank", rel: "noreferrer" }, HTMLAttributes.href],
    ];
  },
});

export function MediumStoryComposer({ displayName, avatarUrl = null }: MediumStoryComposerProps) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [bodyText, setBodyText] = useState("");
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishError, setPublishError] = useState("");
  const [isBlockMenuOpen, setIsBlockMenuOpen] = useState(false);
  const [isEmbedInputOpen, setIsEmbedInputOpen] = useState(false);
  const [embedUrl, setEmbedUrl] = useState("");
  const [isLinkInputOpen, setIsLinkInputOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [linkRange, setLinkRange] = useState<{ from: number; to: number } | null>(null);
  const [hasSelection, setHasSelection] = useState(false);
  const [isCurrentLineEmpty, setIsCurrentLineEmpty] = useState(true);
  const [plusButtonTop, setPlusButtonTop] = useState(0);
  const [toolbarPosition, setToolbarPosition] = useState({ left: 0, top: 0 });
  const editorAreaRef = useRef<HTMLDivElement | null>(null);
  const linkInputRef = useRef<HTMLInputElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const blockMenuRef = useRef<HTMLDivElement | null>(null);
  const embedInputWrapRef = useRef<HTMLDivElement | null>(null);
  const linkInputWrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isLinkInputOpen) {
      linkInputRef.current?.focus();
      linkInputRef.current?.select();
    }
  }, [isLinkInputOpen]);

  useClickOutside(blockMenuRef, () => setIsBlockMenuOpen(false), isBlockMenuOpen);
  useClickOutside(embedInputWrapRef, () => setIsEmbedInputOpen(false), isEmbedInputOpen);
  useClickOutside(linkInputWrapRef, closeLinkInput, isLinkInputOpen);

  function syncEditorState(activeEditor: NonNullable<ReturnType<typeof useEditor>>) {
    setBodyText(activeEditor.getText().trim());
    const selectedNode = activeEditor.state.selection.$from.nodeAfter;
    const isMediaSelection =
      activeEditor.isActive("image") ||
      activeEditor.isActive("videoEmbed") ||
      activeEditor.isActive("embedCard") ||
      activeEditor.isActive("codeBlock") ||
      selectedNode?.type.name === "image" ||
      selectedNode?.type.name === "videoEmbed" ||
      selectedNode?.type.name === "embedCard";
    setHasSelection(!activeEditor.state.selection.empty && !isMediaSelection);

    const { from } = activeEditor.state.selection;
    const currentBlock = activeEditor.state.selection.$from.parent;
    const isEmptyParagraph =
      currentBlock.type.name === "paragraph" && currentBlock.textContent.trim().length === 0;
    setIsCurrentLineEmpty(isEmptyParagraph);

    const cursorCoords = activeEditor.view.coordsAtPos(from);
    const editorAreaRect = editorAreaRef.current?.getBoundingClientRect();
    if (editorAreaRect) {
      setPlusButtonTop(Math.max(0, cursorCoords.top - editorAreaRect.top - 3));
    }

    if (!activeEditor.state.selection.empty) {
      const start = cursorCoords;
      const end = activeEditor.view.coordsAtPos(activeEditor.state.selection.to);
      const viewportWidth =
        typeof window === "undefined" ? 1024 : window.innerWidth;
      setToolbarPosition({
        left: Math.min(Math.max(16, (start.left + end.right) / 2), viewportWidth - 16),
        top: Math.max(16, start.top - 58),
      });
    }
  }

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        codeBlock: false,
      }),
      CodeBlockLowlight.configure({
        lowlight,
        defaultLanguage: "typescript",
      }),
      LinkExtension.configure({
        openOnClick: false,
        autolink: true,
      }),
      ImageExtension.configure({
        allowBase64: true,
      }),
      VideoEmbed,
      EmbedCard,
      Placeholder.configure({
        placeholder: "Tell your story...",
      }),
    ],
    immediatelyRender: false,
    content: "",
    onUpdate({ editor: activeEditor }) {
      syncEditorState(activeEditor);
    },
    onSelectionUpdate({ editor: activeEditor }) {
      syncEditorState(activeEditor);
    },
    editorProps: {
      handleKeyDown(view, event) {
        if (event.key !== "Backspace") {
          return false;
        }

        const { state, dispatch } = view;
        const { selection } = state;

        if (!selection.empty) {
          return false;
        }

        const { $from } = selection;
        if ($from.depth === 0) {
          return false;
        }

        const currentBlock = $from.parent;
        const parentDepth = $from.depth - 1;
        const parentNode = $from.node(parentDepth);
        const currentBlockIndex = $from.index(parentDepth);
        const previousNode = currentBlockIndex > 0 ? parentNode.child(currentBlockIndex - 1) : null;

        if (!previousNode) {
          return false;
        }

        const removablePreviousNode =
          previousNode.type.name === "image" ||
          previousNode.type.name === "videoEmbed" ||
          previousNode.type.name === "embedCard";

        if (
          currentBlock.type.name !== "paragraph" ||
          currentBlock.textContent.length > 0 ||
          $from.parentOffset !== 0 ||
          !removablePreviousNode
        ) {
          return false;
        }

        const currentBlockStart = $from.before($from.depth);
        dispatch(state.tr.delete(currentBlockStart - previousNode.nodeSize, currentBlockStart));
        return true;
      },
      attributes: {
        class:
          "min-h-[460px] border-0 bg-white px-0 py-0 text-[26px] leading-[1.45] text-[#242424] outline-none [font-family:var(--font-cormorant-garamond)] md:min-h-[520px] md:text-[30px]",
      },
    },
  });

  const canPublish = useMemo(
    () => title.trim().length > 0 && bodyText.length > 0,
    [title, bodyText],
  );

  function buildExcerpt() {
    const normalized = bodyText.replace(/\s+/g, " ").trim();
    if (normalized.length <= 220) {
      return normalized;
    }

    return `${normalized.slice(0, 217).trimEnd()}...`;
  }

  function findFirstRemoteImageUrl(node: unknown): string | null {
    if (!node || typeof node !== "object") {
      return null;
    }

    const record = node as { type?: unknown; attrs?: { src?: unknown }; content?: unknown };
    if (
      record.type === "image" &&
      typeof record.attrs?.src === "string" &&
      /^https?:\/\//i.test(record.attrs.src)
    ) {
      return record.attrs.src;
    }

    if (Array.isArray(record.content)) {
      for (const child of record.content) {
        const src = findFirstRemoteImageUrl(child);
        if (src) {
          return src;
        }
      }
    }

    return null;
  }

  async function publishStory() {
    if (!editor || !canPublish || isPublishing) {
      return;
    }

    setIsPublishing(true);
    setPublishError("");

    try {
      const content = editor.getJSON();
      const createResponse = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          excerpt: buildExcerpt(),
          content,
          cover_image_url: findFirstRemoteImageUrl(content),
          visibility: "public",
          tagIds: [],
        }),
      });

      if (createResponse.status === 401) {
        router.push(`/login?next=${encodeURIComponent("/new-story")}`);
        return;
      }

      const created = (await createResponse.json()) as ApiResponse<PublishedPostResponse>;
      if (!createResponse.ok || !created.data?.id) {
        throw new Error(created.error?.message ?? "Could not save your draft.");
      }

      const publishResponse = await fetch(`/api/posts/${created.data.id}/publish`, {
        method: "POST",
      });
      const published = (await publishResponse.json()) as ApiResponse<PublishedPostResponse>;

      if (!publishResponse.ok || !published.data?.slug) {
        throw new Error(published.error?.message ?? "Draft saved, but publishing failed.");
      }

      router.push(`/post/${published.data.slug}`);
      router.refresh();
    } catch (error) {
      setPublishError(error instanceof Error ? error.message : "Could not publish your story.");
    } finally {
      setIsPublishing(false);
    }
  }

  function openLinkInput() {
    if (!editor) return;
    const previousUrl = editor.getAttributes("link").href as string | undefined;
    setLinkRange({
      from: editor.state.selection.from,
      to: editor.state.selection.to,
    });
    setLinkUrl(previousUrl ?? "");
    setIsLinkInputOpen(true);
  }

  function closeLinkInput() {
    setIsLinkInputOpen(false);
    setLinkUrl("");
    setLinkRange(null);
    editor?.chain().focus().run();
  }

  function applyLink() {
    if (!editor || !linkRange) return;

    const command = editor.chain().focus().setTextSelection(linkRange).extendMarkRange("link");
    if (linkUrl.trim()) {
      command.setLink({ href: linkUrl.trim() }).run();
    } else {
      command.unsetLink().run();
    }

    setIsLinkInputOpen(false);
    setLinkUrl("");
    setLinkRange(null);
  }

  function insertImage() {
    imageInputRef.current?.click();
    setIsBlockMenuOpen(false);
  }

  function insertVideo() {
    videoInputRef.current?.click();
    setIsBlockMenuOpen(false);
  }

  function insertEmbed() {
    setEmbedUrl("");
    setIsEmbedInputOpen(true);
    setIsBlockMenuOpen(false);
  }

  function insertCodeBlock() {
    if (!editor) return;

    editor.chain().focus().toggleCodeBlock().run();
    setIsBlockMenuOpen(false);
  }

  function insertSelectedFile(file: File | undefined, type: "image" | "video") {
    if (!file || !editor) return;

    const reader = new FileReader();
    reader.onload = () => {
      const src = String(reader.result);

      if (type === "image") {
        editor.chain().focus().setImage({ src, alt: file.name }).run();
      } else {
        editor.chain().focus().insertContent({ type: "videoEmbed", attrs: { src } }).run();
      }
    };
    reader.readAsDataURL(file);
  }

  function submitEmbed() {
    if (!editor || !embedUrl.trim()) return;

    editor.chain().focus().insertContent({ type: "embedCard", attrs: { href: embedUrl.trim() } }).run();
    setEmbedUrl("");
    setIsEmbedInputOpen(false);
  }

  function movePastEmptyEmbedInput() {
    if (!editor) return;

    editor.chain().focus().keyboardShortcut("Enter").run();
    setEmbedUrl("");
    setIsEmbedInputOpen(false);
  }

  return (
    <main className="min-h-screen bg-white text-[#242424]">
      <header className="mx-auto flex h-[64px] w-full max-w-[1220px] items-center px-5 md:h-20 md:px-8">
        <div className="flex items-center gap-4">
          <Link href="/home" className="font-serif text-[32px] font-bold leading-none md:text-[34px]">
            CoreEvolve
          </Link>
          <span className="hidden text-[15px] text-[#242424] sm:inline">Draft</span>
        </div>

        <div className="ml-auto flex items-center gap-3 text-[#6B6B6B] sm:gap-5 md:gap-6">
          <button
            type="button"
            disabled={!canPublish || isPublishing}
            onClick={publishStory}
            className={
              canPublish && !isPublishing
                ? "rounded-full bg-[#1A8917] px-4 py-2 text-[14px] font-medium text-white transition hover:bg-[#156D12]"
                : "cursor-not-allowed rounded-full bg-[#CDE8CC] px-4 py-2 text-[14px] font-medium text-white"
            }
          >
            {isPublishing ? "Publishing..." : "Publish"}
          </button>
          <MoreHorizontal className="hidden h-6 w-6 sm:block" />
          <Bell className="hidden h-6 w-6 sm:block" />
          <DefaultAvatar name={displayName} src={avatarUrl} size="md" />
        </div>
      </header>
      {publishError ? (
        <p className="mx-auto w-full max-w-[850px] px-5 text-[14px] text-[#C94A44] md:px-8">
          {publishError}
        </p>
      ) : null}

      <section className="mx-auto mt-12 w-full max-w-[850px] px-5 md:mt-24 md:px-8">
        <input
          ref={imageInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(event) => {
            insertSelectedFile(event.target.files?.[0], "image");
            event.target.value = "";
          }}
        />
        <input
          ref={videoInputRef}
          type="file"
          accept="video/*"
          className="hidden"
          onChange={(event) => {
            insertSelectedFile(event.target.files?.[0], "video");
            event.target.value = "";
          }}
        />
        <input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          className="w-full border-0 bg-white text-[46px] font-bold leading-tight text-[#242424] outline-none placeholder:font-normal placeholder:text-[#B3B3B3] [font-family:var(--font-cormorant-garamond)] md:text-[52px]"
          placeholder="Title"
          aria-label="Story title"
        />
        <div ref={editorAreaRef} className="relative mt-8 pl-[54px] md:pl-[68px]">
          {!isEmbedInputOpen ? (
            <div
              ref={blockMenuRef}
              className="absolute left-0 transition-[top] duration-150 ease-out"
              style={{ top: plusButtonTop }}
            >
              {isCurrentLineEmpty ? (
                <button
                  type="button"
                  onClick={() => setIsBlockMenuOpen((value) => !value)}
                  className="mt-1 flex h-10 w-10 items-center justify-center rounded-full border border-[#6B6B6B] text-[#6B6B6B] transition hover:border-[#242424] hover:text-[#242424]"
                  aria-label="Add content"
                  aria-expanded={isBlockMenuOpen}
                >
                  {isBlockMenuOpen ? <X className="h-6 w-6" /> : <Plus className="h-6 w-6" />}
                </button>
              ) : null}
              {isBlockMenuOpen ? (
                <div className="absolute left-11 top-0 z-20 flex max-w-[calc(100vw-88px)] items-center gap-2 overflow-x-auto rounded-full bg-white px-2 py-2 md:left-12 md:gap-3">
                  <EditorButton label="Image" onClick={insertImage} green>
                    <ImageIcon className="h-5 w-5" />
                  </EditorButton>
                  <EditorButton label="Video" onClick={insertVideo} green>
                    <Video className="h-5 w-5" />
                  </EditorButton>
                  <EditorButton label="Embed" onClick={insertEmbed} green>
                    <Code2 className="h-5 w-5" />
                  </EditorButton>
                  <EditorButton label="Code block" onClick={insertCodeBlock} green>
                    <Braces className="h-5 w-5" />
                  </EditorButton>
                  <EditorButton label="More" onClick={() => setIsBlockMenuOpen(false)} green>
                    <MoreHorizontal className="h-5 w-5" />
                  </EditorButton>
                </div>
              ) : null}
            </div>
          ) : null}
          <div className="story-editor relative">
            {isEmbedInputOpen ? (
              <div
                ref={embedInputWrapRef}
                className="absolute left-0 right-0 z-20 bg-white"
                style={{ top: plusButtonTop }}
              >
                <input
                  value={embedUrl}
                  onChange={(event) => setEmbedUrl(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      if (embedUrl.trim()) {
                        submitEmbed();
                      } else {
                        movePastEmptyEmbedInput();
                      }
                    }
                    if (event.key === "Escape") {
                      setEmbedUrl("");
                      setIsEmbedInputOpen(false);
                    }
                  }}
                  autoFocus
                  className="w-full border-0 bg-white py-1 font-sans text-[22px] text-[#242424] outline-none placeholder:text-[#B3B3B3] md:text-[28px]"
                  placeholder="Paste a link to embed content from another site (e.g. X) and press Enter"
                  aria-label="Embed URL"
                />
              </div>
            ) : null}
            {editor && isLinkInputOpen ? (
              <div
                ref={linkInputWrapRef}
                className="fixed z-50 flex h-[58px] w-[min(390px,calc(100vw-32px))] -translate-x-1/2 items-center rounded-[4px] bg-[#242424] px-4 text-white shadow-[0_2px_12px_rgba(0,0,0,0.18)] after:absolute after:left-1/2 after:top-full after:h-0 after:w-0 after:-translate-x-1/2 after:border-x-[9px] after:border-t-[9px] after:border-x-transparent after:border-t-[#242424] md:h-[64px] md:px-5"
                style={{ left: toolbarPosition.left, top: toolbarPosition.top }}
              >
                <input
                  ref={linkInputRef}
                  value={linkUrl}
                  onChange={(event) => setLinkUrl(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      applyLink();
                    }
                    if (event.key === "Escape") {
                      event.preventDefault();
                      closeLinkInput();
                    }
                  }}
                  className="min-w-0 flex-1 border-0 bg-transparent text-[20px] text-white outline-none placeholder:text-[#8F8F8F]"
                  placeholder="Paste or type a link..."
                  aria-label="Link URL"
                />
                <button
                  type="button"
                  onClick={closeLinkInput}
                  className="ml-4 flex h-9 w-9 items-center justify-center rounded-full text-white transition hover:bg-white/15"
                  aria-label="Close link input"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            ) : null}
            {editor && hasSelection && !isLinkInputOpen ? (
              <div
                className="fixed z-50 inline-flex max-w-[calc(100vw-24px)] -translate-x-1/2 items-center gap-1 overflow-x-auto rounded-[4px] bg-[#242424] px-3 py-3 text-white shadow-[0_2px_12px_rgba(0,0,0,0.18)] after:absolute after:left-1/2 after:top-full after:h-0 after:w-0 after:-translate-x-1/2 after:border-x-[8px] after:border-t-[8px] after:border-x-transparent after:border-t-[#242424] md:gap-2 md:px-4"
                style={{ left: toolbarPosition.left, top: toolbarPosition.top }}
              >
                <EditorButton
                  label="Bold"
                  onClick={() => editor.chain().focus().toggleBold().run()}
                  isActive={editor.isActive("bold")}
                  dark
                >
                  <Bold className="h-4 w-4" />
                </EditorButton>
                <EditorButton
                  label="Italic"
                  onClick={() => editor.chain().focus().toggleItalic().run()}
                  isActive={editor.isActive("italic")}
                  dark
                >
                  <Italic className="h-4 w-4" />
                </EditorButton>
                <EditorButton
                  label="Link"
                  onClick={openLinkInput}
                  isActive={editor.isActive("link")}
                  dark
                >
                  <LinkIcon className="h-4 w-4" />
                </EditorButton>
                <span className="mx-2 h-7 w-px bg-white/25" />
                <EditorButton
                  label="Large heading"
                  onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
                  isActive={editor.isActive("heading", { level: 1 })}
                  dark
                >
                  <Heading1 className="h-5 w-5" />
                </EditorButton>
                <EditorButton
                  label="Heading"
                  onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
                  isActive={editor.isActive("heading", { level: 2 })}
                  dark
                >
                  <Heading2 className="h-4 w-4" />
                </EditorButton>
                <EditorButton
                  label="Quote"
                  onClick={() => editor.chain().focus().toggleBlockquote().run()}
                  isActive={editor.isActive("blockquote")}
                  dark
                >
                  <Quote className="h-4 w-4" />
                </EditorButton>
                <EditorButton
                  label="Bullet list"
                  onClick={() => editor.chain().focus().toggleBulletList().run()}
                  isActive={editor.isActive("bulletList")}
                  dark
                >
                  <List className="h-4 w-4" />
                </EditorButton>
                <span className="mx-2 h-7 w-px bg-white/25" />
                <EditorButton
                  label="Code"
                  onClick={() => editor.chain().focus().toggleCode().run()}
                  isActive={editor.isActive("code")}
                  dark
                >
                  <Code className="h-4 w-4" />
                </EditorButton>
                <EditorButton
                  label="Private note"
                  onClick={() => editor.chain().focus().toggleBlockquote().run()}
                  dark
                >
                  <MessageSquareLock className="h-4 w-4" />
                </EditorButton>
              </div>
            ) : null}
            <EditorContent editor={editor} />
          </div>
        </div>
      </section>
    </main>
  );
}

function EditorButton({
  label,
  onClick,
  isActive,
  dark,
  green,
  children,
}: {
  label: string;
  onClick: () => void;
  isActive?: boolean;
  dark?: boolean;
  green?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        green
          ? "flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#1A8917] text-[#1A8917] transition hover:bg-[#EAF7EA]"
          : dark
          ? `flex h-8 w-8 items-center justify-center rounded-full transition ${
              isActive ? "bg-white text-[#242424]" : "text-white hover:bg-white/15"
            }`
          : `flex h-8 w-8 items-center justify-center rounded-full transition ${
              isActive ? "bg-[#242424] text-white" : "text-[#6B6B6B] hover:bg-[#F2F2F2]"
            }`
      }
      aria-label={label}
      title={label}
    >
      {children}
    </button>
  );
}
