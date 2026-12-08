export type Lang = 'mn' | 'en';
export type Flower = 'rose' | 'lily' | 'peony' | 'tulip' | 'lavender';
export type Table = 'oak' | 'walnut';
export type Light = 'day' | 'candle';
export type Paper = 'ivory' | 'blush' | 'sky' | 'sage';

export const FLOWERS: Flower[] = ['rose', 'lily', 'peony', 'tulip', 'lavender'];
export const TABLES: Table[] = ['oak', 'walnut'];
export const LIGHTS: Light[] = ['day', 'candle'];
export const PAPERS: Paper[] = ['ivory', 'blush', 'sky', 'sage'];
export const PAPER_HEX: Record<Paper, string> = { ivory: '#FBF7EE', blush: '#F8E9E6', sky: '#EAF1F7', sage: '#EEF2E6' };
export const OCCASIONS = ['birthday', 'anniversary', 'apology', 'long_distance', 'just_because'] as const;

export type Features = {
  photos: boolean; petals: boolean; place: boolean; song: boolean; password: boolean; countdown: boolean;
  voice: boolean; open_when: number; day_night: boolean; reply: boolean; butterflies: boolean;
};

export type Template = {
  id: string; slug: 'note' | 'letter' | 'garden' | 'heirloom';
  name_mn: string; name_en: string; tagline_mn: string; tagline_en: string;
  price_mnt: number; max_chars: number; max_moments: number; features: Features;
  occasions: string[]; sort: number; active: boolean;
};

export type Photo = { path: string; x: number; y: number; zoom: number };
export type Moment = {
  id: string; title: string; text: string; date: string;
  photo: Photo | null; place: { name: string; lat: number | null; lng: number | null } | null; song: string;
};
export type OpenWhen = { id: string; title: string; body: string };

/** The keepsake the sender designs in step 1 (delivery is chosen at checkout). */
export type KeepsakeDesign = { productId: string; colorId: string; names: string };
/** Background music: a built-in track id, or a Spotify link (which wins when both are set). */
export type Music = { track: string; spotify: string };
/** Optional extras the sender switches on. */
export type Extras = { dayNight: boolean; reply: boolean };

/** Everything a sender writes. Stored as drafts.content (jsonb). */
export type DraftContent = {
  lang: Lang; recipient: string; signature: string; body: string;
  flower: Flower; table: Table; light: Light; paper: Paper;
  moments: Moment[]; openWhen: OpenWhen[];
  kind: 'keepsake' | 'digital'; keepsake: KeepsakeDesign | null; music: Music; extras: Extras;
};

/** What the letter view renders: content with media resolved to short-lived URLs. */
export type MomentView = Omit<Moment, 'photo'> & { photoUrl: string | null; photo_x: number; photo_y: number; photo_zoom: number };
/** Music as the letter plays it: a local file (starts on the seal tap) or a Spotify embed. */
export type MusicView = { kind: 'track'; src: string; credit: string } | { kind: 'embed'; service: 'spotify' | 'youtube'; src: string } | null;
export type LetterView = {
  lang: Lang; features: Features; music: MusicView;
  recipient: string; signature: string; body: string;
  flower: Flower; table: Table; light: Light; paper: Paper;
  moments: MomentView[]; openWhen: { title: string; body: string }[];
  voiceUrl: string | null; replied: boolean;
};
