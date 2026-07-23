"use client";

import { useActionState } from "react";
import type { NotificationChannel, NotificationProviderHealth } from "@prisma/client";
import {
  updateNotificationProviderSetting,
  type AdminNotificationTemplateActionState,
} from "@/features/admin/notifications/actions";
import {
  notificationChannelLabels,
  notificationProviderHealthLabels,
} from "@/features/admin/notifications/notification-template-definitions";

type ProviderSetting = {
  channel: NotificationChannel;
  providerName: string;
  senderLabel: string | null;
  supportFrom: string | null;
  webhookUrl: string | null;
  isEnabled: boolean;
  isSandboxMode: boolean;
  health: NotificationProviderHealth;
  failureCount?: number;
  isSaved: boolean;
};

const initialState: AdminNotificationTemplateActionState = {
  ok: false,
  message: "",
};

const healthOptions: NotificationProviderHealth[] = [
  "NOT_CONFIGURED",
  "READY",
  "DEGRADED",
  "DISABLED",
];

export function AdminNotificationProviderForm({ setting }: { setting: ProviderSetting }) {
  const [state, formAction, pending] = useActionState(
    updateNotificationProviderSetting,
    initialState,
  );

  return (
    <form action={formAction} className="grid gap-3 rounded-lg border bg-background p-4">
      <input type="hidden" name="channel" value={setting.channel} />

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-semibold">{notificationChannelLabels[setting.channel]}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {setting.isSaved ? "Configured in database" : "Default draft, not saved yet"}
          </p>
        </div>
        <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold">
          {notificationProviderHealthLabels[setting.health]}
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-sm">
          <span className="font-medium">Provider</span>
          <input
            name="providerName"
            defaultValue={setting.providerName}
            className="h-10 rounded-md border bg-card px-3 outline-none focus:ring-2 focus:ring-ring"
            placeholder="Manual, Twilio, Interakt, SendGrid..."
          />
        </label>
        <label className="grid gap-1 text-sm">
          <span className="font-medium">Sender label</span>
          <input
            name="senderLabel"
            defaultValue={setting.senderLabel ?? ""}
            className="h-10 rounded-md border bg-card px-3 outline-none focus:ring-2 focus:ring-ring"
            placeholder="CRIBLY"
          />
        </label>
      </div>

      <label className="grid gap-1 text-sm">
        <span className="font-medium">From / support contact</span>
        <input
          name="supportFrom"
          defaultValue={setting.supportFrom ?? ""}
          className="h-10 rounded-md border bg-card px-3 outline-none focus:ring-2 focus:ring-ring"
          placeholder="support@cribly.in or approved WhatsApp sender"
        />
      </label>

      <label className="grid gap-1 text-sm">
        <span className="font-medium">Webhook URL</span>
        <input
          name="webhookUrl"
          defaultValue={setting.webhookUrl ?? ""}
          className="h-10 rounded-md border bg-card px-3 outline-none focus:ring-2 focus:ring-ring"
          placeholder="Provider callback URL, optional for now"
        />
      </label>

      <div className="grid gap-3 sm:grid-cols-3">
        <label className="grid gap-1 text-sm">
          <span className="font-medium">Enabled</span>
          <select
            name="isEnabled"
            defaultValue={setting.isEnabled ? "true" : "false"}
            className="h-10 rounded-md border bg-card px-3 outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="false">No</option>
            <option value="true">Yes</option>
          </select>
        </label>
        <label className="grid gap-1 text-sm">
          <span className="font-medium">Mode</span>
          <select
            name="isSandboxMode"
            defaultValue={setting.isSandboxMode ? "true" : "false"}
            className="h-10 rounded-md border bg-card px-3 outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="true">Sandbox</option>
            <option value="false">Live</option>
          </select>
        </label>
        <label className="grid gap-1 text-sm">
          <span className="font-medium">Health</span>
          <select
            name="health"
            defaultValue={setting.health}
            className="h-10 rounded-md border bg-card px-3 outline-none focus:ring-2 focus:ring-ring"
          >
            {healthOptions.map((health) => (
              <option key={health} value={health}>
                {notificationProviderHealthLabels[health]}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        {state.message ? (
          <p className={state.ok ? "text-sm font-medium text-emerald-700" : "text-sm font-medium text-rose-700"}>
            {state.message}
          </p>
        ) : (
          <p className="text-xs text-muted-foreground">
            Secrets/API keys should stay in environment variables, not in this form.
          </p>
        )}
        <button
          type="submit"
          disabled={pending}
          className="inline-flex h-9 items-center rounded-md bg-primary px-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {pending ? "Saving..." : "Save provider"}
        </button>
      </div>
    </form>
  );
}
