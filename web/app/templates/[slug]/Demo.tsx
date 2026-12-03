'use client';
import { useState } from 'react';
import type { Flower, Lang, Light, Paper, Template } from '@/lib/types';
import { FLOWERS, LIGHTS, PAPERS, PAPER_HEX } from '@/lib/types';
import { t } from '@/lib/i18n';
import { DEMO_LOOK, sampleView } from '@/lib/samples';
import { LetterExperience } from '@/components/letter/LetterExperience';

/** Live demo: the real letter component with sample words; visitors can try flowers, light and paper. */
export function Demo({ tpl, lang }: { tpl: Template; lang: Lang }) {
  const d = t(lang);
  const [look, setLook] = useState(DEMO_LOOK[tpl.slug]);
  const [key, setKey] = useState(0);
  const view = sampleView(tpl.slug, tpl.features, tpl.max_moments, lang, look);
  return (
    <section aria-label={d.tryDemo}>
      <div className="relative h-[min(780px,85dvh)] overflow-y-auto overflow-x-hidden rounded-card border border-hairline">
        <LetterExperience key={key} view={view} mode="demo" compact />
      </div>
      <p className="mt-2 text-caption text-muted">{d.demoNote}</p>
      <div className="mt-6 grid gap-6 sm:grid-cols-3">
        <Choice label={d.flower} options={FLOWERS} value={look.flower} names={d.flowers} onChange={v => { setLook({ ...look, flower: v as Flower }); setKey(key + 1); }} />
        <Choice label={d.light} options={LIGHTS} value={look.light} names={d.lights} onChange={v => { setLook({ ...look, light: v as Light }); setKey(key + 1); }} />
        <fieldset>
          <legend className="label">{d.paper}</legend>
          <div className="flex gap-2">
            {PAPERS.map(p => (
              <button key={p} type="button" aria-pressed={look.paper === p} aria-label={d.papers[p]} title={d.papers[p]}
                onClick={() => { setLook({ ...look, paper: p as Paper }); setKey(key + 1); }}
                className={`h-11 w-11 rounded-pill border ${look.paper === p ? 'border-2 border-accent' : 'border-hairline'}`} style={{ background: PAPER_HEX[p] }} />
            ))}
          </div>
        </fieldset>
      </div>
    </section>
  );
}

function Choice({ label, options, value, names, onChange }: { label: string; options: readonly string[]; value: string; names: Record<string, string>; onChange: (v: string) => void }) {
  return (
    <fieldset>
      <legend className="label">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(o => <button key={o} type="button" className="pill" aria-pressed={value === o} onClick={() => onChange(o)}>{names[o]}</button>)}
      </div>
    </fieldset>
  );
}
