import "server-only";
import { createHash, randomBytes, scrypt as nodeScrypt, timingSafeEqual } from "node:crypto";
const OPTIONS = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const PREFIX = "scrypt-v1";
const LEGACY_SALT = "pg-finder-dev-salt";
const LEGACY_MINIMUM_LENGTH = 16;

function scrypt(password: string, salt: Buffer) {
  return new Promise<Buffer>((resolve, reject) => {
    nodeScrypt(password, salt, 32, OPTIONS, (error, key) => error ? reject(error) : resolve(key));
  });
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const digest = await scrypt(password, salt);
  return [PREFIX, salt.toString("base64url"), digest.toString("base64url")].join("$");
}

export function needsPasswordUpgrade(hash: string | null | undefined) {
  return !!hash && /^[0-9a-f]{64}$/.test(hash);
}

export async function verifyPassword(password: string, hash: string | null | undefined) {
  if (!hash || Buffer.byteLength(password, "utf8") > 320) return false;
  if (needsPasswordUpgrade(hash)) {
    // Short legacy credentials, including the shipped development credentials,
    // require an independently verified reset instead of automatic migration.
    if (password.length < LEGACY_MINIMUM_LENGTH) return false;
    const actual = createHash("sha256").update(`${LEGACY_SALT}:${password}`).digest();
    return timingSafeEqual(actual, Buffer.from(hash, "hex"));
  }
  const parts = hash.split("$");
  if (parts.length !== 3 || parts[0] !== PREFIX ||
      !/^[A-Za-z0-9_-]{22}$/.test(parts[1]) || !/^[A-Za-z0-9_-]{43}$/.test(parts[2])) return false;
  const salt = Buffer.from(parts[1], "base64url");
  const expected = Buffer.from(parts[2], "base64url");
  if (salt.length !== 16 || expected.length !== 32) return false;
  const actual = await scrypt(password, salt);
  return timingSafeEqual(actual, expected);
}
