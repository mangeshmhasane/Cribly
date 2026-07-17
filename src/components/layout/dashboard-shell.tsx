import Link from "next/link";
import type { ReactNode } from "react";
import { CriblyLogo } from "@/components/brand/cribly-logo";

type DashboardShellProps = {
  title: string;
  navItems: Array<{
    href: string;
    label: string;
  }>;
  children: ReactNode;
};

export function DashboardShell({ title, navItems, children }: DashboardShellProps) {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="inline-flex items-center">
            <CriblyLogo />
          </Link>
          <div className="flex items-center gap-4">
            <span className="text-base font-semibold">{title}</span>
            <Link href="/logout" className="text-sm text-muted-foreground hover:text-foreground">
              Logout
            </Link>
          </div>
        </div>
      </header>
      <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 py-8 sm:px-6 md:grid-cols-[220px_1fr] lg:px-8">
        <aside>
          <nav className="grid max-h-[calc(100vh-7rem)] gap-2 overflow-y-auto pr-1 text-sm md:sticky md:top-6">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-md px-3 py-2 text-muted-foreground hover:bg-accent hover:text-accent-foreground"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </aside>
        <main>{children}</main>
      </div>
    </div>
  );
}
