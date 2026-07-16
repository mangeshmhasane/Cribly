"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import {
  moderateAdminProperty,
  type AdminPropertyActionState,
} from "../actions";

type AdminPropertyReviewActionsProps = {
  propertyId: string;
  isVerified: boolean;
  isFeatured: boolean;
  status: string;
};

const initialState: AdminPropertyActionState = {
  ok: false,
  message: "",
};

function ActionButton({
  action,
  children,
  variant = "outline",
}: {
  action:
    | "approve"
    | "reject"
    | "request_changes"
    | "toggle_verified"
    | "toggle_featured"
    | "make_inactive"
    | "reactivate"
    | "archive";
  children: string;
  variant?: "primary" | "outline" | "danger";
}) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      name="action"
      value={action}
      disabled={pending}
      className={
        variant === "primary"
          ? "h-10 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
          : variant === "danger"
            ? "h-10 rounded-md border border-destructive/40 px-4 text-sm font-medium text-destructive hover:bg-destructive/10 disabled:opacity-60"
          : "h-10 rounded-md border px-4 text-sm font-medium hover:bg-accent hover:text-accent-foreground disabled:opacity-60"
      }
    >
      {pending ? "Saving..." : children}
    </button>
  );
}

export function AdminPropertyReviewActions({
  propertyId,
  isVerified,
  isFeatured,
  status,
}: AdminPropertyReviewActionsProps) {
  const [state, formAction] = useActionState(moderateAdminProperty, initialState);

  return (
    <form action={formAction} className="grid gap-4 rounded-lg border bg-card p-4">
      <input type="hidden" name="propertyId" value={propertyId} />
      <div>
        <h2 className="text-lg font-semibold">Moderation</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Approve, reject, feature, hide, archive, or update trust badges.
        </p>
      </div>

      <label className="grid gap-2 text-sm">
        <span className="font-medium">Admin note</span>
        <textarea
          name="note"
          rows={4}
          className="rounded-md border bg-background px-3 py-2 outline-none focus:ring-2 focus:ring-ring"
          placeholder="Reason for rejection or requested changes"
        />
      </label>

      {state.message ? (
        <p className={state.ok ? "text-sm text-green-700" : "text-sm text-destructive"}>
          {state.message}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-3">
        <ActionButton action="approve" variant="primary">
          Approve listing
        </ActionButton>
        <ActionButton action="request_changes">Request changes</ActionButton>
        <ActionButton action="reject">Reject</ActionButton>
        <ActionButton action="toggle_verified">
          {isVerified ? "Remove verified" : "Mark verified"}
        </ActionButton>
        <ActionButton action="toggle_featured">
          {isFeatured ? "Remove featured" : "Mark featured"}
        </ActionButton>
        {status === "INACTIVE" || status === "ARCHIVED" ? (
          <ActionButton action="reactivate">Reactivate</ActionButton>
        ) : (
          <ActionButton action="make_inactive">Make inactive</ActionButton>
        )}
        <ActionButton action="archive" variant="danger">Archive property</ActionButton>
      </div>
    </form>
  );
}
