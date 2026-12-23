import Link from "next/link";
import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { CriblyLogo } from "@/components/brand/cribly-logo";
import { DashboardMobileMenu } from "@/components/layout/dashboard-mobile-menu";

type DashboardShellProps = {
  title: string;
  navItems: Array<{
    href: string;
    label: string;
    icon?: LucideIcon;
  }>;
  logoHref?: string;
  logoutHref?: string;
  children: ReactNode;
};

export function DashboardShell({
  title,
  navItems,
  logoHref = "/",
  logoutHref = "/logout",
  children,
}: DashboardShellProps) {
  return (
    <div className="min-h-screen bg-slate-50">
      <div className="grid min-h-screen md:grid-cols-[260px_1fr]">
        <aside className="hidden border-r border-white/10 bg-slate-950 text-white md:block">
          <div className="sticky top-0 grid max-h-screen gap-6 overflow-y-auto px-4 py-5">
            <Link href={logoHref} className="inline-flex items-center">
              <CriblyLogo className="rounded-md bg-white px-2 py-1" />
            </Link>

            <div>
              <p className="text-xs font-semibold uppercase tracking-normal text-white/45">
                {title} portal
              </p>
              <p className="mt-1 text-lg font-semibold">Command center</p>
            </div>

            <nav className="grid gap-1 text-sm">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="inline-flex items-center gap-3 rounded-md px-3 py-2.5 font-medium text-white/75 transition hover:bg-white/10 hover:text-white"
                >
                  {item.icon ? <item.icon className="h-4 w-4" aria-hidden="true" /> : null}
                  <span>{item.label}</span>
                </Link>
              ))}
            </nav>

            <div className="rounded-lg border border-white/10 bg-white/5 p-4 text-sm text-white/75">
              <p className="font-semibold text-white">Need help?</p>
              <p className="mt-1 leading-6">Use support controls to keep owners and seekers moving.</p>
            </div>
          </div>
        </aside>

        <div className="min-w-0">
          <header className="sticky top-0 z-30 border-b bg-white md:static">
            <div className="flex min-h-16 flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
              <Link href={logoHref} className="inline-flex items-center md:hidden">
                <CriblyLogo className="h-10 rounded-md bg-white" />
              </Link>
              <div className="hidden md:block">
                <p className="text-xs font-semibold uppercase tracking-normal text-muted-foreground">
                  CRIBLY
                </p>
                <p className="text-base font-semibold">{title} Command Center</p>
              </div>
              <div className="flex items-center gap-2">
                <DashboardMobileMenu
                  title={title}
                  navItems={navItems.map((item) => ({
                    href: item.href,
                    label: item.label,
                  }))}
                />
                <form action={logoutHref} method="post">
                  <button
                    type="submit"
                    className="inline-flex h-10 items-center rounded-md border px-4 text-sm font-medium hover:bg-accent"
                  >
                    Logout
                  </button>
                </form>
              </div>
            </div>
          </header>

          <main className="px-4 py-6 sm:px-6 lg:px-8">{children}</main>
        </div>
      </div>
    </div>
  );
}
