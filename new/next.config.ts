import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // The optimizer refuses private IPs (SSRF guard); the local API on 127.0.0.1 is only used in development.
    dangerouslyAllowLocalIP: process.env.NODE_ENV === "development",
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "http",
        hostname: "127.0.0.1",
        port: "8000",
        pathname: "/storage/**",
      },
      {
        protocol: "http",
        hostname: "localhost",
        port: "8000",
        pathname: "/storage/**",
      },
      {
        protocol: "https",
        hostname: "api.bayramona.uz",
        pathname: "/storage/**",
      },
    ],
  },
};

export default nextConfig;
