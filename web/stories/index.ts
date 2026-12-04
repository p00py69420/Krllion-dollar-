import type { Story } from './types';
import saraaTemuulen from './saraa-temuulen/story';
import anuBold from './anu-bold/story';
import emmaLeo from './emma-leo/story';
// story:new adds new couples above this line

/** Every story site. Add a couple with `npm run story:new <slug>`. */
export const STORIES: Story[] = [saraaTemuulen, anuBold, emmaLeo];

/** The shop's examples page shows these, in this order. */
export const EXAMPLES = ['saraa-temuulen', 'anu-bold', 'emma-leo'];

export const storyBySlug = (slug: string) => STORIES.find(s => s.slug === slug) ?? null;
