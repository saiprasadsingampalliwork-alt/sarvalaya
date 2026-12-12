import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

/**
 * Staff passwords are stored as "scrypt$N$r$p$salt$hash" (salt and hash in base64), using Node's
 * built-in scrypt, so no extra package is needed and the cost can be raised later.
 */
const N = 2 ** 15;
const r = 8;
const p = 1;
const keyLength = 64;
// scrypt needs about 128 * N * r bytes; allow some headroom above that.
const maxmem = 128 * N * r * 2;

function derive(password: string, salt: Buffer, cost = { N, r, p }) {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(password.normalize("NFKC"), salt, keyLength, { ...cost, maxmem }, (error, key) => (error ? reject(error) : resolve(key)));
  });
}

export { MIN_PASSWORD_LENGTH } from "./password-rules";

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const key = await derive(password, salt);
  return ["scrypt", N, r, p, salt.toString("base64"), key.toString("base64")].join("$");
}

export async function verifyPassword(password: string, stored: string) {
  const [scheme, n, rr, pp, salt, hash] = stored.split("$");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  const expected = Buffer.from(hash, "base64");
  const key = await derive(password, Buffer.from(salt, "base64"), { N: Number(n), r: Number(rr), p: Number(pp) });
  return key.length === expected.length && timingSafeEqual(key, expected);
}

/** A hash of a random password, checked when the email is unknown so a wrong email takes as long as a wrong password. */
let dummyHash: Promise<string> | null = null;
export function dummyPasswordHash() {
  dummyHash ??= hashPassword(randomBytes(16).toString("hex"));
  return dummyHash;
}
