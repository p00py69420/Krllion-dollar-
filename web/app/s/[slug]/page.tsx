import { notFound } from 'next/navigation';
import type { Metadata, Viewport } from 'next';
import { STORIES, storyBySlug } from '@/stories';
import { StoryPage } from '@/components/story/StoryPage';
import { storyFonts } from '@/components/story/fonts';

/** A couple's story site: /s/<slug>. Built at deploy time from stories/<slug>/story.ts. */
export const dynamicParams = false;
export function generateStaticParams() { return STORIES.map(s => ({ slug: s.slug })); }

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const story = storyBySlug((await params).slug);
  // Private by default: a generic title, no previews, not indexed.
  return { title: { absolute: story?.title ?? 'Хайрт' }, robots: { index: false, follow: false }, openGraph: null, twitter: null };
}

export async function generateViewport({ params }: { params: Promise<{ slug: string }> }): Promise<Viewport> {
  const story = storyBySlug((await params).slug);
  return { themeColor: story?.theme.sky[0].top ?? '#000000', width: 'device-width', initialScale: 1, viewportFit: 'cover' };
}

export default async function StoryRoute({ params }: { params: Promise<{ slug: string }> }) {
  const story = storyBySlug((await params).slug);
  if (!story) notFound();
  const f = storyFonts(story.theme.fonts);
  return <StoryPage story={story} fontClass={f.className} fontStyle={f.style} />;
}
