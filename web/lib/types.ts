export type Lang = 'mn' | 'en';
export type Flower = 'rose' | 'peony' | 'tulip' | 'lavender' | 'steppe';
export type Light = 'morning' | 'evening';
export type Paper = 'ivory' | 'blush' | 'sky' | 'sage';

export const FLOWERS: Flower[] = ['rose', 'peony', 'tulip', 'lavender', 'steppe'];
export const LIGHTS: Light[] = ['morning', 'evening'];
export const PAPERS: Paper[] = ['ivory', 'blush', 'sky', 'sage'];
export const PAPER_HEX: Record<Paper, string> = { ivory: '#FBF7EE', blush: '#F8E9E6', sky: '#EAF1F7', sage: '#EEF2E6' };
export const OCCASIONS = ['birthday', 'anniversary', 'apology', 'long_distance', 'just_because'] as const;
export type Occasion = (typeof OCCASIONS)[number];

export type Features = {
  photos: boolean;
  petals: boolean;
  place: boolean;
  song: boolean;
  password: boolean;
  countdown: boolean;
  voice: boolean;
  open_when: number;
  day_night: boolean;
  reply: boolean;
};

export type Template = {
  id: string;
  slug: 'note' | 'letter' | 'garden' | 'heirloom';
  name_mn: string;
  name_en: string;
  tagline_mn: string;
  tagline_en: string;
  price_mnt: number;
  max_chars: number;
  max_moments: number;
  features: Features;
  occasions: string[];
  sort: number;
  active: boolean;
};

export type LetterRow = {
  id: string;
  sender_id: string;
  template_id: string;
  lang: Lang;
  recipient_name: string;
  signature: string;
  body: string;
  flower: Flower;
  light: Light;
  paper: Paper;
  unlock_at: string | null;
  voice_path: string | null;
  password_hash?: string | null;
  status: 'draft' | 'paid' | 'revoked';
  paid_at: string | null;
  opened_at: string | null;
  created_at: string;
  updated_at: string;
};

export type MomentRow = {
  id: string;
  letter_id: string;
  position: number;
  title: string;
  text: string;
  photo_path: string | null;
  photo_x: number;
  photo_y: number;
  photo_zoom: number;
  place_name: string | null;
  lat: number | null;
  lng: number | null;
  song_url: string | null;
};

export type OpenWhenRow = { id: string; letter_id: string; position: number; title: string; body: string };

/** Everything the letter view needs, already resolved (signed URLs, no paths). */
export type MomentView = {
  id: string;
  title: string;
  text: string;
  photoUrl: string | null;
  photo_x: number;
  photo_y: number;
  photo_zoom: number;
  place_name: string | null;
  lat: number | null;
  lng: number | null;
  song_url: string | null;
};

export type LetterView = {
  lang: Lang;
  slug: Template['slug'];
  features: Features;
  recipient_name: string;
  signature: string;
  body: string;
  flower: Flower;
  light: Light;
  paper: Paper;
  moments: MomentView[];
  openWhen: { title: string; body: string }[];
  voiceUrl: string | null;
  replied: boolean;
};
