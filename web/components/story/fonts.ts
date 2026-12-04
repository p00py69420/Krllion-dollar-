import { Alegreya, Caveat, Cormorant_Garamond, EB_Garamond, Fraunces, Lora, Manrope, Playfair_Display, Prata, Marck_Script } from 'next/font/google';
import type { CSSProperties } from 'react';
import type { FontKey } from '@/stories/types';

// Fonts a story can pick. All but Fraunces and Marck Script include cyrillic-ext (Ө ө Ү ү) — use those two for English stories only.
const alegreya = Alegreya({ subsets: ['latin', 'cyrillic', 'cyrillic-ext'], weight: ['400', '500', '700', '800'], style: ['normal', 'italic'], variable: '--sf-alegreya', display: 'swap', preload: false });
const caveat = Caveat({ subsets: ['latin', 'cyrillic', 'cyrillic-ext'], weight: ['500', '700'], variable: '--sf-caveat', display: 'swap', preload: false });
const cormorant = Cormorant_Garamond({ subsets: ['latin', 'cyrillic', 'cyrillic-ext'], weight: ['400', '500', '600'], style: ['normal', 'italic'], variable: '--sf-cormorant', display: 'swap', preload: false });
const ebgaramond = EB_Garamond({ subsets: ['latin', 'cyrillic', 'cyrillic-ext'], style: ['normal', 'italic'], variable: '--sf-ebgaramond', display: 'swap', preload: false });
const fraunces = Fraunces({ subsets: ['latin'], style: ['normal', 'italic'], axes: ['SOFT', 'WONK', 'opsz'], variable: '--sf-fraunces', display: 'swap', preload: false });
const lora = Lora({ subsets: ['latin', 'cyrillic', 'cyrillic-ext'], style: ['normal', 'italic'], variable: '--sf-lora', display: 'swap', preload: false });
const manrope = Manrope({ subsets: ['latin', 'cyrillic', 'cyrillic-ext'], variable: '--sf-manrope', display: 'swap', preload: false });
const playfair = Playfair_Display({ subsets: ['latin', 'cyrillic'], style: ['normal', 'italic'], variable: '--sf-playfair', display: 'swap', preload: false });
const prata = Prata({ subsets: ['latin', 'cyrillic', 'cyrillic-ext'], weight: '400', variable: '--sf-prata', display: 'swap', preload: false });
const marck = Marck_Script({ subsets: ['latin', 'cyrillic'], weight: '400', variable: '--sf-marck', display: 'swap', preload: false });

const FONTS: Record<FontKey, { variable: string }> = { alegreya, caveat, cormorant, ebgaramond, fraunces, lora, manrope, playfair, prata, marck };

/** Class names that define the chosen fonts' CSS variables, and the style that maps them to roles. */
export function storyFonts(f: { display: FontKey; body: FontKey; hand: FontKey }) {
  const keys = [...new Set([f.display, f.body, f.hand])];
  return {
    className: keys.map(k => FONTS[k].variable).join(' '),
    style: { '--f-display': `var(--sf-${f.display})`, '--f-body': `var(--sf-${f.body})`, '--f-hand': `var(--sf-${f.hand})` } as CSSProperties
  };
}
