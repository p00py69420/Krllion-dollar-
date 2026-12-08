import type { NextConfig } from 'next';

const privateHeaders = [
  { key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' },
  { key: 'Referrer-Policy', value: 'no-referrer' },
  { key: 'Cache-Control', value: 'private, no-store' }
];
const noindex = [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }, { key: 'Referrer-Policy', value: 'no-referrer' }];

/* Content-Security-Policy. Every outside host the site loads is listed here, and nothing else can run:
   - Supabase: signed photo/voice URLs, direct uploads, 3D model files
   - OpenStreetMap tiles (maps in letters), Spotify and YouTube (no-cookie) embeds (songs in letters)
   'unsafe-inline' is needed for Next.js's inline bootstrap scripts and for styles; no eval in production. */
const supabase = (process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://iglyzdjqooujuptovcif.supabase.co').replace(/\/$/, '');
const dev = process.env.NODE_ENV !== 'production';
const preview = process.env.VERCEL_ENV === 'preview'; // Vercel's preview toolbar
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ''}${preview ? ' https://vercel.live' : ''}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${supabase} https://tile.openstreetmap.org${preview ? ' https://vercel.live https://vercel.com' : ''}`,
  "font-src 'self' data:",
  `media-src 'self' blob: ${supabase}`,
  `connect-src 'self' data: blob: ${supabase}${preview ? ' https://vercel.live wss://ws-us3.pusher.com' : ''}${dev ? ' ws:' : ''}`,
  `frame-src https://open.spotify.com https://www.youtube-nocookie.com${preview ? ' https://vercel.live' : ''}`,
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
  ...(dev ? [] : ['upgrade-insecure-requests'])
].join('; ');
const securityHeaders = [
  { key: 'Content-Security-Policy', value: csp },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), serial=(), bluetooth=(), browsing-topics=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' }
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Түүх сайт is a section of the home page now; old links to /stories land there. Couple sites stay at /s/<slug>.
  async redirects() {
    return [{ source: '/stories', destination: '/#stories', permanent: true }];
  },
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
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
