import type { PropertyDetailData } from "../../detail-queries";

type RulesListProps = {
  rules: PropertyDetailData["rules"];
};

export function RulesList({ rules }: RulesListProps) {
  if (rules.length === 0) {
    return (
      <div className="rounded-lg border bg-card p-4 text-sm text-muted-foreground">
        House rules are not listed yet.
      </div>
    );
  }

  return (
    <div className="grid gap-3">
      {rules.map((rule) => (
        <div key={rule.id} className="rounded-lg border bg-card p-4">
          <h3 className="font-semibold">{rule.title}</h3>
          {rule.description ? (
            <p className="mt-1 text-sm leading-6 text-muted-foreground">
              {rule.description}
            </p>
          ) : null}
        </div>
      ))}
    </div>
  );
}
