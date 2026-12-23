import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { createSessionToken } from "@/server/auth/session";
import AccountPage from "@/app/(public)/account/page";
import SavedPage from "@/app/(public)/account/saved/page";
import RequestsPage from "@/app/(public)/account/requests/page";
import SupportPage from "@/app/(public)/account/support/page";
import SupportTicketPage from "@/app/(public)/account/support/[id]/page";
import NotificationsPage from "@/app/(public)/account/notifications/page";
import { GET as attachment } from "@/app/(public)/account/support/attachments/[id]/open/route";
import { updateUserProfileAction } from "@/features/public/account/actions";
import { createLoggedInCallbackRequest, toggleSavedProperty } from "@/features/public/pgs/actions";
import { markUserNotificationRead, markAllUserNotificationsRead, updateUserNotificationPreferences } from "@/features/notifications/actions";
import { createUserSupportTicket, addUserSupportReply } from "@/features/support/actions";
import { getUserSupportTicketsData, getUserSupportTicketDetail } from "@/features/support/queries";
import { getUserNotificationCenterData } from "@/features/notifications/queries";

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ cookies: async () => cookieStore }));
vi.mock("next/navigation", () => ({ redirect: (path: string) => { throw new Error("redirect " + path); } }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/server/db", () => ({ db: database }));
vi.mock("@/lib/private-file-response", () => ({ privateFileResponse: external }));
vi.mock("@/features/notifications/server", () => ({ createUserNotification: external, createOwnerNotification: external }));

const { database, databaseCalls, external } = vi.hoisted(() => {
  const databaseCalls = vi.fn(() => { throw new Error("Unexpected database access"); });
  const model = new Proxy({}, { get: () => databaseCalls });
  return { database: new Proxy({}, { get: () => model }), databaseCalls, external: vi.fn() };
});
const cookieStore = { getAll: vi.fn() };

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("AUTH_SECRET", randomUUID());
  cookieStore.getAll.mockReturnValue([]);
});

describe.each(["anonymous", "user", "owner", "admin"] as const)("customer authorization as %s", (role) => {
  beforeEach(() => {
    if (role !== "anonymous") {
      const token = createSessionToken({ role, subjectId: "synthetic" });
      cookieStore.getAll.mockImplementation((name) =>
        name === `cribly_${role}_session` || name === "pg_finder_session" ? [{ value: token }] : []);
    }
  });

  it.each([
    ["account", () => AccountPage({ searchParams: Promise.resolve({}) })],
    ["saved", () => SavedPage()],
    ["requests", () => RequestsPage()],
    ["notifications", () => NotificationsPage()],
    ["support", () => SupportPage()],
    ["support ticket", () => SupportTicketPage()],
  ])("denies protected page %s", async (_name, call) => {
    await expect(Promise.resolve().then(call)).rejects.toThrow(_name.startsWith("support") ? "redirect /contact" : "redirect /");
    expect(databaseCalls).not.toHaveBeenCalled();
    expect(external).not.toHaveBeenCalled();
  });

  it("denies attachment retrieval before any database or storage access", async () => {
    const result = await attachment(new NextRequest("http://localhost/account/support/attachments/test/open"), {
      params: Promise.resolve({ id: "synthetic" }),
    });
    expect(result.status).toBe(307);
    expect(new URL(result.headers.get("location")!).pathname).toBe("/");
    expect(databaseCalls).not.toHaveBeenCalled();
    expect(external).not.toHaveBeenCalled();
  });

  it("denies customer profile and support mutations", async () => {
    for (const action of [updateUserProfileAction, createUserSupportTicket]) {
      await expect(action(new FormData())).rejects.toThrow("redirect /");
    }
    await expect(addUserSupportReply(new FormData())).resolves.toBeUndefined();
    expect(databaseCalls).not.toHaveBeenCalled();
    expect(external).not.toHaveBeenCalled();
  });

  it("denies saved property, callbacks and notification mutations", async () => {
    const form = new FormData();
    form.set("propertyId", "synthetic");
    form.set("notificationId", "synthetic");
    expect((await toggleSavedProperty({ ok: false, saved: false, message: "" }, form)).ok).toBe(false);
    expect((await createLoggedInCallbackRequest({ ok: false, message: "" }, form)).ok).toBe(false);
    await markUserNotificationRead(form);
    await markAllUserNotificationsRead();
    await updateUserNotificationPreferences(form);
    expect(databaseCalls).not.toHaveBeenCalled();
    expect(external).not.toHaveBeenCalled();
  });

  it("denies customer support and notification queries", async () => {
    expect(await getUserSupportTicketsData()).toBeNull();
    expect(await getUserSupportTicketDetail("synthetic")).toBeNull();
    expect(await getUserNotificationCenterData()).toBeNull();
    expect(databaseCalls).not.toHaveBeenCalled();
    expect(external).not.toHaveBeenCalled();
  });
});
