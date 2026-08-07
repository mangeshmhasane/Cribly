import {
  Cigarette,
  HeartHandshake,
  ShieldCheck,
  UserRoundCheck,
  UsersRound,
  Wine,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { PropertyDetailData } from "../../detail-queries";

type RulesListProps = {
  rules: PropertyDetailData["rules"];
};

const ruleIcons: Array<[string[], LucideIcon]> = [
  [["couple", "unmarried"], HeartHandshake],
  [["visitor", "guest", "outsider"], UsersRound],
  [["smoking", "smoke"], Cigarette],
  [["alcohol", "drink"], Wine],
  [["pet"], UserRoundCheck],
];

function getRuleIcon(title: string) {
  const lowerTitle = title.toLowerCase();
  const match = ruleIcons.find(([keywords]) =>
    keywords.some((keyword) => lowerTitle.includes(keyword)),
  );

  return match?.[1] ?? ShieldCheck;
}

function isRuleAllowed(rule: PropertyDetailData["rules"][number]) {
  const value = `${rule.title} ${rule.description ?? ""}`.toLowerCase();

  if (value.includes("not allowed") || value.includes("no ")) {
    return false;
  }

  return value.includes("allowed") || value.includes("yes");
}

function shouldShowDescription(description: string | null) {
  if (!description) {
    return false;
  }

  const normalized = description.trim().toLowerCase();

  return !["allowed", "not allowed", "yes", "no"].includes(normalized);
}

export function RulesList({ rules }: RulesListProps) {
  if (rules.length === 0) {
    return (
      <div className="rounded-lg border bg-card p-4 text-sm text-muted-foreground">
        House rules are not listed yet.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">
      {rules.map((rule) => {
        const Icon = getRuleIcon(rule.title);
        const allowed = isRuleAllowed(rule);

        return (
          <div key={rule.id} className="rounded-lg border bg-card p-3 sm:p-4">
            <div className="flex items-start gap-2 sm:items-center sm:gap-3">
              <span
                className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg sm:h-9 sm:w-9 ${
                  allowed ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
                }`}
              >
                {allowed ? (
                  <Icon className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
                ) : (
                  <X className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-semibold leading-snug sm:text-base">{rule.title}</h3>
                <span
                  className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold sm:px-2.5 sm:py-1 sm:text-xs ${
                    allowed
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-rose-50 text-rose-700"
                  }`}
                >
                  {allowed ? "Allowed" : "Not allowed"}
                </span>
                {shouldShowDescription(rule.description) ? (
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">
                    {rule.description}
                  </p>
                ) : null}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
