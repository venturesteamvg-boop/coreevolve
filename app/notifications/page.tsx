import { MediumShell } from "@/components/layout/navbar";
import { DefaultAvatar } from "@/components/shared/default-avatar";
import { requireUser } from "@/lib/supabase/auth";
import { getNotifications } from "@/services/notification-service";
import type { NotificationWithActor } from "@/lib/db/notifications";

export default async function NotificationsPage() {
  const user = await requireUser();
  const notifications = await getNotifications(user.id).catch(() => []);

  return (
    <MediumShell active="home">
      <main className="mx-auto w-full max-w-[900px] px-5 py-10 md:px-12 md:py-16 xl:px-16">
        <h1 className="text-[38px] font-bold leading-tight tracking-tight text-[#242424] md:text-[52px]">
          Notifications
        </h1>

        <div className="mt-12 border-b border-[#E6E6E6]">
          <div className="flex gap-10 text-[15px] text-[#6B6B6B]">
            <span className="border-b border-[#242424] pb-5 font-medium text-[#242424]">
              All
            </span>
            <span className="pb-5">Responses</span>
          </div>
        </div>

        <section className="mt-10 space-y-8 md:mt-14 md:space-y-10">
          {notifications.length > 0 ? (
            notifications.map((notification) => (
              <NotificationRow key={notification.id} notification={notification} />
            ))
          ) : (
            <div className="flex min-h-[260px] items-center justify-center border border-dashed border-[#DADADA] bg-[#FCFCFC] px-8 text-center">
              <div>
                <h2 className="text-[22px] font-bold text-[#242424]">
                  No notifications yet
                </h2>
                <p className="mt-3 max-w-[420px] text-[16px] leading-7 text-[#6B6B6B]">
                  Follows, responses, likes, and bookmarks from real activity will appear here.
                </p>
              </div>
            </div>
          )}
        </section>
      </main>
    </MediumShell>
  );
}

function NotificationRow({ notification }: { notification: NotificationWithActor }) {
  const actorName =
    notification.actor?.full_name || notification.actor?.username || "Someone";

  return (
    <article className="flex gap-4">
      <DefaultAvatar name={actorName} src={notification.actor?.avatar_url} size="md" />
      <div className="max-w-[760px] pt-1">
        <p className="text-[16px] leading-6 text-[#242424]">
          <span className="font-medium">{actorName}</span>{" "}
          <span className="text-[#6B6B6B]">{notificationText(notification.type)}</span>
        </p>
        <p className="text-[15px] leading-6 text-[#6B6B6B]">
          {formatNotificationDate(notification.created_at)}
        </p>
      </div>
    </article>
  );
}

function notificationText(type: NotificationWithActor["type"]) {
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
    year: "numeric",
  }).format(new Date(value));
}
