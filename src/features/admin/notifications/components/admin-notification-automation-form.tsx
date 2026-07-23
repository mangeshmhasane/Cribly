"use client";

import { useActionState } from "react";
import type { NotificationChannel, NotificationTemplateKey, OwnerPlan } from "@prisma/client";
import {
  updateNotificationAutomationRule,
  type AdminNotificationTemplateActionState,
} from "@/features/admin/notifications/actions";
import {
  notificationAudiencePlanLabels,
  notificationChannelLabels,
  notificationTemplateKeyLabels,
  ownerPlanOptions,
} from "@/features/admin/notifications/notification-template-definitions";

type AutomationRule = {
  key: NotificationTemplateKey;
  channel: NotificationChannel;
  isEnabled: boolean;
  triggerOffsetDays: number;
  audiencePlan: OwnerPlan | null;
  maxAttempts: number;
  quietHoursStart: string | null;
  quietHoursEnd: string | null;
  isSaved: boolean;
};

const initialState: AdminNotificationTemplateActionState = {
  ok: false,
  message: "",
};

export function AdminNotificationAutomationForm({ rule }: { rule: AutomationRule }) {
  const [state, formAction, pending] = useActionState(
    updateNotificationAutomationRule,
    initialState,
  );

  return (
    <form action={formAction} className="grid gap-3 rounded-lg border bg-background p-4">
      <input type="hidden" name="key" value={rule.key} />
      <input type="hidden" name="channel" value={rule.channel} />

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-semibold">{notificationTemplateKeyLabels[rule.key]}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {notificationChannelLabels[rule.channel]} - {rule.isSaved ? "Saved rule" : "Default rule"}
          </p>
        </div>
        <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold">
          {rule.isEnabled ? "Enabled" : "Paused"}
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-4">
        <label className="grid gap-1 text-sm">
          <span className="font-medium">Active</span>
          <select
            name="isEnabled"
            defaultValue={rule.isEnabled ? "true" : "false"}
            className="h-10 rounded-md border bg-card px-3 outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="true">Yes</option>
            <option value="false">No</option>
          </select>
        </label>
        <label className="grid gap-1 text-sm">
          <span className="font-medium">Offset days</span>
          <input
            name="triggerOffsetDays"
            type="number"
            min={0}
            max={90}
            defaultValue={rule.triggerOffsetDays}
            className="h-10 rounded-md border bg-card px-3 outline-none focus:ring-2 focus:ring-ring"
          />
        </label>
        <label className="grid gap-1 text-sm">
          <span className="font-medium">Audience</span>
          <select
            name="audiencePlan"
            defaultValue={rule.audiencePlan ?? "ALL"}
            className="h-10 rounded-md border bg-card px-3 outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="ALL">{notificationAudiencePlanLabels.ALL}</option>
            {ownerPlanOptions.map((plan) => (
              <option key={plan} value={plan}>
                {notificationAudiencePlanLabels[plan]}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm">
          <span className="font-medium">Attempts</span>
          <input
            name="maxAttempts"
            type="number"
            min={1}
            max={5}
            defaultValue={rule.maxAttempts}
            className="h-10 rounded-md border bg-card px-3 outline-none focus:ring-2 focus:ring-ring"
          />
        </label>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-sm">
          <span className="font-medium">Quiet starts</span>
          <input
            name="quietHoursStart"
            type="time"
            defaultValue={rule.quietHoursStart ?? "21:00"}
            className="h-10 rounded-md border bg-card px-3 outline-none focus:ring-2 focus:ring-ring"
          />
        </label>
        <label className="grid gap-1 text-sm">
          <span className="font-medium">Quiet ends</span>
          <input
            name="quietHoursEnd"
            type="time"
            defaultValue={rule.quietHoursEnd ?? "09:00"}
            className="h-10 rounded-md border bg-card px-3 outline-none focus:ring-2 focus:ring-ring"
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
            Automation rules are saved now; actual scheduled sending will use these records later.
          </p>
        )}
        <button
          type="submit"
          disabled={pending}
          className="inline-flex h-9 items-center rounded-md bg-primary px-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {pending ? "Saving..." : "Save rule"}
        </button>
      </div>
    </form>
  );
}
