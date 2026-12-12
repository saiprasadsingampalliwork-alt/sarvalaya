import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  agentRules: false,
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // Photos uploaded from the staff panel (up to 4 MB, inside Vercel's 4.5 MB request limit).
    serverActions: { bodySizeLimit: "4.5mb" },
  },
  images: {
    // Photos stored in Vercel Blob by the staff panel.
    remotePatterns: [{ protocol: "https", hostname: "*.public.blob.vercel-storage.com" }],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
