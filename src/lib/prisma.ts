import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is not set");
}

/**
 * How many connections one server copy may hold. Vercel runs many copies at once and the hosted
 * database allows only a few connections in all, so each copy keeps a small pool: extra queries
 * wait their turn instead of failing with "too many connections". Set DATABASE_POOL_MAX to change it.
 */
const poolMax = Number(process.env.DATABASE_POOL_MAX) || (process.env.VERCEL ? 3 : 10);

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

// Kept on globalThis in every environment, so the app shares one client (and one pool) even when
// the build loads this file more than once.
export const prisma = (globalForPrisma.prisma ??= new PrismaClient({
  adapter: new PrismaPg({
    connectionString,
    max: poolMax,
    // Hand idle connections back quickly, so copies Vercel has paused don't hold them.
    idleTimeoutMillis: 5_000,
    // Wait up to 10 seconds for a free connection before giving up.
    connectionTimeoutMillis: 10_000,
  }),
}));
