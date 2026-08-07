"use client";

import { useActionState } from "react";
import {
  runNotificationAutomationNow,
  runNotificationRetryQueueNow,
  type AdminNotificationTemplateActionState,
} from "@/features/admin/notifications/actions";

const initialState: AdminNotificationTemplateActionState = {
  ok: false,
  message: "",
};

export function AdminNotificationAutomationRunForm() {
  const [state, formAction, pending] = useActionState(
    runNotificationAutomationNow,
    initialState,
  );
  const [retryState, retryAction, retryPending] = useActionState(
    runNotificationRetryQueueNow,
    initialState,
  );

  return (
    <div className="grid gap-3 rounded-lg border bg-blue-50 p-4 text-blue-950">
      <div>
        <p className="font-semibold">Run reminder automation now</p>
        <p className="mt-1 text-sm leading-6">
          This checks saved rules and creates delivery-log records for eligible owners. It does
          not send external SMS, WhatsApp, or email yet.
        </p>
      </div>
      <form action={formAction} className="flex flex-wrap items-center justify-between gap-3">
        {state.message ? (
          <p className={state.ok ? "text-sm font-medium text-emerald-700" : "text-sm font-medium text-rose-700"}>
            {state.message}
          </p>
        ) : (
          <p className="text-xs text-blue-800">
            Duplicate protection prevents the same automation reminder from being logged more than
            the rule attempt limit per day, and quiet-hour rules are skipped until the next window.
          </p>
        )}
        <button
          type="submit"
          disabled={pending}
          className="inline-flex h-10 items-center rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {pending ? "Running..." : "Run automation"}
        </button>
      </form>
      <form action={retryAction} className="flex flex-wrap items-center justify-between gap-3 border-t border-blue-200 pt-3">
        {retryState.message ? (
          <p className={retryState.ok ? "text-sm font-medium text-emerald-700" : "text-sm font-medium text-rose-700"}>
            {retryState.message}
          </p>
        ) : (
          <p className="text-xs text-blue-800">
            Failed provider records can be re-queued for another delivery attempt.
          </p>
        )}
        <button
          type="submit"
          disabled={retryPending}
          className="inline-flex h-10 items-center rounded-md border border-blue-300 bg-white px-4 text-sm font-semibold text-blue-950 hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {retryPending ? "Checking..." : "Run retry queue"}
        </button>
      </form>
    </div>
  );
}
