import type { NextConfig } from "next";

// GitHub Pages demo build: static HTML export served from /<repo-name>/
const isStaticDemo = process.env.NEXT_PUBLIC_STATIC_DEMO === "1";
const demoBasePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const nextConfig: NextConfig = isStaticDemo
  ? {
      output: "export",
      basePath: demoBasePath,
      trailingSlash: true,
      images: { unoptimized: true },
    }
  : {
      images: {
        remotePatterns: [
          {
            protocol: "https",
            hostname: "*.supabase.co",
          },
        ],
      },
      headers: async () => [
        {
          source: "/(.*)",
          headers: [
            { key: "X-Content-Type-Options", value: "nosniff" },
            { key: "X-Frame-Options", value: "SAMEORIGIN" },
            { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          ],
        },
      ],
    };

export default nextConfig;
