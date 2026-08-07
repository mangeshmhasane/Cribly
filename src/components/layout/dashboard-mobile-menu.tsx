"use client";

import Link from "next/link";
import { Menu, X } from "lucide-react";
import { useState } from "react";

type DashboardMobileMenuProps = {
  title: string;
  navItems: Array<{
    href: string;
    label: string;
  }>;
};

export function DashboardMobileMenu({ title, navItems }: DashboardMobileMenuProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="md:hidden">
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="inline-flex h-10 items-center gap-2 rounded-full border bg-slate-950 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-expanded={isOpen}
        aria-controls="dashboard-mobile-menu"
      >
        <Menu className="h-4 w-4" aria-hidden="true" />
        Menu
      </button>

      {isOpen ? (
        <div className="fixed inset-0 z-50">
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setIsOpen(false)}
            className="absolute inset-0 bg-slate-950/45"
          />
          <aside
            id="dashboard-mobile-menu"
            className="relative grid h-full w-[min(84vw,21rem)] content-start gap-4 overflow-y-auto bg-white p-4 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3 border-b pb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-normal text-muted-foreground">
                  {title} portal
                </p>
                <p className="mt-1 text-lg font-semibold">Command center</p>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border bg-background text-muted-foreground hover:bg-accent hover:text-foreground"
                aria-label="Hide menu"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <nav className="grid gap-2">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setIsOpen(false)}
                  className="inline-flex items-center gap-3 rounded-xl border bg-slate-50 px-3 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-primary/50 hover:bg-white hover:text-primary"
                >
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-xs font-bold text-primary shadow-sm">
                    {item.label.slice(0, 1)}
                  </span>
                  <span>{item.label}</span>
                </Link>
              ))}
            </nav>
          </aside>
        </div>
      ) : null}
    </div>
  );
}
