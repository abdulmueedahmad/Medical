import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  /* config options here */
  experimental: {
    turbo: {
      root: __dirname,
    },
  },
};

export default nextConfig;
