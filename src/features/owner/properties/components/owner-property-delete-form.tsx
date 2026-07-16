"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { deleteOwnerProperty, type OwnerPropertyActionState } from "../actions";

type OwnerPropertyDeleteFormProps = {
  propertyId: string;
};

const initialState: OwnerPropertyActionState = {
  ok: false,
  message: "",
};

function DeleteButton({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending || disabled}
      className="text-sm font-medium text-destructive hover:underline disabled:cursor-not-allowed disabled:opacity-50"
    >
      {pending ? "Deleting..." : "Delete"}
    </button>
  );
}

export function OwnerPropertyDeleteForm({ propertyId }: OwnerPropertyDeleteFormProps) {
  const [confirmation, setConfirmation] = useState("");
  const [state, formAction] = useActionState(deleteOwnerProperty, initialState);

  return (
    <form action={formAction} className="grid justify-items-end gap-1">
      <input type="hidden" name="propertyId" value={propertyId} />
      <input
        name="confirmation"
        value={confirmation}
        onChange={(event) => setConfirmation(event.target.value)}
        placeholder="Type DELETE"
        className="h-8 w-28 rounded-md border bg-background px-2 text-xs outline-none focus:ring-2 focus:ring-ring"
      />
      <DeleteButton disabled={confirmation !== "DELETE"} />
      {state.message ? (
        <p className={state.ok ? "max-w-40 text-right text-xs text-green-700" : "max-w-40 text-right text-xs text-destructive"}>
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
