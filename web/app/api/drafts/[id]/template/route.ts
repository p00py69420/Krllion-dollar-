import { fail } from '@/lib/http';

export const dynamic = 'force-dynamic';

/** There are no templates to switch between any more: every letter has everything. */
export async function POST() {
  return fail('gone', 410);
}
