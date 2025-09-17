import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Avoid requiring native 'sharp' during build/runtime
    unoptimized: true,
  },
};

export default nextConfig;
