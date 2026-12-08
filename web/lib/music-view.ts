import type { Music, MusicView } from './types';
import { songEmbed } from './song';
import { trackById, trackCredit, trackSrc } from './music';

/** A Spotify link wins; otherwise the chosen built-in track; otherwise silence. */
export function musicView(m: Music): MusicView {
  const embed = m.spotify ? songEmbed(m.spotify) : null;
  if (embed) return { kind: 'embed', service: embed.kind, src: embed.src };
  const t = m.track ? trackById(m.track) : null;
  return t ? { kind: 'track', src: trackSrc(t), credit: trackCredit(t) } : null;
}
