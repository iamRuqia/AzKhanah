import type { NextConfig } from "next";

// Allow optimized images from the configured S3/R2 public bucket URL (if any).
const remotePatterns: NonNullable<NonNullable<NextConfig["images"]>["remotePatterns"]> = [];
try {
  if (process.env.S3_PUBLIC_URL) {
    const u = new URL(process.env.S3_PUBLIC_URL);
    remotePatterns.push({ protocol: u.protocol.replace(":", "") as "http" | "https", hostname: u.hostname });
  }
} catch {
  /* invalid URL — ignore */
}

const nextConfig: NextConfig = {
  poweredByHeader: false,
  serverExternalPackages: ["@electric-sql/pglite"],
  images: {
    formats: ["image/webp"],
    remotePatterns,
    minimumCacheTTL: 60 * 60 * 24 * 30,
    deviceSizes: [360, 480, 640, 828, 1080, 1280],
    imageSizes: [64, 128, 256, 384],
  },
  async headers() {
    return [
      // The service worker must never be served stale, or fixes would not reach users.
      { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache, no-store, must-revalidate" }] },
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
