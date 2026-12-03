import 'server-only';
import { createClient } from './supabase/server';
import type { Template } from './types';

export async function listTemplates(): Promise<Template[]> {
  const supabase = await createClient();
  const { data } = await supabase.from('templates').select('*').eq('active', true).order('sort');
  return (data ?? []) as Template[];
}

export async function getTemplate(slug: string): Promise<Template | null> {
  const supabase = await createClient();
  const { data } = await supabase.from('templates').select('*').eq('slug', slug).maybeSingle();
  return (data as Template) ?? null;
}

/** The cheapest active template that has a feature, for "Available in …" labels. */
export function firstWith(templates: Template[], has: (tp: Template) => boolean) {
  return [...templates].sort((a, b) => a.sort - b.sort).find(has) ?? null;
}
