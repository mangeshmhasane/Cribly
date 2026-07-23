"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell, ClipboardList, Heart, LogOut, UserRound } from "lucide-react";
import { CriblyLogo } from "@/components/brand/cribly-logo";

type PublicHeaderProps = {
  isAuthenticated: boolean;
  accountLabel?: string;
  unreadNotificationCount?: number;
  onOpenLogin: () => void;
};

export function PublicHeader({
  isAuthenticated,
  accountLabel,
  unreadNotificationCount = 0,
  onOpenLogin,
}: PublicHeaderProps) {
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement>(null);
  const accountInitial = (accountLabel || "Account").trim().charAt(0).toUpperCase();

  useEffect(() => {
    if (!isAccountOpen) {
      return;
    }

    function closeOnOutsideClick(event: PointerEvent) {
      if (
        accountMenuRef.current &&
        !accountMenuRef.current.contains(event.target as Node)
      ) {
        setIsAccountOpen(false);
      }
    }

    function closeOnScroll() {
      setIsAccountOpen(false);
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsAccountOpen(false);
      }
    }

    document.addEventListener("pointerdown", closeOnOutsideClick);
    window.addEventListener("scroll", closeOnScroll, true);
    document.addEventListener("keydown", closeOnEscape);

    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      window.removeEventListener("scroll", closeOnScroll, true);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [isAccountOpen]);

  return (
    <header className="border-b bg-background">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="inline-flex items-center">
          <CriblyLogo />
        </Link>
        <nav className="flex items-center text-sm text-muted-foreground">
          {isAuthenticated ? (
            <div ref={accountMenuRef} className="relative">
              <button
                type="button"
                aria-expanded={isAccountOpen}
                aria-haspopup="menu"
                onClick={() => setIsAccountOpen((current) => !current)}
                className="flex cursor-pointer list-none items-center gap-2 rounded-full border bg-card py-1.5 pl-1.5 pr-3 text-foreground shadow-sm transition hover:border-primary/40 hover:bg-accent"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                  {accountInitial || "U"}
                </span>
                <span className="hidden max-w-32 truncate font-medium sm:inline">
                  {accountLabel || "Account"}
                </span>
              </button>
              {isAccountOpen ? (
                <div
                  role="menu"
                  className="absolute right-0 top-11 z-40 grid w-56 gap-2 rounded-md border bg-background p-3 text-sm shadow-lg"
                >
                  <p className="font-medium text-foreground">{accountLabel || "Logged in"}</p>
                  <Link
                    href="/account"
                    role="menuitem"
                    onClick={() => setIsAccountOpen(false)}
                    className="rounded-md px-2 py-2 hover:bg-accent"
                  >
                    Profile
                  </Link>
                  <Link
                    href="/account/notifications"
                    role="menuitem"
                    onClick={() => setIsAccountOpen(false)}
                    className="flex items-center justify-between gap-2 rounded-md px-2 py-2 hover:bg-accent"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Bell className="h-4 w-4" aria-hidden="true" />
                      Notifications
                    </span>
                    {unreadNotificationCount > 0 ? (
                      <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground">
                        {unreadNotificationCount}
                      </span>
                    ) : null}
                  </Link>
                  <Link
                    href="/account/requests"
                    role="menuitem"
                    onClick={() => setIsAccountOpen(false)}
                    className="flex items-center gap-2 rounded-md px-2 py-2 hover:bg-accent"
                  >
                    <ClipboardList className="h-4 w-4" aria-hidden="true" />
                    My Requests
                  </Link>
                  <Link
                    href="/account/saved"
                    role="menuitem"
                    onClick={() => setIsAccountOpen(false)}
                    className="flex items-center gap-2 rounded-md px-2 py-2 hover:bg-accent"
                  >
                    <Heart className="h-4 w-4" aria-hidden="true" />
                    Saved PGs
                  </Link>
                  <form action="/logout" method="post">
                    <button
                      type="submit"
                      role="menuitem"
                      className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left hover:bg-accent"
                    >
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                      Logout
                    </button>
                  </form>
                </div>
              ) : null}
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenLogin}
              className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-2 font-medium text-foreground shadow-sm transition hover:border-primary/40 hover:bg-accent"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-primary">
                <UserRound className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="hidden sm:inline">Login / Signup</span>
              <span className="sm:hidden">Login</span>
            </button>
          )}
        </nav>
      </div>
    </header>
  );
}
