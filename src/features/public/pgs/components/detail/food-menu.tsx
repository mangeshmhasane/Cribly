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
      <div className="hidden gap-4 p-4 md:grid md:grid-cols-[120px_minmax(0,1fr)]">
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

      <div className="overflow-x-auto p-3 md:hidden">
        <table className="w-full min-w-[620px] border-separate border-spacing-0 overflow-hidden rounded-lg bg-white text-xs shadow-sm">
          <thead>
            <tr className="bg-teal-50 text-left text-teal-800">
              <th className="w-24 border-b px-3 py-3 font-semibold">Day</th>
              {foodMenuMeals.map((meal) => (
                <th key={meal.key} className="border-b px-3 py-3 font-semibold">
                  <div>{meal.label}</div>
                  <div className="mt-1 text-xs font-medium text-muted-foreground">
                    {foodMenuDays.some((day) => foodMenu?.[day.key]?.[meal.key]?.time)
                      ? "Timing as listed"
                      : meal.defaultTime}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {foodMenuDays.map((day) => (
              <tr key={day.key} className="align-top even:bg-slate-50/70">
                <th className="border-b px-3 py-3 text-left font-semibold text-foreground">
                  {day.label}
                </th>
                {foodMenuMeals.map((meal) => {
                  const entry = foodMenu?.[day.key]?.[meal.key] ?? { time: "", items: [] };

                  return (
                    <td key={meal.key} className="border-b px-3 py-3">
                      <p className="mb-2 text-xs font-semibold text-teal-700">
                        {entry.time || meal.defaultTime}
                      </p>
                      {entry.items.length > 0 ? (
                        <ul className="grid gap-1.5 text-muted-foreground">
                          {entry.items.map((item) => (
                            <li key={item} className="leading-5">
                              {item}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <span className="text-muted-foreground">Not added</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="border-t bg-background/80 px-4 py-3 text-sm text-muted-foreground">
        This food menu is currently being served at the residence and may change in future.
      </p>
    </div>
  );
}
