"use client";

import { useState } from "react";
import {
  foodMenuDays,
  foodMenuMeals,
  hasFoodMenuItems,
  type FoodMenu,
  type FoodMenuDayKey,
} from "@/features/properties/food-menu";

type FoodMenuProps = {
  foodMenu: FoodMenu | null;
};

export function FoodMenu({ foodMenu }: FoodMenuProps) {
  const [activeDay, setActiveDay] = useState<FoodMenuDayKey>("monday");

  if (!hasFoodMenuItems(foodMenu)) {
    return (
      <div className="rounded-lg border bg-card p-4 text-sm text-muted-foreground">
        Food menu is not listed yet.
      </div>
    );
  }

  const activeDayMenu = foodMenu?.[activeDay];

  return (
    <div className="overflow-hidden rounded-lg border bg-[#eefaf7]">
      <div className="grid gap-4 p-4 md:grid-cols-[120px_minmax(0,1fr)]">
        <div className="grid content-start gap-2">
          <div className="px-3 py-1 text-center">
            <p className="text-sm font-semibold text-teal-700">Days</p>
            <p className="text-xs text-muted-foreground">Mon - Sun</p>
          </div>
          {foodMenuDays.map((day) => (
            <button
              key={day.key}
              type="button"
              onClick={() => setActiveDay(day.key)}
              className={
                activeDay === day.key
                  ? "rounded-full bg-white px-4 py-2 text-sm font-semibold text-teal-700 shadow-sm"
                  : "rounded-full px-4 py-2 text-sm font-medium text-muted-foreground hover:bg-white/70"
              }
            >
              {day.shortLabel}
            </button>
          ))}
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          {foodMenuMeals.map((meal) => {
            const entry = activeDayMenu?.[meal.key] ?? { time: "", items: [] };

            return (
              <div key={meal.key} className="grid gap-3">
                <div className="text-center">
                  <h3 className="font-semibold text-teal-700">{meal.label}</h3>
                  <p className="text-sm text-foreground">
                    {entry.time || meal.defaultTime}
                  </p>
                </div>
                <div className="min-h-72 rounded-lg bg-white p-4 shadow-sm">
                  {entry.items.length > 0 ? (
                    <ul className="divide-y text-center text-sm">
                      {entry.items.map((item) => (
                        <li key={item} className="py-3">
                          {item}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="flex h-full items-center justify-center text-center text-sm text-muted-foreground">
                      Menu not added for this meal.
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <p className="border-t bg-background/80 px-4 py-3 text-sm text-muted-foreground">
        This food menu is currently being served at the residence and may change in future.
      </p>
    </div>
  );
}
