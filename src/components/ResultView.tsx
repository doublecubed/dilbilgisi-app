import React from 'react';
import type { Rule } from '../types.ts';
import type { SessionSummary } from './session/SessionView.tsx';

/** A heading that fits the score, never "Tebrikler!" at 1/10 (from the deyimler app). */
const headline = (ratio: number): string => {
  if (ratio === 1) return 'Kusursuz!';
  if (ratio >= 0.8) return 'Harika gidiyorsun';
  if (ratio >= 0.6) return 'İyi gidiyorsun';
  if (ratio >= 0.4) return 'Fena değil';
  return 'Zor bir turdu';
};

/** The result screen (mockup "Sonuc"): score ring, the rules that went well and the ones to work on. */
const ResultView: React.FC<{
  summary: SessionSummary;
  rules: Map<string, Rule>;
  onRetryMissed: () => void;
  onFinish: () => void;
}> = ({ summary, rules, onRetryMissed, onFinish }) => {
  const { score, total } = summary;
  const ratio = total ? score / total : 0;
  const r = 44, circumference = 2 * Math.PI * r;

  const tally = new Map<string, { right: number; wrong: number }>();
  for (const o of summary.outcomes) {
    const t = tally.get(o.rule) ?? { right: 0, wrong: 0 };
    if (o.correct) t.right++; else t.wrong++;
    tally.set(o.rule, t);
  }
  const toWork = [...tally].filter(([, t]) => t.wrong > 0).sort(([, a], [, b]) => b.wrong - a.wrong);
  const good = [...tally].filter(([, t]) => t.wrong === 0);
  const missedSentences = new Set(summary.outcomes.filter(o => !o.correct).map(o => o.sentenceId));
  const fixed = summary.outcomes.filter(o => o.correct && missedSentences.has(o.sentenceId));
  fixed.forEach(o => missedSentences.delete(o.sentenceId));

  return (
    <div className="flex-1 flex flex-col bg-inherit">
      <main className="flex-1 overflow-y-auto px-5 pt-8 pb-48 flex flex-col gap-4 max-w-md mx-auto w-full">
        <div className="flex items-center gap-5">
          <div className="relative size-26 shrink-0">
            <svg viewBox="0 0 104 104" className="size-26" role="img" aria-label={`${total} sorudan ${score} doğru`}>
              <circle cx="52" cy="52" r={r} fill="none" strokeWidth="10" className="stroke-line" />
              {ratio > 0 && <circle cx="52" cy="52" r={r} fill="none" strokeWidth="10" strokeLinecap="round" className="stroke-green-ink"
                strokeDasharray={`${circumference * ratio} ${circumference}`} transform="rotate(-90 52 52)" />}
            </svg>
            <div className="absolute inset-0 flex items-center justify-center text-2xl font-extrabold">
              {score}<span className="text-sm text-muted">/{total}</span>
            </div>
          </div>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight leading-tight">{headline(ratio)}</h1>
            <p className="mt-1 text-sm text-zinc-600 leading-snug">
              {missedSentences.size > 0 ? 'Yanlış yaptığın cümleler Hatalarım listende.' : total > 0 ? 'Bu turda hiç yanlışın yok.' : 'Kuralları okudun.'}
            </p>
          </div>
        </div>

        {toWork.length > 0 && (
          <section className="bg-surface border border-line rounded-2xl overflow-hidden">
            <h2 className="px-4 pt-3.5 pb-2.5 text-[13px] font-extrabold text-muted">Üzerinde çalışman gereken kurallar</h2>
            <ul>
              {toWork.map(([id, t]) => (
                <li key={id} className="px-4 py-2.5 border-t border-zinc-100">
                  <p className="font-extrabold flex justify-between gap-2"><span>{rules.get(id)?.short}</span><span className="text-wrong-ink text-sm">{t.wrong} yanlış</span></p>
                  <p className="text-sm text-muted leading-snug">{rules.get(id)?.title}</p>
                </li>
              ))}
            </ul>
          </section>
        )}
        {good.length > 0 && (
          <section className="bg-surface border border-line rounded-2xl px-4 py-3.5">
            <h2 className="text-[13px] font-extrabold text-muted mb-2">Hepsini doğru yaptığın kurallar</h2>
            <div className="flex flex-wrap gap-1.5">
              {good.map(([id]) => <span key={id} className="px-2.5 py-1 rounded-lg bg-green-soft text-green-ink text-xs font-extrabold">{rules.get(id)?.short}</span>)}
            </div>
          </section>
        )}
      </main>

      <div className="fixed bottom-0 left-0 right-0 bg-background-light px-5 pt-3 pb-8">
        <div className="max-w-md mx-auto flex flex-col gap-2.5">
          {missedSentences.size > 0 && (
            <button onClick={onRetryMissed} className="h-14 rounded-2xl bg-panel text-white font-extrabold text-base">
              Yanlışlarımı hemen tekrar et
            </button>
          )}
          <button onClick={onFinish} className={`rounded-2xl font-bold text-base ${missedSentences.size > 0 ? 'h-12' : 'h-14 bg-panel text-white font-extrabold'}`}>
            Bitir
          </button>
        </div>
      </div>
    </div>
  );
};

export default ResultView;
