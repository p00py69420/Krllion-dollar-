import type { Pose } from '@/stories/types';

/** Shared, mutable state between the scroll timeline (DOM), the WebGL sky/3D scene and the particle layer. No React re-renders. */
export const stage = {
  pose: 'hidden' as Pose | 'hero',
  /** whole-page scroll progress 0..1 */
  progress: 0,
  /** scroll speed, for a little extra spin */
  velocity: 0,
  /** sky colours right now, sRGB 0..1 (set by the scroll timeline, read by the sky shader) */
  skyTop: [0, 0, 0] as [number, number, number],
  skyBottom: [0, 0, 0] as [number, number, number],
  /** incremented to fire a heart burst at (burstX, burstY) in viewport px; -1 = screen centre */
  burst: 0,
  burstX: -1,
  burstY: -1,
  /** incremented to launch a fireworks show */
  fireworks: 0,
  opened: false,
  reduced: false
};

export const rgb01 = (hex: string): [number, number, number] => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];

if (typeof window !== 'undefined' && process.env.NODE_ENV !== 'production') (window as unknown as { __stage: typeof stage }).__stage = stage;
