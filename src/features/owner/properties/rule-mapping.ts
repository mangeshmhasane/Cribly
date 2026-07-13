export const propertyRuleTitles = {
  curfewTime: "Curfew time",
  visitorsAllowed: "Visitors allowed",
  guestsAllowed: "Guests allowed",
  smokingAllowed: "Smoking allowed",
  drinkingAllowed: "Drinking allowed",
  additionalRules: "Additional rules",
} as const;

export type PropertyRuleKey = keyof typeof propertyRuleTitles;

export type PropertyRuleValues = {
  curfewTime?: string;
  visitorsAllowed: boolean;
  guestsAllowed: boolean;
  smokingAllowed: boolean;
  drinkingAllowed: boolean;
  additionalRules?: string;
};

export type PropertyRuleRow = {
  title: string;
  description: string;
};

export function buildRuleRows(values: PropertyRuleValues): PropertyRuleRow[] {
  const rows: Array<PropertyRuleRow | null> = [
    values.curfewTime
      ? {
          title: propertyRuleTitles.curfewTime,
          description: values.curfewTime,
        }
      : null,
    {
      title: propertyRuleTitles.visitorsAllowed,
      description: values.visitorsAllowed ? "Yes" : "No",
    },
    {
      title: propertyRuleTitles.guestsAllowed,
      description: values.guestsAllowed ? "Yes" : "No",
    },
    {
      title: propertyRuleTitles.smokingAllowed,
      description: values.smokingAllowed ? "Yes" : "No",
    },
    {
      title: propertyRuleTitles.drinkingAllowed,
      description: values.drinkingAllowed ? "Yes" : "No",
    },
    values.additionalRules
      ? {
          title: propertyRuleTitles.additionalRules,
          description: values.additionalRules,
        }
      : null,
  ];

  return rows.filter((row): row is { title: string; description: string } => row !== null);
}
