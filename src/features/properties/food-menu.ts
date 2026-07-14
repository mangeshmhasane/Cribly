export const foodMenuDays = [
  { key: "monday", shortLabel: "Mon", label: "Monday" },
  { key: "tuesday", shortLabel: "Tue", label: "Tuesday" },
  { key: "wednesday", shortLabel: "Wed", label: "Wednesday" },
  { key: "thursday", shortLabel: "Thu", label: "Thursday" },
  { key: "friday", shortLabel: "Fri", label: "Friday" },
  { key: "saturday", shortLabel: "Sat", label: "Saturday" },
  { key: "sunday", shortLabel: "Sun", label: "Sunday" },
] as const;

export const foodMenuMeals = [
  { key: "breakfast", label: "Breakfast", defaultTime: "07:30 - 09:00" },
  { key: "lunch", label: "Lunch", defaultTime: "12:30 - 14:30" },
  { key: "dinner", label: "Dinner", defaultTime: "19:30 - 21:00" },
] as const;

export type FoodMenuDayKey = (typeof foodMenuDays)[number]["key"];
export type FoodMenuMealKey = (typeof foodMenuMeals)[number]["key"];

export type FoodMenuMeal = {
  time?: string;
  items: string[];
};

export type FoodMenu = Record<FoodMenuDayKey, Record<FoodMenuMealKey, FoodMenuMeal>>;

export function createEmptyFoodMenu(): FoodMenu {
  const menu = {} as FoodMenu;

  for (const day of foodMenuDays) {
    menu[day.key] = {} as Record<FoodMenuMealKey, FoodMenuMeal>;

    for (const meal of foodMenuMeals) {
      menu[day.key][meal.key] = {
        time: "",
        items: [],
      };
    }
  }

  return menu;
}

export function hasFoodMenuItems(foodMenu: FoodMenu | null | undefined) {
  if (!foodMenu) {
    return false;
  }

  return foodMenuDays.some((day) =>
    foodMenuMeals.some((meal) => {
      const entry = foodMenu[day.key]?.[meal.key];
      return Boolean(entry?.time || entry?.items.length);
    }),
  );
}

export function parseFoodMenu(value: unknown): FoodMenu | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const source = value as Partial<Record<FoodMenuDayKey, Partial<Record<FoodMenuMealKey, unknown>>>>;
  const menu = createEmptyFoodMenu();

  for (const day of foodMenuDays) {
    for (const meal of foodMenuMeals) {
      const entry = source[day.key]?.[meal.key];

      if (!entry || typeof entry !== "object") {
        continue;
      }

      const mealEntry = entry as Partial<FoodMenuMeal>;
      menu[day.key][meal.key] = {
        time: typeof mealEntry.time === "string" ? mealEntry.time : "",
        items: Array.isArray(mealEntry.items)
          ? mealEntry.items.filter((item): item is string => typeof item === "string")
          : [],
      };
    }
  }

  return hasFoodMenuItems(menu) ? menu : null;
}
