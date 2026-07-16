"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { requestOwnerPackageUpgrade, type OwnerPackageActionState } from "../actions";
import {
  ownerPackagePlanConfig,
  ownerPackagePlanLabels,
  ownerPackagePlans,
  type OwnerPackagePlan,
} from "../package-plans";

type OwnerPackageRequestFormProps = {
  currentPlan: string;
  pendingPlan?: string | null;
};

const initialState: OwnerPackageActionState = {
  ok: false,
  message: "",
};

function SubmitButton({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={pending || disabled}>
      {pending ? "Requesting..." : "Request upgrade"}
    </Button>
  );
}

export function OwnerPackageRequestForm({
  currentPlan,
  pendingPlan,
}: OwnerPackageRequestFormProps) {
  const [selectedPlan, setSelectedPlan] = useState<OwnerPackagePlan>("GROWTH");
  const [state, formAction] = useActionState(requestOwnerPackageUpgrade, initialState);
  const selectedConfig = ownerPackagePlanConfig[selectedPlan];
  const requestDisabled = Boolean(pendingPlan) || selectedPlan === currentPlan;

  return (
    <form action={formAction} className="grid gap-5">
      <input type="hidden" name="requestedPlan" value={selectedPlan} />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {ownerPackagePlans.map((plan) => {
          const config = ownerPackagePlanConfig[plan];
          const isCurrent = plan === currentPlan;
          const isPending = plan === pendingPlan;
          const isSelected = plan === selectedPlan;

          return (
            <button
              key={plan}
              type="button"
              onClick={() => setSelectedPlan(plan)}
              className={`grid min-h-56 gap-4 rounded-lg border bg-card p-5 text-left transition-colors hover:border-primary/60 ${
                isSelected ? "border-primary ring-2 ring-primary/20" : ""
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-semibold">{ownerPackagePlanLabels[plan]}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">{config.highlight}</p>
                </div>
                {isCurrent ? (
                  <span className="rounded-md bg-primary/10 px-2 py-1 text-xs font-semibold text-primary">
                    Current
                  </span>
                ) : null}
                {isPending ? (
                  <span className="rounded-md bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-700">
                    Pending
                  </span>
                ) : null}
              </div>
              <p className="text-sm leading-6 text-muted-foreground">{config.description}</p>
              <div className="grid gap-2 text-sm">
                <span>{config.propertyLimit} property listings</span>
                <span>WhatsApp leads: {config.whatsappLeadAccess ? "Included" : "Not included"}</span>
                <span>Lead export: {config.leadExportAccess ? "Included" : "Not included"}</span>
              </div>
            </button>
          );
        })}
      </div>

      <section className="grid gap-3 rounded-lg border bg-card p-5">
        <div>
          <h2 className="text-lg font-semibold">
            Request {ownerPackagePlanLabels[selectedPlan]}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {selectedConfig.propertyLimit} listings, WhatsApp{" "}
            {selectedConfig.whatsappLeadAccess ? "enabled" : "disabled"}, export{" "}
            {selectedConfig.leadExportAccess ? "enabled" : "disabled"}.
          </p>
        </div>
        <textarea
          name="message"
          rows={3}
          placeholder="Optional message for admin, for example number of properties you want to onboard."
          className="rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
        />
        {pendingPlan ? (
          <p className="text-sm text-amber-700">
            You already have a pending request for {ownerPackagePlanLabels[pendingPlan as OwnerPackagePlan] ?? pendingPlan}.
          </p>
        ) : null}
        {state.message ? (
          <p className={state.ok ? "text-sm text-green-700" : "text-sm text-destructive"}>
            {state.message}
          </p>
        ) : null}
        <div>
          <SubmitButton disabled={requestDisabled} />
        </div>
      </section>
    </form>
  );
}
