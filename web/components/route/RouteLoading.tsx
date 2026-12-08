/** Shown while a page's server data loads. Plain and quiet: the page itself does the talking. */
export default function RouteLoading({ dark = false }: { dark?: boolean }) {
  return (
    <div role="status" aria-live="polite" className={`grid min-h-[60vh] place-items-center px-6 ${dark ? 'bg-[#16121c] text-[#d9cfc4]' : 'text-muted'}`}>
      <div className="flex flex-col items-center gap-3">
        <span className="size-8 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none" aria-hidden="true" />
        <span className="text-small">Ачаалж байна… <span lang="en">/ Loading…</span></span>
      </div>
    </div>
  );
}
