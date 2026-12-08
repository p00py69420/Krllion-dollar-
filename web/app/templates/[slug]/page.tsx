import { permanentRedirect } from 'next/navigation';

/** There is one product now; old template links go to the shop. */
export default function OldTemplatePage() {
  permanentRedirect('/');
}
