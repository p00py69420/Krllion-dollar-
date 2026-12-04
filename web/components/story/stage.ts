import type { Pose } from '@/stories/types';

/** Shared, mutable state between the scroll timeline (DOM) and the 3D scene. No React re-renders. */
export const stage = {
  pose: 'hidden' as Pose | 'hero',
  /** whole-page scroll progress 0..1 */
  progress: 0,
  /** scroll speed, for a little extra spin */
  velocity: 0,
  /** incremented to fire a particle burst */
  burst: 0,
  opened: false,
  reduced: false
};

if (typeof window !== 'undefined' && process.env.NODE_ENV !== 'production') (window as unknown as { __stage: typeof stage }).__stage = stage;
