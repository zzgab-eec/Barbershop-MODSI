import path from 'node:path';
import nextEnv from '@next/env';

nextEnv.loadEnvConfig(path.resolve(process.cwd(), '..'), process.env.NODE_ENV !== 'production', console, true);

const API_URL = process.env.API_URL || 'http://localhost:4000';

const DESENVOLVIMENTO = process.env.NODE_ENV !== 'production';

const POLITICA_CONTEUDO = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' https://accounts.google.com${DESENVOLVIMENTO ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://accounts.google.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: https:",
  `connect-src 'self' https://accounts.google.com${DESENVOLVIMENTO ? ' ws: wss:' : ''}`,
  'frame-src https://accounts.google.com https://www.google.com',
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join('; ');

const nextConfig = {
  output: process.env.NETLIFY ? undefined : 'standalone',
  devIndicators: false,
  poweredByHeader: false,
  images: { unoptimized: true },
  env: {
    NEXT_PUBLIC_GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID || '',
    CONFIAR_PROXY: process.env.CONFIAR_PROXY || '',
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: POLITICA_CONTEUDO },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'no-referrer-when-downgrade' },
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
      { source: '/repor-password', headers: [{ key: 'Referrer-Policy', value: 'no-referrer' }, { key: 'Cache-Control', value: 'no-store' }] },
    ];
  },
  async rewrites() {
    if (process.env.NETLIFY) return [];
    return [{ source: '/api/:path*', destination: `${API_URL}/api/:path*` }];
  },
};

export default nextConfig;
