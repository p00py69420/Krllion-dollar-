'use client';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import type { Lang, Template } from '@/lib/types';
import { OCCASIONS } from '@/lib/types';
import { t, money, templateName } from '@/lib/i18n';
import { DEMO_LOOK } from '@/lib/samples';
import { CardArt } from './CardArt';

const PRICE_BANDS: Record<string, (p: number) => boolean> = { low: p => p < 25000, mid: p => p >= 25000 && p <= 50000, high: p => p > 50000 };

export function Gallery({ templates, lang }: { templates: Template[]; lang: Lang }) {
  const d = t(lang);
  const [occ, setOcc] = useState<string | null>(null);
  const [band, setBand] = useState<string | null>(null);
  const [saved, setSaved] = useState<string[]>([]);
  useEffect(() => { try { setSaved(JSON.parse(localStorage.getItem('hairt-saved') || '[]')); } catch { /* no storage */ } }, []);
  const toggleSave = (slug: string) => {
    const next = saved.includes(slug) ? saved.filter(s => s !== slug) : [...saved, slug];
    setSaved(next);
    try { localStorage.setItem('hairt-saved', JSON.stringify(next)); } catch { /* no storage */ }
  };
  const list = useMemo(() => templates.filter(tp => (!occ || tp.occasions.includes(occ)) && (!band || PRICE_BANDS[band](tp.price_mnt))), [templates, occ, band]);

  return (
    <>
      <div className="flex gap-2 overflow-x-auto pb-2 -mx-6 px-6 [scrollbar-width:none]" role="toolbar" aria-label="Filters">
        <button type="button" className="pill" aria-pressed={!occ && !band} onClick={() => { setOcc(null); setBand(null); }}>{d.all}</button>
        {OCCASIONS.map(o => (
          <button key={o} type="button" className="pill" aria-pressed={occ === o} onClick={() => setOcc(occ === o ? null : o)}>{d.occasions[o]}</button>
        ))}
        <span className="w-px shrink-0 bg-hairline mx-1" aria-hidden="true" />
        {Object.keys(PRICE_BANDS).map(b => (
          <button key={b} type="button" className="pill" aria-pressed={band === b} onClick={() => setBand(band === b ? null : b)}>{d.priceFilters[b]}</button>
        ))}
      </div>

      {list.length === 0 ? (
        <div className="py-16 text-center">
          <p className="text-body text-muted">{d.noMatch}</p>
          <button type="button" className="btn-secondary mt-4" onClick={() => { setOcc(null); setBand(null); }}>{d.clearFilters}</button>
        </div>
      ) : (
        <ul className="mt-6 grid gap-x-6 gap-y-10 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          {list.map(tp => {
            const look = DEMO_LOOK[tp.slug];
            const name = templateName(tp, lang);
            const isSaved = saved.includes(tp.slug);
            return (
              <li key={tp.id} className="relative">
                <Link href={`/templates/${tp.slug}`} className="group block rounded-card focus-visible:outline-offset-4">
                  <div className="relative aspect-square overflow-hidden rounded-card bg-surface-soft">
                    <CardArt slug={tp.slug} look={look} name={lang === 'en' ? 'Saraa' : 'Сараа'} />
                    {tp.features.reply && <span className="absolute left-3 top-3 rounded-pill bg-canvas px-[10px] py-1 text-badge font-semibold shadow-float">{d.feature.reply}</span>}
                  </div>
                  <div className="mt-3 flex items-start justify-between gap-3">
                    <h3 className="text-title font-semibold">{name}</h3>
                    <p className="text-small text-ink whitespace-nowrap"><span className="font-semibold">{money(tp.price_mnt)}</span></p>
                  </div>
                  <p className="text-small text-muted mt-1">{lang === 'en' ? tp.tagline_en : tp.tagline_mn}</p>
                  <p className="text-small text-muted">{d.momentsN(tp.max_moments)}</p>
                </Link>
                <button type="button" onClick={() => toggleSave(tp.slug)} aria-pressed={isSaved} aria-label={isSaved ? d.saved : d.save}
                  className="absolute right-2 top-2 grid h-11 w-11 place-items-center rounded-pill">
                  <svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true">
                    <path d="M16 28 C 7 21 3 16.5 3 11.5 C 3 7.5 6 5 9.5 5 C 12.3 5 14.6 6.8 16 9 C 17.4 6.8 19.7 5 22.5 5 C 26 5 29 7.5 29 11.5 C 29 16.5 25 21 16 28z"
                      fill={isSaved ? '#ff385c' : 'rgba(0,0,0,.45)'} stroke="#fff" strokeWidth="2" />
                  </svg>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
