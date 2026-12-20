import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_AI_ENABLED: String(Boolean(process.env.ANTHROPIC_API_KEY)),
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { 
            key: "Cross-Origin-Embedder-Policy", value: "credentialless"
          },
          { 
            key: "Cross-Origin-Opener-Policy", value: "same-origin"
          },
        ],
      }
    ];
  }
};

export default nextConfig;
