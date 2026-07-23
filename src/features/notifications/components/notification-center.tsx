import Link from "next/link";
import { BellRing, CheckCircle2, Mail, MessageCircle, Smartphone } from "lucide-react";
import type { NotificationChannel } from "@prisma/client";
import { formatDate } from "@/lib/format";
import {
  notificationChannelLabels,
  notificationTemplateKeyLabels,
} from "@/features/admin/notifications/notification-template-definitions";

type NotificationItem = {
  id: string;
  key: keyof typeof notificationTemplateKeyLabels;
  channel: NotificationChannel;
  provider: string;
  renderedTitle: string;
  renderedBody: string;
  ctaLabel: string | null;
  ctaUrl: string | null;
  createdAt: Date;
  ownerReadAt?: Date | null;
  userReadAt?: Date | null;
};

type Preference = {
  inAppEnabled: boolean;
  smsEnabled: boolean;
  whatsappEnabled: boolean;
  emailEnabled: boolean;
  promotionalEnabled: boolean;
  transactionalEnabled: boolean;
};

type NotificationCenterProps = {
  title: string;
  description: string;
  notifications: NotificationItem[];
  unreadCount: number;
  preference: Preference;
  readField: "ownerReadAt" | "userReadAt";
  markOneAction: (formData: FormData) => void;
  markAllAction: () => void;
  preferenceAction: (formData: FormData) => void;
};

const preferenceFields: Array<{
  name: keyof Preference;
  label: string;
  helper: string;
}> = [
  { name: "inAppEnabled", label: "In-app", helper: "Show notifications inside CRIBLY." },
  { name: "smsEnabled", label: "SMS", helper: "Allow transactional SMS reminders." },
  {
    name: "whatsappEnabled",
    label: "WhatsApp",
    helper: "Allow WhatsApp updates when enabled by package/provider.",
  },
  { name: "emailEnabled", label: "Email", helper: "Allow email receipts and important updates." },
  {
    name: "transactionalEnabled",
    label: "Transactional",
    helper: "Payment, booking, lead, and account updates.",
  },
  {
    name: "promotionalEnabled",
    label: "Promotional",
    helper: "Offers, upgrades, and marketing nudges.",
  },
];

const channelIcons: Record<NotificationChannel, typeof BellRing> = {
  IN_APP: BellRing,
  SMS: Smartphone,
  WHATSAPP: MessageCircle,
  EMAIL: Mail,
};

export function NotificationCenter({
  title,
  description,
  notifications,
  unreadCount,
  preference,
  readField,
  markOneAction,
  markAllAction,
  preferenceAction,
}: NotificationCenterProps) {
  return (
    <div className="grid gap-6">
      <section className="rounded-lg border bg-card p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase text-primary">Notifications</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-normal">{title}</h1>
            <p className="mt-2 max-w-2xl text-muted-foreground">{description}</p>
          </div>
          <div className="rounded-lg bg-primary/10 px-4 py-3 text-right">
            <p className="text-2xl font-semibold text-primary">{unreadCount}</p>
            <p className="text-xs font-medium text-muted-foreground">Unread</p>
          </div>
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="grid gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-semibold">Inbox</h2>
            <form action={markAllAction}>
              <button
                type="submit"
                className="inline-flex h-9 items-center rounded-md border px-3 text-sm font-semibold hover:bg-accent"
              >
                Mark all as read
              </button>
            </form>
          </div>

          {notifications.map((notification) => {
            const isRead = Boolean(notification[readField]);
            const Icon = channelIcons[notification.channel];

            return (
              <article
                key={notification.id}
                className={`rounded-lg border bg-card p-4 shadow-sm ${
                  isRead ? "opacity-80" : "border-primary/30"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold">{notification.renderedTitle}</h3>
                        {!isRead ? (
                          <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground">
                            New
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {notificationTemplateKeyLabels[notification.key]} -{" "}
                        {notificationChannelLabels[notification.channel]} -{" "}
                        {formatDate(notification.createdAt)}
                      </p>
                      <p className="mt-3 max-w-3xl whitespace-pre-line text-sm leading-6 text-muted-foreground">
                        {notification.renderedBody}
                      </p>
                    </div>
                  </div>
                  <form action={markOneAction}>
                    <input type="hidden" name="notificationId" value={notification.id} />
                    <button
                      type="submit"
                      className="inline-flex h-9 items-center gap-2 rounded-md border px-3 text-sm font-semibold hover:bg-accent"
                    >
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      {isRead ? "Read" : "Mark read"}
                    </button>
                  </form>
                </div>
                {notification.ctaLabel && notification.ctaUrl ? (
                  <Link
                    href={notification.ctaUrl}
                    className="mt-4 inline-flex h-9 items-center rounded-md bg-primary px-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
                  >
                    {notification.ctaLabel}
                  </Link>
                ) : null}
              </article>
            );
          })}

          {notifications.length === 0 ? (
            <div className="rounded-lg border bg-card p-6 text-muted-foreground">
              No notifications yet. Important CRIBLY updates will appear here.
            </div>
          ) : null}
        </div>

        <aside className="rounded-lg border bg-card p-5 shadow-sm">
          <h2 className="text-lg font-semibold">Notification preferences</h2>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">
            Control which communication types CRIBLY can use. Transactional updates are recommended.
          </p>
          <form action={preferenceAction} className="mt-4 grid gap-3">
            {preferenceFields.map((field) => (
              <label
                key={field.name}
                className="flex items-start justify-between gap-4 rounded-md border bg-background p-3"
              >
                <span>
                  <span className="block text-sm font-semibold">{field.label}</span>
                  <span className="mt-1 block text-xs leading-5 text-muted-foreground">
                    {field.helper}
                  </span>
                </span>
                <select
                  name={field.name}
                  defaultValue={preference[field.name] ? "true" : "false"}
                  className="h-9 rounded-md border bg-card px-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                >
                  <option value="true">On</option>
                  <option value="false">Off</option>
                </select>
              </label>
            ))}
            <button
              type="submit"
              className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
            >
              Save preferences
            </button>
          </form>
        </aside>
      </section>
    </div>
  );
}
