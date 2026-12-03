import { SetupForm } from './SetupForm';

/** Helper: turns a password into a bcrypt hash to paste into Vercel as ADMIN_PASSWORD_HASH.
    The hash is made in your browser; the password is never sent anywhere. */
export default function Setup() {
  return (
    <main className="mx-auto max-w-[520px] px-4 py-10">
      <h1 className="text-display-lg font-semibold">Admin password</h1>
      <SetupForm />
    </main>
  );
}
