import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';
import { accuracy, stageOf, topicProgress } from '../services/progress.ts';
import { seeded } from '../services/exercises.ts';
import { ruleSession } from '../services/sessions.ts';
import { topicContent } from '../topics/registry.ts';
import { useApp } from './AppContext.tsx';
import RuleCard from './RuleCard.tsx';
import { saveReadingPlace } from './readingPlace.ts';
import { Icon } from './ui.tsx';
import { numberPossessive } from '../lib/turkish.ts';

const ruleUrl = (topicId: string, ruleId: string) => `/konu/${topicId}/kural/${encodeURIComponent(ruleId)}`;

/** Horizontal swipes on an element: a flick of 56 px or more that's more sideways than down. */
const useSwipe = (onLeft: () => void, onRight: () => void) => {
  const start = useRef<{ x: number; y: number } | null>(null);
  return {
    onTouchStart: (e: React.TouchEvent) => { start.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; },
    onTouchEnd: (e: React.TouchEvent) => {
      if (!start.current) return;
      const dx = e.changedTouches[0].clientX - start.current.x;
      const dy = e.changedTouches[0].clientY - start.current.y;
      start.current = null;
      if (Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      if (dx < 0) onLeft(); else onRight();
    },
  };
};

const arrow = 'size-11 rounded-full bg-surface border border-line flex items-center justify-center shrink-0 transition-opacity disabled:opacity-35';

/**
 * The rule reader: one rule at a time, in the path's order. The top is for reading on (arrows,
 * swipe, ← →), the bottom for practising this rule. Flipping replaces the history entry, so the
 * back button returns to wherever the reader was opened from, not through every card.
 */
const RuleReader: React.FC = () => {
  const { topicId = '', ruleId = '' } = useParams();
  const { progress, startRule, goBack } = useApp();
  const navigate = useNavigate();
  const content = topicContent(topicId);
  const rules = content?.rules ?? [];
  const index = rules.findIndex(r => r.id === ruleId);
  const rule = rules[index];

  const [direction, setDirection] = useState<'left' | 'right' | null>(null);
  const scroller = useRef<HTMLElement>(null);
  const go = (to: number) => {
    if (to < 0 || to >= rules.length) return;
    setDirection(to > index ? 'right' : 'left');
    navigate(ruleUrl(topicId, rules[to].id), { replace: true });
  };
  const swipe = useSwipe(() => go(index + 1), () => go(index - 1));

  useEffect(() => {
    if (!rule) return;
    saveReadingPlace(topicId, rule.id);
    scroller.current?.scrollTo({ top: 0 });
  }, [topicId, rule]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') go(index + 1);
      if (e.key === 'ArrowLeft') go(index - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  /** How many questions this rule has now (the session itself is drawn again when started). */
  const questionCount = useMemo(() => (content && rule ? ruleSession(content, rule.id, seeded(1))?.length ?? 0 : 0), [content, rule]);

  if (!content || !rule) return <Navigate to="/" replace />;

  const unit = content.units.find(u => u.n === rule.unit)!;
  const rec = topicProgress(progress, topicId).rules[rule.id];
  const pct = Math.round((accuracy(rec) ?? 0) * 100);
  const position = index + 1;

  // The bar: one segment per unit, as wide as its rule count, filled up to the open rule.
  let before = 0;
  const segments = content.units.map(u => {
    const n = rules.filter(r => r.unit === u.n).length;
    const fill = Math.min(1, Math.max(0, (position - before) / n));
    before += n;
    return { n: u.n, size: n, fill };
  });

  return (
    <div className="h-dvh flex flex-col bg-inherit">
      <header className="px-5 pt-4 pb-3 flex flex-col gap-3 max-w-md mx-auto w-full">
        <div className="flex items-center gap-3">
          <button onClick={goBack} aria-label="Kapat" className="size-11 flex items-center justify-center text-muted -ml-2">
            <Icon name="close" />
          </button>
          <div className="flex-1 flex gap-1" role="img" aria-label={`${rules.length} kuraldan ${position}. kural`}>
            {segments.map(s => (
              <span key={s.n} className="h-2 rounded-full bg-line overflow-hidden" style={{ flexGrow: s.size, flexBasis: 0 }}>
                <span className="block h-full bg-green-ink rounded-full transition-all duration-300" style={{ width: `${s.fill * 100}%` }} />
              </span>
            ))}
          </div>
          <span className="text-[13px] font-extrabold text-muted tabular-nums">{position}/{rules.length}</span>
        </div>
        <nav className="flex items-center gap-3" aria-label="Kurallar arasında geçiş">
          <button onClick={() => go(index - 1)} disabled={index === 0} aria-label="Önceki kural" className={arrow}>
            <Icon name="chevron_left" />
          </button>
          <div className="flex-1 min-w-0 text-center">
            <p className="text-[11px] font-extrabold tracking-[0.08em] text-muted truncate">{unit.n}. {unit.title.toLocaleUpperCase('tr-TR')}</p>
            <p className="text-[15px] font-extrabold leading-tight truncate">{rule.short}</p>
          </div>
          <button onClick={() => go(index + 1)} disabled={index === rules.length - 1} aria-label="Sonraki kural" className={arrow}>
            <Icon name="chevron_right" />
          </button>
        </nav>
      </header>

      <main ref={scroller} className="flex-1 overflow-y-auto px-5 pb-6" {...swipe}>
        <div key={rule.id} className={`max-w-md mx-auto ${direction === 'right' ? 'slide-from-right' : direction === 'left' ? 'slide-from-left' : ''}`}>
          <RuleCard rule={rule} stage={rule.cardOnly ? undefined : stageOf(rec)} />
          {index === 0 && <p className="mt-4 text-center text-xs text-muted">Sonraki kurala geçmek için oklara dokun ya da kaydır.</p>}
        </div>
      </main>

      <footer className="px-5 pt-3 pb-8 border-t border-line bg-background-light">
        <div className="max-w-md mx-auto flex flex-col gap-2.5">
          {rule.cardOnly ? (
            <p className="h-14 rounded-2xl bg-zinc-100 text-muted font-bold text-sm flex items-center justify-center gap-2 px-4 text-center">
              <Icon name="menu_book" className="text-[20px]!" /> Bu kural yalnızca okunur, sorusu yok.
            </p>
          ) : questionCount === 0 ? (
            <p className="h-14 rounded-2xl bg-zinc-100 text-muted font-bold text-sm flex items-center justify-center gap-2">
              <Icon name="schedule" className="text-[20px]!" /> Bu kuralın soruları yakında
            </p>
          ) : (
            <>
              <p className="text-xs text-muted text-center">
                {rec ? `Son ${rec.recent.length} cevabının %${pct}'${numberPossessive(pct)} doğru` : 'Bu kuralla ilgili henüz soru çözmedin'}
              </p>
              <button onClick={() => startRule(topicId, rule.id)} className="h-14 rounded-2xl bg-panel text-white font-extrabold text-base flex items-center justify-center gap-2">
                <Icon name="play_arrow" fill /> Bu kuralı çalış · {questionCount} soru
              </button>
            </>
          )}
        </div>
      </footer>
    </div>
  );
};

export default RuleReader;
