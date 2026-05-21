/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "*.supabase.co" },
    ],
  },
  // Keep heavy deps out of flaky dev vendor-chunks (see .next/server/vendor-chunks)
  experimental: {
    serverComponentsExternalPackages: [
      "@supabase/supabase-js",
      "@supabase/ssr",
      "tailwind-merge",
      "clsx",
    ],
  },
  webpack: (config, { dev, isServer }) => {
    if (dev && isServer) {
      config.optimization = {
        ...config.optimization,
        splitChunks: {
          chunks: "async",
          cacheGroups: {
            default: false,
            defaultVendors: false,
          },
        },
      };
    }
    return config;
  },
  async redirects() {
    return [
      { source: "/r/:burrow", destination: "/c/:burrow", permanent: true },
      { source: "/r/:burrow/:path*", destination: "/c/:burrow/:path*", permanent: true },
    ];
  },
  async headers() {
    const csp = [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https:",
      "font-src 'self' data:",
      "connect-src 'self' https://*.supabase.co wss://*.supabase.co",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join("; ");
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          { key: "Content-Security-Policy", value: csp },
        ],
      },
    ];
  },
};

export default nextConfig;
