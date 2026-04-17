import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@ai-sdk/anthropic", "@ai-sdk/google"],
};

export default nextConfig;
