import type { NextConfig } from "next";

const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL;

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // Restaurant photos (Supabase storage) and the Unsplash fallbacks are resized and served as WebP.
    remotePatterns: [
      ...(supabase ? [new URL(`${supabase}/storage/v1/object/public/**`)] : []),
      { protocol: "https", hostname: "images.unsplash.com", pathname: "/**" },
    ],
    // A few sizes and one quality keep the number of image transformations (Vercel plan quota) low; photos rarely
    // change, so optimised copies are cached for 31 days.
    deviceSizes: [640, 828, 1200],
    imageSizes: [96, 256, 384],
    qualities: [70],
    formats: ["image/webp"],
    minimumCacheTTL: 2678400,
  },
  experimental: {
    // Almost every page depends on the signed-in user (Supabase cookies) and streams behind
    // loading.tsx boundaries, so only validate segments that explicitly opt in with `instant`.
    instantInsights: { validationLevel: "manual-warning" },
  },
};

export default nextConfig;
