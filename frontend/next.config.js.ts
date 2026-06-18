import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
    ],
  },
  async rewrites() {
    return [
      {
        source: "/api/backend/:path*",
        destination: `${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000"}/:path*`,
      },
      {
        source: "/api/chatbot/:path*",
        destination: `${process.env.NEXT_PUBLIC_CHATBOT_URL ?? "http://localhost:8001"}/:path*`,
      },
    ];
  },
};

export default nextConfig;
