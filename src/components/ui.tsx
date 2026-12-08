import React from 'react';
import type { Stage } from '../services/progress.ts';

/** Shared pieces, ported from the deyimler-atasozleri app's components/ui.tsx. */

/** A Material Symbols icon, decorative. */
export const Icon: React.FC<{ name: string; fill?: boolean; className?: string }> = ({ name, fill = false, className = '' }) => (
  <span aria-hidden="true" className={`material-symbols-outlined ${className}`} style={fill ? { fontVariationSettings: "'FILL' 1" } : undefined}>{name}</span>
);

/** The small uppercase line above a screen title, the title, and optional actions on the right. */
export const PageHeader: React.FC<{ kicker: string; title: string; children?: React.ReactNode }> = ({ kicker, title, children }) => (
  <header className="flex items-center justify-between gap-3">
    <div>
      <p className="text-xs font-bold tracking-[0.08em] uppercase text-muted">{kicker}</p>
      <h1 className="mt-0.5 text-[28px] font-extrabold tracking-tight">{title}</h1>
    </div>
    {children}
  </header>
);

/** A back button for screens that sit above another one. */
export const BackButton: React.FC<{ onClick: () => void; label?: string }> = ({ onClick, label = 'Geri' }) => (
  <button onClick={onClick} aria-label={label} className={`size-11 rounded-full ${card} flex items-center justify-center shrink-0`}>
    <Icon name="arrow_back" />
  </button>
);

export const card = 'bg-surface border border-line';

/** A screen's scrolling body, centered and phone-width. */
export const Screen: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <main className={`flex-1 overflow-y-auto px-5 pt-6 pb-12 flex flex-col gap-4 max-w-md mx-auto w-full ${className}`}>
    {children}
  </main>
);


/** Stages as one bar: learned (dark green), working (green), weak (orange), new (gray). */
export const StageBar: React.FC<{ counts: Record<Stage, number>; className?: string }> = ({ counts, className = '' }) => {
  const total = counts.yeni + counts.calisiliyor + counts.zayif + counts.ogrenildi;
  const pct = (n: number) => (total ? `${(n / total) * 100}%` : '0%');
  return (
    <div role="img" aria-label={`${counts.ogrenildi} öğrenildi, ${counts.calisiliyor} çalışılıyor, ${counts.zayif} zayıf, ${counts.yeni} yeni`}
      className={`flex gap-0.5 h-1.5 rounded-full overflow-hidden ${className}`}>
      {counts.ogrenildi > 0 && <span className="bg-green-ink" style={{ width: pct(counts.ogrenildi) }} />}
      {counts.calisiliyor > 0 && <span className="bg-primary" style={{ width: pct(counts.calisiliyor) }} />}
      {counts.zayif > 0 && <span className="bg-wrong" style={{ width: pct(counts.zayif) }} />}
      <span className="flex-1 bg-line" />
    </div>
  );
};

const STAGE_STYLE: Record<Stage, string> = {
  yeni: 'bg-zinc-100 text-muted',
  calisiliyor: 'bg-green-soft text-green-ink',
  zayif: 'bg-wrong-soft text-wrong-ink',
  ogrenildi: 'bg-green-ink text-white',
};
const STAGE_TEXT: Record<Stage, string> = { yeni: 'YENİ', calisiliyor: 'ÇALIŞILIYOR', zayif: 'ZAYIF', ogrenildi: 'ÖĞRENİLDİ' };

export const StageTag: React.FC<{ stage: Stage }> = ({ stage }) => (
  <span className={`text-[10px] font-extrabold tracking-wider px-2 py-0.5 rounded-md shrink-0 ${STAGE_STYLE[stage]}`}>{STAGE_TEXT[stage]}</span>
);

export const Tag: React.FC<{ children: React.ReactNode; tone?: 'gray' | 'gold' }> = ({ children, tone = 'gray' }) => (
  <span className={`text-[10px] font-extrabold tracking-wider px-2 py-0.5 rounded-md shrink-0 ${tone === 'gold' ? 'bg-gold-soft text-gold-ink' : 'bg-zinc-100 text-zinc-600'}`}>{children}</span>
);

/** The primary dark button of the reference design. */
export const primaryButton = 'h-14 rounded-2xl bg-panel text-white font-extrabold text-base disabled:bg-line disabled:text-muted';
