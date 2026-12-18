import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

/** Ivory page frame for everything outside the 3D mansion. */
export function PageShell({ eyebrow, title, tamil, children, wide = false, actions }: { eyebrow?: string; title: string; tamil?: string; children: ReactNode; wide?: boolean; actions?: ReactNode }) {
  return (
    <div className="paper min-h-full">
      <header className="relative overflow-hidden bg-teak text-ivory">
        <div className="pointer-events-none absolute inset-0 opacity-[0.06]" style={{ backgroundImage: 'radial-gradient(circle, #e3c77d 1.2px, transparent 1.6px)', backgroundSize: '22px 22px' }} />
        <div className={`relative mx-auto px-5 pb-10 pt-20 sm:px-8 sm:pt-24 ${wide ? 'max-w-7xl' : 'max-w-5xl'}`}>
          <Link to="/" className="font-display text-[18px] font-semibold tracking-[0.3em] text-gold-2 hover:text-gold">KARAIKUDI</Link>
          {eyebrow && <p className="eyebrow mt-8 text-gold/80">{eyebrow}</p>}
          <div className="mt-1 flex flex-wrap items-end justify-between gap-4">
            <h1 className="font-display text-[40px] font-semibold leading-tight sm:text-[52px]">
              {title}
              {tamil && <span className="ml-3 font-tamil text-[18px] font-normal text-gold-2">{tamil}</span>}
            </h1>
            {actions}
          </div>
        </div>
        <div className="h-[3px] bg-gradient-to-r from-gold-3 via-gold-2 to-gold-3" />
      </header>
      <main className={`mx-auto px-5 py-10 sm:px-8 ${wide ? 'max-w-7xl' : 'max-w-5xl'}`}>{children}</main>
      <footer className="border-t border-sand py-8 text-center text-[13px] text-muted">
        <p className="font-display text-[16px] italic">Walk into Tamil heritage. Explore art. Take home a memory.</p>
      </footer>
    </div>
  );
}

export function Loading({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-muted" role="status">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-gold border-t-transparent" />
      {label}
    </div>
  );
}

export function Notice({ tone = 'info', children }: { tone?: 'info' | 'error' | 'success'; children: ReactNode }) {
  const cls = tone === 'error' ? 'border-maroon/30 bg-maroon/5 text-maroon' : tone === 'success' ? 'border-[#3f5a36]/30 bg-[#3f5a36]/10 text-[#2f4a26]' : 'border-sand bg-white/50 text-ink/85';
  return <div className={`rounded-[3px] border px-4 py-3 text-[14px] ${cls}`} role={tone === 'error' ? 'alert' : 'status'}>{children}</div>;
}
