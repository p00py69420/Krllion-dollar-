import type { NextConfig } from 'next';

const privateHeaders = [
  { key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' },
  { key: 'Referrer-Policy', value: 'no-referrer' },
  { key: 'Cache-Control', value: 'private, no-store' }
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      { source: '/l/:path*', headers: privateHeaders },
      { source: '/api/l/:path*', headers: privateHeaders },
      { source: '/letters/:path*', headers: privateHeaders },
      { source: '/create/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex' }] },
      { source: '/checkout/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex' }] }
    ];
  }
};

export default nextConfig;
