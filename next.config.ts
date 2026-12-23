import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  compress: true,
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "github.com",
      },
      {
        protocol: "https",
        hostname: "avatars.githubusercontent.com",
      },
    ],
  },
  // Keep existing bookmarks and shared chapter links on the same production home.
  async redirects() {
    return ["portfolio-rana-bbdf.vercel.app", "portfolio-xi-one-20.vercel.app"].map((host) => ({
      source: "/",
      has: [{ type: "host" as const, value: host.replaceAll(".", "[.]") }],
      destination: "https://munawwar-malook.vercel.app/",
      permanent: true,
    }));
  },
  // Keep the home URL and chapter hashes intact. The offline edition remains
  // at /gravity/index.html, with its relative PDF link.
  async rewrites() {
    return {
      beforeFiles: [
        { source: "/", destination: "/gravity/home.html" },
        { source: "/Munawwar-Malook.pdf", destination: "/gravity/Munawwar-Malook.pdf" },
      ],
      afterFiles: [],
      fallback: [],
    };
  },
  async headers() {
    return [
      {
        source: "/gravity/assets/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
      {
        source: "/(.*)",
        headers: [
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "X-Frame-Options",
            value: "SAMEORIGIN",
          },
          {
            key: "X-XSS-Protection",
            value: "1; mode=block",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
