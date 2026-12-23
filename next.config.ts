import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,

  outputFileTracingIncludes: {
    "/*": ["./prisma/certificates/cribly-preview-ca.crt"],
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "35mb",
    },
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "placehold.co",
      },
      {
        protocol: "https",
        hostname: "images.pexels.com",
      },
      {
        protocol: "https",
        hostname: "*.supabase.co",
      },
    ],
  },
};

export default nextConfig;
