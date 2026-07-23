"use client";

import { useActionState } from "react";
import type { NotificationChannel, NotificationTemplateKey } from "@prisma/client";
import {
  updateNotificationTemplate,
  type AdminNotificationTemplateActionState,
} from "@/features/admin/notifications/actions";
import {
  notificationChannelLabels,
  notificationTemplateKeyLabels,
} from "@/features/admin/notifications/notification-template-definitions";

type Template = {
  key: NotificationTemplateKey;
  channel: NotificationChannel;
  title: string;
  body: string;
  ctaLabel: string | null;
  ctaUrl: string | null;
  isActive: boolean;
  isSaved: boolean;
};

const initialState: AdminNotificationTemplateActionState = {
  ok: false,
  message: "",
};

export function AdminNotificationTemplateForm({ template }: { template: Template }) {
  const [state, formAction, pending] = useActionState(updateNotificationTemplate, initialState);

  return (
    <form action={formAction} className="grid gap-3 rounded-lg border bg-background p-4">
      <input type="hidden" name="key" value={template.key} />
      <input type="hidden" name="channel" value={template.channel} />

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-semibold">
            {notificationTemplateKeyLabels[template.key]} - {notificationChannelLabels[template.channel]}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {template.isSaved ? "Saved template" : "Default draft, not saved yet"}
          </p>
        </div>
        <label className="flex items-center gap-2 text-xs font-semibold">
          <select
            name="isActive"
            defaultValue={template.isActive ? "true" : "false"}
            className="h-8 rounded-md border bg-card px-2 outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </label>
      </div>

      <label className="grid gap-1 text-sm">
        <span className="font-medium">Title</span>
        <input
          name="title"
          defaultValue={template.title}
          className="h-10 rounded-md border bg-card px-3 outline-none focus:ring-2 focus:ring-ring"
        />
      </label>

      <label className="grid gap-1 text-sm">
        <span className="font-medium">Message body</span>
        <textarea
          name="body"
          defaultValue={template.body}
          rows={5}
          className="rounded-md border bg-card px-3 py-2 outline-none focus:ring-2 focus:ring-ring"
        />
      </label>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-sm">
          <span className="font-medium">CTA label</span>
          <input
            name="ctaLabel"
            defaultValue={template.ctaLabel ?? ""}
            className="h-10 rounded-md border bg-card px-3 outline-none focus:ring-2 focus:ring-ring"
            placeholder="View plans"
          />
        </label>
        <label className="grid gap-1 text-sm">
          <span className="font-medium">CTA URL</span>
          <input
            name="ctaUrl"
            defaultValue={template.ctaUrl ?? ""}
            className="h-10 rounded-md border bg-card px-3 outline-none focus:ring-2 focus:ring-ring"
            placeholder="/owner/packages#request-package"
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        {state.message ? (
          <p className={state.ok ? "text-sm font-medium text-emerald-700" : "text-sm font-medium text-rose-700"}>
            {state.message}
          </p>
        ) : (
          <p className="text-xs text-muted-foreground">
            Variables such as {"{{ownerName}}"} and {"{{planName}}"} are supported as placeholders.
          </p>
        )}
        <button
          type="submit"
          disabled={pending}
          className="inline-flex h-9 items-center rounded-md bg-primary px-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {pending ? "Saving..." : "Save template"}
        </button>
      </div>
    </form>
  );
}
