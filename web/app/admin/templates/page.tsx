import { redirect } from 'next/navigation';

/** Templates and their prices are gone; prices live in settings now. */
export default function OldTemplatesAdmin() {
  redirect('/admin/settings');
}
