import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    optimizePackageImports: ['lucide-react', 'date-fns', '@radix-ui/react-dialog', '@radix-ui/react-dropdown-menu'],
  },

  // Allow the Next.js dev server to accept requests from ngrok tunnel URLs.
  // Without this, Next.js 15/16 blocks requests whose Host header is not localhost,
  // causing a blank page when accessing via ngrok.
  allowedDevOrigins: [
    '*.ngrok-free.app',
    '*.ngrok-free.dev',
    '*.ngrok.io',
    '*.ngrok.app',
  ],

  // Allow Next.js <Image> to load from ngrok tunnel URLs
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: '*.ngrok-free.app' },
      { protocol: 'https', hostname: '*.ngrok-free.dev' },
      { protocol: 'https', hostname: '*.ngrok.io' },
      { protocol: 'https', hostname: '*.ngrok.app' },
    ],
  },

  /**
   * Backend proxy — /backend/* → http://localhost:5000/*
   * So the app only needs one ngrok URL for both frontend and backend.
   */
  async rewrites() {
    return [
      {
        source: '/backend/:path*',
        destination: 'http://localhost:5000/:path*',
      },
    ];
  },
};

export default nextConfig;
