"use client";

import type { ReactNode } from "react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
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

const promptDismissedStorageKey = "pg_finder_auth_prompt_dismissed_for_tab";
const openLoginEventName = "cribly-open-login";
const publicReadingPaths = new Set([
  "/user-agreement",
  "/terms",
  "/privacy-policy",
  "/disclaimer",
  "/refund-policy",
  "/cookie-policy",
  "/listing-policy",
  "/listing-agreement",
  "/pg-owner-listing-agreement",
]);

function subscribeToHydration() {
  return () => undefined;
}

function getHydratedSnapshot() {
  return true;
}

function getServerHydratedSnapshot() {
  return false;
}

function subscribeToPromptDismissed(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("pg-finder-auth-prompt", callback);

  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("pg-finder-auth-prompt", callback);
  };
}

function getPromptDismissedSnapshot() {
  return window.sessionStorage.getItem(promptDismissedStorageKey) === "true";
}

function getServerPromptDismissedSnapshot() {
  return false;
}

function publishPromptDismissedChange() {
  window.dispatchEvent(new Event("pg-finder-auth-prompt"));
}

export function PublicAuthShell({
  isAuthenticated,
  accountLabel,
  legalFooterLinks,
  children,
}: PublicAuthShellProps) {
  const pathname = usePathname();
  const isHydrated = useSyncExternalStore(
    subscribeToHydration,
    getHydratedSnapshot,
    getServerHydratedSnapshot,
  );
  const hasDismissedPrompt = useSyncExternalStore(
    subscribeToPromptDismissed,
    getPromptDismissedSnapshot,
    getServerPromptDismissedSnapshot,
  );
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const isPublicReadingPath = publicReadingPaths.has(pathname);
  const shouldAutoOpen =
    isHydrated && !isAuthenticated && !hasDismissedPrompt && !isPublicReadingPath;
  const isPopupOpen = !isAuthenticated && (isLoginOpen || shouldAutoOpen);

  function openLogin() {
    window.sessionStorage.removeItem(promptDismissedStorageKey);
    publishPromptDismissedChange();
    setIsLoginOpen(true);
  }

  function closeLogin() {
    window.sessionStorage.setItem(promptDismissedStorageKey, "true");
    publishPromptDismissedChange();
    setIsLoginOpen(false);
  }

  useEffect(() => {
    function handleOpenLogin() {
      window.sessionStorage.removeItem(promptDismissedStorageKey);
      publishPromptDismissedChange();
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
      <UserAuthPopup isOpen={isPopupOpen} onClose={closeLogin} />
    </div>
  );
}
