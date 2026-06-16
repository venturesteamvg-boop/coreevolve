"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Bell,
  Bookmark,
  FileText,
  Home,
  Menu,
  PenLine,
  Search,
  User,
  X,
} from "lucide-react";
import { LogoutButton } from "@/components/auth/logout-button";
import { SearchBox } from "@/components/layout/search-box";
import { DefaultAvatar } from "@/components/shared/default-avatar";
import { useClickOutside } from "@/hooks/use-click-outside";
import { cn } from "@/lib/utils";
import type { MediumNavKey } from "@/components/layout/navbar";

type NavItem = {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  key: MediumNavKey;
};

const primaryNav: NavItem[] = [
  { label: "Home", href: "/home", icon: Home, key: "home" },
  { label: "Library", href: "/bookmarks", icon: Bookmark, key: "library" },
  { label: "Profile", href: "/profile", icon: User, key: "profile" },
  { label: "Stories", href: "/editor", icon: FileText, key: "stories" },
];

type MediumShellClientProps = {
  active: MediumNavKey;
  username: string;
  displayName: string;
  avatarUrl?: string | null;
  children: React.ReactNode;
  rightRail?: React.ReactNode;
};

type NotificationItem = {
  id: string;
  type: "follow" | "comment" | "like" | "bookmark";
  created_at: string;
  actor: {
    username: string | null;
    full_name: string | null;
    avatar_url: string | null;
  } | null;
};

type ApiResponse<T> = {
  data: T | null;
  error: { message: string } | null;
};

export function MediumShellClient({
  active,
  username,
  displayName,
  avatarUrl,
  children,
  rightRail,
}: MediumShellClientProps) {
  const [isSidebarOpen, setIsSidebarOpen] = React.useState(true);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = React.useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = React.useState(false);
  const notificationsRef = React.useRef<HTMLDivElement | null>(null);
  const navItems = React.useMemo(
    () =>
      primaryNav.map((item) =>
        item.key === "profile"
          ? { ...item, href: `/profile/${encodeURIComponent(username)}` }
          : item,
      ),
    [username],
  );

  useClickOutside(
    notificationsRef,
    () => setIsNotificationsOpen(false),
    isNotificationsOpen,
  );

  return (
    <div className="medium-shell min-h-screen bg-white text-[#242424]">
      <header className="sticky top-0 z-40 h-[58px] border-b border-[#E6E6E6] bg-white md:h-16">
        <div className="flex h-full items-center gap-4 px-5 md:gap-5 md:px-6">
          <button
            type="button"
            onClick={() => setIsSidebarOpen((value) => !value)}
            className="hidden h-10 w-10 items-center justify-center rounded-full text-[#6B6B6B] transition hover:bg-[#F2F2F2] md:inline-flex"
            aria-label={isSidebarOpen ? "Close sidebar" : "Open sidebar"}
            title={isSidebarOpen ? "Close sidebar" : "Open sidebar"}
          >
            <Menu className="h-6 w-6" />
          </button>
          <button
            type="button"
            onClick={() => setIsMobileSidebarOpen(true)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#6B6B6B] transition hover:bg-[#F2F2F2] md:hidden"
            aria-label="Open sidebar"
          >
            <Menu className="h-6 w-6" />
          </button>
          <Link
            href="/home"
            className="flex min-w-0 items-center gap-2 font-serif text-[32px] font-bold leading-none tracking-tight md:gap-3 md:text-[38px]"
          >
            <Image
              src="/logo.png"
              alt=""
              width={40}
              height={40}
              className="hidden h-10 w-10 object-contain sm:block"
            />
            CoreEvolve
          </Link>
          <SearchBox />
          <div className="ml-auto flex items-center gap-3 text-[#6B6B6B] md:gap-5">
            <Link
              href="/search"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full transition hover:bg-[#F2F2F2] md:hidden"
              aria-label="Search"
            >
              <Search className="h-6 w-6" />
            </Link>
            <Link
              href="/new-story"
              className="hidden items-center gap-2 text-sm transition hover:text-[#242424] sm:inline-flex"
            >
              <PenLine className="h-6 w-6" />
              <span className="hidden sm:inline">Write</span>
            </Link>
            <div ref={notificationsRef} className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => setIsNotificationsOpen((value) => !value)}
                className="flex h-10 w-10 items-center justify-center rounded-full transition hover:bg-[#F2F2F2] hover:text-[#242424]"
                aria-label="Notifications"
                aria-expanded={isNotificationsOpen}
              >
                <Bell className="h-6 w-6" />
              </button>
              {isNotificationsOpen ? (
                <NotificationsPopover onClose={() => setIsNotificationsOpen(false)} />
              ) : null}
            </div>
            <Link href={`/profile/${username}`} aria-label="Profile" className="shrink-0">
              <DefaultAvatar name={displayName} src={avatarUrl} size="md" />
            </Link>
            <div className="hidden lg:block">
              <LogoutButton />
            </div>
          </div>
        </div>
      </header>
      <MobileSidebar
        active={active}
        isOpen={isMobileSidebarOpen}
        navItems={navItems}
        onClose={() => setIsMobileSidebarOpen(false)}
      />

      <div
        className={cn(
          "grid w-full transition-[grid-template-columns] duration-300 ease-in-out",
          rightRail
            ? "xl:[grid-template-columns:var(--sidebar-width)_minmax(0,1fr)_240px] md:[grid-template-columns:var(--sidebar-width)_minmax(0,1fr)]"
            : "md:[grid-template-columns:var(--sidebar-width)_minmax(0,1fr)]",
        )}
        style={
          {
            "--sidebar-width": isSidebarOpen ? "216px" : "0px",
          } as React.CSSProperties
        }
      >
        <MediumSidebar active={active} isOpen={isSidebarOpen} navItems={navItems} />
        <div className="min-w-0 transition-all duration-300 md:border-l md:border-[#E6E6E6]">
          {children}
        </div>
        {rightRail ? (
          <aside className="hidden border-l border-[#E6E6E6] px-5 py-12 xl:block">
            <div className="sticky top-28">{rightRail}</div>
          </aside>
        ) : null}
      </div>
    </div>
  );
}

function MobileSidebar({
  active,
  isOpen,
  navItems,
  onClose,
}: {
  active: MediumNavKey;
  isOpen: boolean;
  navItems: NavItem[];
  onClose: () => void;
}) {
  React.useEffect(() => {
    if (!isOpen) {
      return;
    }

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen]);

  return (
    <div
      className={cn(
        "fixed inset-0 z-[70] md:hidden",
        isOpen ? "pointer-events-auto" : "pointer-events-none",
      )}
      aria-hidden={!isOpen}
    >
      <button
        type="button"
        onClick={onClose}
        className={cn(
          "absolute inset-0 bg-black/18 transition-opacity duration-300",
          isOpen ? "opacity-100" : "opacity-0",
        )}
        aria-label="Close sidebar overlay"
      />
      <aside
        className={cn(
          "relative h-full w-[82vw] max-w-[354px] bg-white shadow-[6px_0_22px_rgba(0,0,0,0.14)] transition-transform duration-300 ease-out",
          isOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex h-[58px] items-center justify-between border-b border-[#E6E6E6] px-7">
          <Link
            href="/home"
            onClick={onClose}
            className="font-serif text-[34px] font-bold leading-none tracking-tight text-[#242424]"
          >
            CoreEvolve
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full text-[#6B6B6B] hover:bg-[#F2F2F2]"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <nav className="space-y-2 px-7 py-8">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = item.key === active;

            return (
              <Link
                key={item.key}
                href={item.href}
                onClick={onClose}
                className={cn(
                  "flex h-14 items-center gap-5 rounded-md text-[22px] transition hover:bg-[#F9F9F9]",
                  isActive ? "font-medium text-[#242424]" : "text-[#6B6B6B]",
                )}
              >
                <Icon className="h-7 w-7" />
                {item.label}
              </Link>
            );
          })}

          <div className="my-8 h-px bg-[#E6E6E6]" />
          <div className="space-y-4 text-[18px] text-[#6B6B6B]">
            <div className="flex items-center gap-5">
              <DefaultAvatar name="CoreEvolve Staff" size="sm" variant="publication" />
              CoreEvolve Staff
            </div>
            <p className="max-w-[240px] leading-7">
              Find writers and publications to follow.
              <br />
              <span className="underline">See suggestions</span>
            </p>
          </div>
        </nav>
      </aside>
    </div>
  );
}

function NotificationsPopover({ onClose }: { onClose: () => void }) {
  const [notifications, setNotifications] = React.useState<NotificationItem[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);

  React.useEffect(() => {
    let cancelled = false;

    fetch("/api/notifications")
      .then(async (response) => {
        if (!response.ok) {
          return [];
        }

        const result = (await response.json()) as ApiResponse<NotificationItem[]>;
        return result.data ?? [];
      })
      .catch(() => [])
      .then((items) => {
        if (!cancelled) {
          setNotifications(items);
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="absolute right-0 top-12 z-50 w-[360px] rounded-[4px] border border-[#E6E6E6] bg-white shadow-[0_2px_12px_rgba(0,0,0,0.14)]">
      <div className="flex items-center justify-between border-b border-[#E6E6E6] px-5 py-4">
        <h2 className="text-[18px] font-bold text-[#242424]">Notifications</h2>
        <button
          type="button"
          onClick={onClose}
          className="text-[14px] text-[#1A8917]"
        >
          Close
        </button>
      </div>
      <div className="py-2">
        {isLoading ? (
          <div className="px-5 py-6 text-[14px] text-[#6B6B6B]">Loading notifications...</div>
        ) : notifications.length > 0 ? (
          notifications.slice(0, 5).map((item) => {
            const actorName = item.actor?.full_name || item.actor?.username || "Someone";

            return (
              <div key={item.id} className="flex gap-3 px-5 py-4 hover:bg-[#F9F9F9]">
                <DefaultAvatar name={actorName} src={item.actor?.avatar_url} size="sm" />
                <div>
                  <p className="text-[14px] font-medium text-[#242424]">{actorName}</p>
                  <p className="mt-1 text-[14px] leading-5 text-[#6B6B6B]">
                    {notificationText(item.type)}
                  </p>
                  <p className="mt-2 text-[13px] text-[#6B6B6B]">
                    {formatNotificationDate(item.created_at)}
                  </p>
                </div>
              </div>
            );
          })
        ) : (
          <div className="px-5 py-8 text-[14px] leading-6 text-[#6B6B6B]">
            No notifications yet.
          </div>
        )}
      </div>
      <div className="border-t border-[#E6E6E6] px-5 py-4">
        <Link
          href="/notifications"
          onClick={onClose}
          className="text-[14px] text-[#1A8917]"
        >
          View all notifications
        </Link>
      </div>
    </div>
  );
}

function notificationText(type: NotificationItem["type"]) {
  switch (type) {
    case "comment":
      return "responded to your story";
    case "like":
      return "liked your story";
    case "bookmark":
      return "saved your story";
    case "follow":
      return "followed you";
    default:
      return "sent you a notification";
  }
}

function formatNotificationDate(value: string) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
  }).format(new Date(value));
}

function MediumSidebar({
  active,
  isOpen,
  navItems,
}: {
  active: MediumNavKey;
  isOpen: boolean;
  navItems: NavItem[];
}) {
  return (
    <aside
      className={cn(
        "sticky top-16 hidden h-[calc(100vh-4rem)] overflow-hidden transition-all duration-300 md:block",
        isOpen ? "opacity-100" : "pointer-events-none opacity-0",
      )}
    >
      <nav className="w-[216px] space-y-1 px-6 pt-0 pb-6">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = item.key === active;

          return (
            <Link
              key={item.key}
              href={item.href}
              className={cn(
                "flex h-12 items-center gap-5 rounded-md text-[18px] transition hover:bg-[#F9F9F9]",
                isActive ? "font-medium text-[#242424]" : "text-[#6B6B6B]",
              )}
            >
              <Icon className="h-6 w-6" />
              {item.label}
            </Link>
          );
        })}

        <div className="my-8 h-px bg-[#E6E6E6]" />
      </nav>
    </aside>
  );
}
