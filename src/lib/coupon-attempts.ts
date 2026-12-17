import { createHash } from "node:crypto";
import { cookies, headers } from "next/headers";
import { CART_SESSION_COOKIE } from "@/lib/cart";
import { prisma } from "@/lib/prisma";

/**
 * Slows down guessing discount codes at checkout.
 *
 * Every try is written down for two keys: this visitor (their cart cookie) and their internet
 * address. A visitor gets 5 wrong codes in 15 minutes; an address gets 25, more because many phones
 * on the same mobile network share one address. Once either is used up, no code is checked (right
 * or wrong) until the oldest tries are 15 minutes old. Only codes that don't exist count: a real
 * code that has expired or needs a bigger order is a customer's mistake, not a guess.
 *
 * Each try is written before it is checked, so a burst of tries sent all at once still counts in
 * full. Keys are hashed, so the table never holds anyone's address.
 */
const windowMinutes = 15;
const limits = { visitor: 5, address: 25 } as const;

function hash(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

async function attemptKeys() {
  const keys: string[] = [];
  const visitor = (await cookies()).get(CART_SESSION_COOKIE)?.value;
  if (visitor) keys.push(`visitor:${hash(visitor)}`);
  const list = await headers();
  // Vercel sets x-real-ip to the visitor's address; x-forwarded-for's first entry is the same.
  const address = list.get("x-real-ip") ?? list.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (address) keys.push(`address:${hash(address)}`);
  return keys;
}

function limitFor(key: string) {
  return key.startsWith("visitor:") ? limits.visitor : limits.address;
}

export type CouponTry = { blocked: true } | { blocked: false; finish: (wasGuess: boolean) => Promise<void> };

/**
 * Call before checking a code. If `blocked`, don't check it. Otherwise check it, then call
 * `finish(true)` if the code doesn't exist (it stays counted) or `finish(false)` otherwise.
 */
export async function startCouponTry(): Promise<CouponTry> {
  const keys = await attemptKeys();
  if (keys.length === 0) return { blocked: false, finish: async () => {} };

  const rows = await prisma.couponAttempt.createManyAndReturn({ data: keys.map((key) => ({ key })), select: { id: true } });
  const ids = rows.map((row) => row.id);
  const forget = () => prisma.couponAttempt.deleteMany({ where: { id: { in: ids } } }).then(() => undefined);

  const since = new Date(Date.now() - windowMinutes * 60_000);
  const counts = await prisma.couponAttempt.groupBy({ by: ["key"], where: { key: { in: keys }, createdAt: { gte: since } }, _count: { _all: true } });
  if (counts.some((row) => row._count._all > limitFor(row.key))) {
    // Tries made while blocked don't count, so waiting the 15 minutes is always enough.
    await forget();
    return { blocked: true };
  }

  return {
    blocked: false,
    finish: async (wasGuess) => {
      if (!wasGuess) await forget();
      // A day's tries is plenty to keep; clear older ones now and then.
      if (Math.random() < 0.05) await prisma.couponAttempt.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - 24 * 60 * 60_000) } } });
    },
  };
}

/** TODO_CONFIRM: wording. */
export const tooManyCodesMessage = `Too many discount codes have been tried. Please try again in ${windowMinutes} minutes.`;
