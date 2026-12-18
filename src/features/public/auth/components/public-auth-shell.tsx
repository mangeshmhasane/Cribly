"use client";

import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { PublicFooter } from "@/components/layout/public-footer";
import { PublicHeader } from "@/components/layout/public-header";
import { UserAuthPopup } from "@/features/public/auth/components/user-auth-popup";

type PublicAuthShellProps = {
  isAuthenticated: boolean;
  accountLabel?: string;
  legalFooterLinks?: {
    userLinks: Array<{ href: string; label: string }>;
    ownerLinks: Array<{ href: string; label: string }>;
  };
  children: ReactNode;
};

const openLoginEventName = "cribly-open-login";

export function PublicAuthShell({
  isAuthenticated,
  accountLabel,
  legalFooterLinks,
  children,
}: PublicAuthShellProps) {
  const [isLoginOpen, setIsLoginOpen] = useState(false);

  function openLogin() {
    setIsLoginOpen(true);
  }

  function closeLogin() {
    setIsLoginOpen(false);
  }

  useEffect(() => {
    function handleOpenLogin() {
      setIsLoginOpen(true);
    }

    window.addEventListener(openLoginEventName, handleOpenLogin);

    return () => window.removeEventListener(openLoginEventName, handleOpenLogin);
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <PublicHeader
        accountLabel={accountLabel}
        isAuthenticated={isAuthenticated}
        onOpenLogin={openLogin}
      />
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        {children}
      </main>
      <PublicFooter
        userLinks={legalFooterLinks?.userLinks}
        ownerLinks={legalFooterLinks?.ownerLinks}
      />
      <UserAuthPopup isOpen={isLoginOpen} onClose={closeLogin} />
    </div>
  );
}
