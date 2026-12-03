import manifest from './assets-manifest.json';
import type { Flower, Table } from './types';

/** Built by scripts/build-assets.mjs before `next build`: cut-out botanical plates and table textures. */
export const FLOWER_IMAGES = manifest.flowers as Record<Flower, string[]>;
export const TABLE_IMAGES = manifest.tables as Record<Table, string>;
