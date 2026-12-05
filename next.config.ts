import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Same model as riskcare: data is dynamic by default and reads of cookies / params go inside <Suspense>
  // (node_modules/next/dist/docs/01-app/01-getting-started/08-caching.md).
  cacheComponents: true,
};

export default nextConfig;
