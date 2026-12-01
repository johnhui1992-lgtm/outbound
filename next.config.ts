import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  // Try Live / desktop preview hits 127.0.0.1 while next serves localhost
  allowedDevOrigins: ["127.0.0.1", "localhost"],
};

export default nextConfig;
