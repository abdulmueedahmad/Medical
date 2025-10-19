import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  /* config options here */
  turbopack: {
    root: __dirname,
  },
};

export default nextConfig;
