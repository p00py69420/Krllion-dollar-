/**
 * Built-in background music: instrumental tracks by Kevin MacLeod (incompetech.com), CC BY 4.0.
 * The MP3s are downloaded at build time by scripts/fetch-music.mjs into public/music (not stored in git)
 * and are only ever played inside the letter, never offered as a download.
 * Credit is shown on /credits and under the letter.
 */
import tracks from './music.json';

export type Track = { id: string; title: string; mood_mn: string; mood_en: string; winter?: boolean };

export const TRACKS: Track[] = tracks;

export const trackById = (id: string) => TRACKS.find(t => t.id === id) ?? null;
export const trackSrc = (t: Track) => `/music/${t.id}.mp3`;
/** The credit line CC BY 4.0 asks for, in the format incompetech gives. */
export const trackCredit = (t: Track) => `"${t.title}" Kevin MacLeod (incompetech.com), Licensed under Creative Commons: By Attribution 4.0`;
export const sourceUrl = (t: Track) => `https://incompetech.com/music/royalty-free/mp3-royaltyfree/${encodeURIComponent(t.title)}.mp3`;
