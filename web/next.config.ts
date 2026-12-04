import type { NextConfig } from 'next';

const privateHeaders = [
  { key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' },
  { key: 'Referrer-Policy', value: 'no-referrer' },
  { key: 'Cache-Control', value: 'private, no-store' }
];
const noindex = [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }, { key: 'Referrer-Policy', value: 'no-referrer' }];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      { source: '/:path*', headers: [{ key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' }, { key: 'X-Content-Type-Options', value: 'nosniff' }, { key: 'X-Frame-Options', value: 'SAMEORIGIN' }] },
      { source: '/l/:path*', headers: privateHeaders },
      { source: '/o/:path*', headers: privateHeaders },
      { source: '/q/:path*', headers: privateHeaders },
      { source: '/api/:path*', headers: privateHeaders },
      { source: '/admin/:path*', headers: privateHeaders },
      { source: '/admin', headers: privateHeaders },
      { source: '/create/:path*', headers: noindex },
      { source: '/s/:path*', headers: noindex },
      { source: '/stories/:slug/:file*', headers: noindex },
      { source: '/find', headers: noindex }
    ];
  }
};

export default nextConfig;
