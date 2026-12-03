import 'server-only';
import { headers } from 'next/headers';

export async function clientIp() {
  const h = await headers();
  return (h.get('x-real-ip') || h.get('x-forwarded-for')?.split(',')[0] || '0.0.0.0').trim();
}
