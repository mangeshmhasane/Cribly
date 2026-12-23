import { createHash, randomUUID } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { hashPassword, needsPasswordUpgrade, verifyPassword } from "@/server/auth/password";

vi.mock("server-only", () => ({}));

describe("password verification", () => {
  it("uses independent salts and verifies only the correct password", async () => {
    const password = randomUUID();
    const [first, second] = await Promise.all([hashPassword(password), hashPassword(password)]);
    expect(first === second).toBe(false);
    expect(await verifyPassword(password, first)).toBe(true);
    expect(await verifyPassword(randomUUID(), first)).toBe(false);
    expect(needsPasswordUpgrade(first)).toBe(false);
  });

  it("allows a strong legacy password for migration and rejects weak legacy and placeholder records", async () => {
    const legacy = (password: string) => createHash("sha256").update("pg-finder-dev-salt:" + password).digest("hex");
    const strong = randomUUID();
    const weak = "short-example";
    expect(needsPasswordUpgrade(legacy(strong))).toBe(true);
    expect(await verifyPassword(strong, legacy(strong))).toBe(true);
    expect(await verifyPassword(weak, legacy(weak))).toBe(false);
    expect(await verifyPassword(strong, "dev-only-placeholder-password-hash")).toBe(false);
    expect(await verifyPassword(strong, "scrypt-v1$bad$bad")).toBe(false);
  });
});
