"use client";

import { useState } from "react";
import { ReceiptText, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AdminCreateOwnerInvoiceForm } from "./admin-create-owner-invoice-form";

type InvoiceOwnerOption = Parameters<typeof AdminCreateOwnerInvoiceForm>[0]["owners"][number];

type AdminCreateOwnerInvoiceDialogProps = {
  owners: InvoiceOwnerOption[];
};

export function AdminCreateOwnerInvoiceDialog({ owners }: AdminCreateOwnerInvoiceDialogProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button type="button" onClick={() => setOpen(true)} className="h-10 bg-white text-slate-950 hover:bg-white/90">
        <ReceiptText className="h-4 w-4" aria-hidden="true" />
        Custom invoice
      </Button>

      {open ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/55 p-4">
          <div className="max-h-[88vh] w-full max-w-3xl overflow-hidden rounded-lg border bg-card shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b p-4">
              <div>
                <h2 className="text-lg font-semibold">Create custom Razorpay invoice</h2>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">
                  Use only for exceptions. Standard owner plans are created directly from Owner Subscription.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border hover:bg-accent"
                aria-label="Close invoice form"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="max-h-[calc(88vh-92px)] overflow-y-auto p-4">
              <AdminCreateOwnerInvoiceForm owners={owners} />
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
