import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // The parent repo has its own lockfile and Tailwind PostCSS config.
  // Keep this app's root here so Next does not load that config.
  turbopack: {
    root: path.join(__dirname),
  },
};

export default nextConfig;
