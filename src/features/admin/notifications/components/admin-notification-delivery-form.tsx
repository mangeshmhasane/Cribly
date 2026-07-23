"use client";

import { useActionState } from "react";
import type { NotificationChannel, NotificationTemplateKey } from "@prisma/client";
import {
  recordManualNotificationDelivery,
  type AdminNotificationTemplateActionState,
} from "@/features/admin/notifications/actions";

const initialState: AdminNotificationTemplateActionState = {
  ok: false,
  message: "",
};

export function AdminNotificationDeliveryForm({
  ownerId,
  templateKey,
  channel,
}: {
  ownerId: string;
  templateKey: NotificationTemplateKey;
  channel: NotificationChannel;
}) {
  const [state, formAction, pending] = useActionState(
    recordManualNotificationDelivery,
    initialState,
  );

  return (
    <form action={formAction} className="grid gap-3 rounded-lg border bg-background p-4">
      <input type="hidden" name="ownerId" value={ownerId} />
      <input type="hidden" name="key" value={templateKey} />
      <input type="hidden" name="channel" value={channel} />

      <div className="grid gap-3 sm:grid-cols-[180px_1fr]">
        <label className="grid gap-1 text-sm">
          <span className="font-medium">Delivery status</span>
          <select
            name="status"
            defaultValue="LOGGED"
            className="h-10 rounded-md border bg-card px-3 outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="LOGGED">Logged manually</option>
            <option value="SENT">Sent manually</option>
            <option value="FAILED">Failed</option>
            <option value="SKIPPED">Skipped</option>
          </select>
        </label>
        <label className="grid gap-1 text-sm">
          <span className="font-medium">Admin note</span>
          <input
            name="adminNote"
            className="h-10 rounded-md border bg-card px-3 outline-none focus:ring-2 focus:ring-ring"
            placeholder="Called owner, WhatsApp sent manually, waiting for reply..."
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        {state.message ? (
          <p className={state.ok ? "text-sm font-medium text-emerald-700" : "text-sm font-medium text-rose-700"}>
            {state.message}
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">
            This records the attempt only. External delivery providers are not connected yet.
          </p>
        )}
        <button
          type="submit"
          disabled={pending}
          className="inline-flex h-10 items-center rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {pending ? "Recording..." : "Record delivery"}
        </button>
      </div>
    </form>
  );
}
