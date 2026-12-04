/**
 * A couple's story site. One folder per couple in `stories/<slug>/story.ts`,
 * their photos / music / video in `public/stories/<slug>/`.
 * See stories/README.md for the whole workflow.
 */
export type Lang = 'mn' | 'en';

/** A photo from `public/stories/<slug>/`. `focus` is a CSS object-position, e.g. "50% 30%". */
export type Photo = { src: string; caption?: string; alt?: string; focus?: string };

/** Where the 3D artifact sits while this section is on screen. */
export type Pose = 'center' | 'left' | 'right' | 'small' | 'hidden';

type Base = { artifact?: Pose; id?: string };

export type Section = Base & (
  /** Opening screen after the seal opens: their names, big. */
  | { type: 'hero'; kicker?: string; title?: string; subtitle?: string; date?: string }
  /** One memory: title, date, words, 1–3 photos. */
  | { type: 'chapter'; title: string; date?: string; place?: string; text: string; photos?: Photo[]; align?: 'left' | 'right' }
  /** Words that light up one by one as you scroll. */
  | { type: 'quote'; text: string; by?: string }
  /** Photos that fall onto the table like prints. Tap to open. */
  | { type: 'polaroids'; title?: string; text?: string; photos: Photo[] }
  /** Pinned cinema reel: letterbox, film grain, subtitles. Use photos, or a real `video` file. */
  | { type: 'film'; title?: string; frames: { photo: Photo; line?: string }[]; video?: string }
  /** A folded letter that opens and writes itself. */
  | { type: 'letter'; to: string; from: string; text: string; place?: string; date?: string }
  /** Live "together for N days" counter. `since` is YYYY-MM-DD. */
  | { type: 'counter'; since: string; before?: string; after?: string }
  /** A constellation: each star is a memory, joined as you scroll. */
  | { type: 'sky'; title?: string; text?: string; stars: { label: string; date?: string; text?: string }[] }
  /** Last screen. */
  | { type: 'finale'; title: string; text?: string; signature?: string; /** an answer button at the very end: Yes launches fireworks; an optional No runs away */ ask?: { yes: string; no?: string; after?: string } }
);

export type FontKey = 'cormorant' | 'lora' | 'caveat' | 'prata' | 'marck' | 'alegreya' | 'fraunces' | 'ebgaramond' | 'manrope' | 'playfair';

/**
 * The page's light as you scroll: one stop per "time of day".
 * The background and text colours blend from stop to stop over the whole page.
 */
export type SkyStop = { top: string; bottom: string; ink: string };

export type Theme = {
  sky: SkyStop[];
  accent: string;          // seal, links, progress line
  glow: string;            // light around the 3D artifact, film leaks
  paper: string;           // letter paper
  paperInk: string;        // letter text
  fonts: { display: FontKey; body: FontKey; hand: FontKey };
  particles?: 'embers' | 'petals' | 'snow' | 'fireflies' | 'lanterns' | 'none';
  grain?: number;          // 0–1 film grain strength, default .5
  leaks?: boolean;         // warm light leaks drifting across the page
};

export type Artifact =
  | { kind: 'ring'; metal?: string; gem?: string }
  | { kind: 'heart'; color?: string }
  | { kind: 'rose'; color?: string }
  | { kind: 'none' };

/** Music: their song (a file in their folder) or a generated music box in a mood. */
export type Music =
  | { src: string; title?: string }
  | { generative: 'steppe' | 'night' | 'rain'; title?: string };

export type Story = {
  slug: string;
  lang: Lang;
  /** Browser tab title. Keep it private: no surnames. */
  title: string;
  couple: [string, string];
  /** Initials on the wax seal, e.g. "С·Т". Defaults to the couple's first letters. */
  monogram?: string;
  theme: Theme;
  artifact: Artifact;
  music?: Music;
  /** The sealed first screen. */
  intro: { line: string; button?: string };
  sections: Section[];
  /** Extra CSS just for this couple (scoped by you, e.g. `.story h2 { … }`). */
  css?: string;
  /** Only for the shop's examples page. */
  showcase?: { occasion: string; blurb: string; cover: string };
};
