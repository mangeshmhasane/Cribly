export const propertyRuleTitles = {
  curfewTime: "Curfew time",
  unmarriedCoupleAllowed: "Unmarried couple allowed",
  visitorsAllowed: "Visitors allowed",
  guestsAllowed: "Guests allowed",
  smokingAllowed: "Smoking allowed",
  drinkingAllowed: "Alcohol allowed",
  petsAllowed: "Pets allowed",
  outsidersAllowed: "Outsiders allowed",
  additionalRules: "Additional rules",
} as const;

export type PropertyRuleKey = keyof typeof propertyRuleTitles;

export type PropertyRuleValues = {
  curfewTime?: string;
  unmarriedCoupleAllowed: boolean;
  visitorsAllowed: boolean;
  guestsAllowed: boolean;
  smokingAllowed: boolean;
  drinkingAllowed: boolean;
  petsAllowed: boolean;
  outsidersAllowed: boolean;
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
      title: propertyRuleTitles.unmarriedCoupleAllowed,
      description: values.unmarriedCoupleAllowed ? "Allowed" : "Not allowed",
    },
    {
      title: propertyRuleTitles.visitorsAllowed,
      description: values.visitorsAllowed ? "Allowed" : "Not allowed",
    },
    {
      title: propertyRuleTitles.guestsAllowed,
      description: values.guestsAllowed ? "Allowed" : "Not allowed",
    },
    {
      title: propertyRuleTitles.smokingAllowed,
      description: values.smokingAllowed ? "Allowed" : "Not allowed",
    },
    {
      title: propertyRuleTitles.drinkingAllowed,
      description: values.drinkingAllowed ? "Allowed" : "Not allowed",
    },
    {
      title: propertyRuleTitles.petsAllowed,
      description: values.petsAllowed ? "Allowed" : "Not allowed",
    },
    {
      title: propertyRuleTitles.outsidersAllowed,
      description: values.outsidersAllowed ? "Allowed" : "Not allowed",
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
