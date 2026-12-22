import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  serverExternalPackages: ['node:sqlite'],
  outputFileTracingIncludes: {
    '/**': ['./data/**/*'],
  },
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
