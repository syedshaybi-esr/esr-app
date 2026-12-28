import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // Almost every page depends on the signed-in user (Supabase cookies) and streams behind
    // loading.tsx boundaries, so only validate segments that explicitly opt in with `instant`.
    instantInsights: { validationLevel: "manual-warning" },
  },
};

export default nextConfig;
