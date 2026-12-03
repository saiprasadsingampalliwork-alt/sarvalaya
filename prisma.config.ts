import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: {
    // Read directly rather than with env(), which throws when the variable is missing.
    // `prisma generate` (run on every install, including Vercel's) needs no database, so it
    // must work without one; migrate and seed still fail clearly if the URL isn't set.
    url: process.env.DATABASE_URL,
  },
  migrations: {
    seed: "tsx prisma/seed.ts",
  },
});
