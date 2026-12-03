import { adminConfigured } from '@/lib/admin-auth';
import { SetupForm } from './SetupForm';

export const dynamic = 'force-dynamic';

/** One-time helper: turns a password into a bcrypt hash to paste into Vercel as ADMIN_PASSWORD_HASH.
    The hash is made in your browser; the password is never sent. Disabled once admin is configured. */
export default function Setup() {
  return (
    <main className="mx-auto max-w-[520px] px-4 py-10">
      <h1 className="text-display-lg font-semibold">Admin password</h1>
      {adminConfigured() ? <p className="mt-2 text-body">Admin is already set up. To change the password, make a new hash here after removing ADMIN_PASSWORD_HASH, or generate it elsewhere.</p> : <SetupForm />}
    </main>
  );
}
