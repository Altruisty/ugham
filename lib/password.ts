import crypto from "crypto";

/**
 * Shared password hashing & timing-safe comparison utilities.
 * Format: scrypt$<16-byte-hex-salt>$<32-byte-hex-derived>
 * Also accepts legacy <salt>:<hex> hashes created earlier by lib/authStore.ts.
 */

export function safeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function isScryptHash(stored: string): boolean {
  if (!stored) return false;
  if (stored.startsWith("scrypt$")) {
    const parts = stored.split("$");
    return parts.length === 3 && parts[1].length >= 16 && parts[2].length === 64;
  }
  const colonParts = stored.split(":");
  return colonParts.length === 2 && colonParts[0].length === 32 && colonParts[1].length === 64;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 32).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(
  password: string,
  stored: string
): { valid: boolean; needsRehash: boolean } {
  if (!stored || !password) return { valid: false, needsRehash: false };

  if (stored.startsWith("scrypt$")) {
    const parts = stored.split("$");
    if (parts.length !== 3) return { valid: false, needsRehash: false };
    const [, salt, keyHex] = parts;
    const derived = crypto.scryptSync(password, salt, 32);
    const keyBuf = Buffer.from(keyHex, "hex");
    if (derived.length !== keyBuf.length) return { valid: false, needsRehash: false };
    return { valid: crypto.timingSafeEqual(derived, keyBuf), needsRehash: false };
  }

  // Legacy <salt>:<hex> scrypt format
  const colonParts = stored.split(":");
  if (colonParts.length === 2 && colonParts[0].length === 32 && colonParts[1].length === 64) {
    const [salt, keyHex] = colonParts;
    const derived = crypto.scryptSync(password, salt, 32);
    const keyBuf = Buffer.from(keyHex, "hex");
    if (derived.length !== keyBuf.length) return { valid: false, needsRehash: false };
    const ok = crypto.timingSafeEqual(derived, keyBuf);
    return { valid: ok, needsRehash: ok };
  }

  // Legacy plaintext fallback for smooth, non-destructive migration on login
  const ok = safeCompare(password, stored);
  return { valid: ok, needsRehash: ok };
}
