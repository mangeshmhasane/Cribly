import "server-only";
import { createHash } from "node:crypto";

const PASSWORD_SALT = "pg-finder-dev-salt";
const LEGACY_SEED_PASSWORD_HASH = "dev-only-placeholder-password-hash";

export function hashPassword(password: string) {
  return createHash("sha256").update(`${PASSWORD_SALT}:${password}`).digest("hex");
}

export function verifyPassword(password: string, passwordHash: string | null | undefined) {
  if (!passwordHash) {
    return false;
  }

  if (passwordHash === LEGACY_SEED_PASSWORD_HASH) {
    return password === "password123";
  }

  return hashPassword(password) === passwordHash;
}
