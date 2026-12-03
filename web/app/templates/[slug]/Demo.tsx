'use client';
import { useState } from 'react';
import type { DraftContent, Lang, Template } from '@/lib/types';
import { FLOWERS, LIGHTS, TABLES } from '@/lib/types';
import { t } from '@/lib/i18n';
import { DEMO_LOOK, sampleView } from '@/lib/samples';
import { Letter } from '@/components/letter/Letter';

/** Live demo: the real letter with sample words; visitors can try flowers, table and light. */
export function Demo({ tpl, lang }: { tpl: Template; lang: Lang }) {
  const d = t(lang);
  const [look, setLook] = useState(DEMO_LOOK[tpl.slug]);
  const [key, setKey] = useState(0);
  const set = (p: Partial<Pick<DraftContent, 'flower' | 'table' | 'light'>>) => { setLook({ ...look, ...p }); setKey(key + 1); };
  return (
    <section aria-label={d.tryDemo}>
      <div className="relative h-[min(780px,85dvh)] overflow-y-auto overflow-x-hidden rounded-card border border-hairline">
        <Letter key={key} view={sampleView(tpl, lang, look)} mode="demo" compact />
      </div>
      <p className="mt-2 text-caption text-muted">{d.demoNote}</p>
      <div className="mt-6 grid gap-6 sm:grid-cols-3">
        <Choice label={d.flower} options={FLOWERS} value={look.flower} names={d.flowers} onChange={v => set({ flower: v as DraftContent['flower'] })} />
        <Choice label={d.table} options={TABLES} value={look.table} names={d.tables} onChange={v => set({ table: v as DraftContent['table'] })} />
        <Choice label={d.light} options={LIGHTS} value={look.light} names={d.lights} onChange={v => set({ light: v as DraftContent['light'] })} />
      </div>
    </section>
  );
}

export function Choice({ label, options, value, names, onChange }: { label: string; options: readonly string[]; value: string; names: Record<string, string>; onChange: (v: string) => void }) {
  return (
    <fieldset>
      <legend className="label">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(o => <button key={o} type="button" className="pill" aria-pressed={value === o} onClick={() => onChange(o)}>{names[o]}</button>)}
      </div>
    </fieldset>
  );
}
