import type { Flower, Light, Paper, Template } from '@/lib/types';
import { PAPER_HEX } from '@/lib/types';
import { FlowerBed } from '@/components/letter/Flowers';

/** The "listing photo": a sealed envelope resting in the template's flower scene. */
export function CardArt({ slug, flower, light, paper, name }: { slug: Template['slug']; flower: Flower; light: Light; paper: Paper; name: string }) {
  const sky = slug === 'heirloom' ? 'hx-sky-evening' : `hx-sky-${light}`;
  return (
    <div className={`hx hx-t-${slug} hx-${slug === 'heirloom' ? 'evening' : light} hx-card-art`} style={{ ['--paper' as string]: PAPER_HEX[paper] }} aria-hidden="true">
      <div className="hx-sky">
        <div className={`hx-sky-base ${sky}`} />
        {slug === 'heirloom' && <div className="hx-sky-night" style={{ opacity: 1 }}>{Array.from({ length: 22 }, (_, i) => <i key={i} style={{ left: (i * 47) % 100 + '%', top: (i * 23) % 50 + '%', width: 2, height: 2 }} />)}</div>}
        {light === 'morning' && slug !== 'heirloom' && <div className="hx-sun" />}
      </div>
      <div className="hx-card-env">
        <div className="hx-env-back" />
        <div className="hx-env-front" />
        <div className="hx-env-flap" />
        <span className="hx-card-seal" />
        <span className="hx-card-to">{name}</span>
      </div>
      <FlowerBed flower={flower} width={420} dense={1.1} className="hx-card-bed" />
    </div>
  );
}
