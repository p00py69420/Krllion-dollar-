import type { DraftContent, Template } from '@/lib/types';
import { PAPER_HEX } from '@/lib/types';
import { FLOWER_IMAGES, TABLE_IMAGES } from '@/lib/assets';
import { Bouquet, Candle } from '@/components/letter/Letter';

/** The "listing photo": the same table, flowers and sealed envelope the recipient sees, as a still. */
export function CardArt({ slug, look, name }: { slug: Template['slug']; look: Pick<DraftContent, 'flower' | 'table' | 'light' | 'paper'>; name: string }) {
  return (
    <div className={`hl hl-art hl-${look.light} hl-tb-${look.table} hl-t-${slug} is-ready`} style={{ ['--paper' as string]: PAPER_HEX[look.paper], minHeight: 0 }} aria-hidden="true">
      <div className="hl-table" style={{ backgroundImage: `url(${TABLE_IMAGES[look.table]})`, backgroundSize: '520px auto' }} />
      <div className="hl-light" />
      <Bouquet images={FLOWER_IMAGES[look.flower]} extra={FLOWER_IMAGES[look.flower === 'lavender' ? 'rose' : 'lavender']} className="hl-bq hl-bq-a" seed={1} />
      <Bouquet images={FLOWER_IMAGES[look.flower]} extra={FLOWER_IMAGES[look.flower === 'lavender' ? 'rose' : 'lavender']} className="hl-bq hl-bq-b" seed={2} />
      {look.light === 'candle' && <Candle />}
      <div className="hl-art-env">
        <div className="hl-env-back" />
        <div className="hl-env-front" />
        <div className="hl-env-flap" />
        <span className="hl-art-seal" />
        <span className="hl-art-to">{name}</span>
      </div>
    </div>
  );
}
