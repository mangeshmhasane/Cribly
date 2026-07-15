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
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {rules.map((rule) => {
        const Icon = getRuleIcon(rule.title);
        const allowed = isRuleAllowed(rule);

        return (
          <div key={rule.id} className="rounded-lg border bg-card p-4">
            <div className="flex items-center gap-3">
              <span
                className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                  allowed ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
                }`}
              >
                {allowed ? (
                  <Icon className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <X className="h-5 w-5" aria-hidden="true" />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="font-semibold">{rule.title}</h3>
                <span
                  className={`mt-1 inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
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
