import { createMDX } from "fumadocs-mdx/next";

/** @type {import("next").NextConfig} */
const nextConfig = {
  async headers() {
    return [
      "/dashboard/:path*",
      "/profile/:path*",
      "/api/dashboard/:path*",
      "/api/auth/:path*",
    ].map((source) => ({
      source,
      headers: [
        {
          key: "Cache-Control",
          value: "private, no-store, max-age=0, must-revalidate",
        },
      ],
    }));
  },
  reactStrictMode: true,
  agentRules: false,
  experimental: { agentUpgrade: false, mcpServer: false },
  images: {
    remotePatterns: [{ protocol: "https", hostname: "cdn.discordapp.com" }],
  },
  allowedDevOrigins: ["192.168.1.67"],
};
export default createMDX()(nextConfig);
