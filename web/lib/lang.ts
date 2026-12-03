import 'server-only';
import { cookies } from 'next/headers';
import type { Lang } from './types';

/** Interface language from the "lang" cookie; Mongolian by default. */
export async function getLang(): Promise<Lang> {
  const c = (await cookies()).get('lang')?.value;
  return c === 'en' ? 'en' : 'mn';
}
