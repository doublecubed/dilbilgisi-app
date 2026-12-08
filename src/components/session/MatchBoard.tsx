import React, { useEffect, useMemo, useState } from 'react';
import { words } from '../../lib/markup.ts';
import { markOf, parsed, ruleOf, type Question, type Target } from '../../services/exercises.ts';
import type { Rule } from '../../types.ts';
import { Icon } from '../ui.tsx';

type Board = Extract<Question, { type: 'MATCH' }>;

/** The capital word and a few words around it, so "Gölü" reads as "Van Gölü". */
const snippet = (t: Target) => {
  const ws = words(parsed(t.sentence));
  const i = ws.findIndex(w => w.mark?.index === t.mark);
  return { word: ws[i].parts[1], before: ws.slice(Math.max(0, i - 2), i).map(w => w.text).join(' '), after: ws.slice(i + 1, i + 3).map(w => w.text).join(' ') };
};

/**
 * E7 Eşleştir (ported from the deyimler app's MatchBoard, mockup "Eslestirme"): capitals on the
 * left, rules on the right. Each word's first pairing is its answer; a wrong pair flashes.
 */
const MatchBoard: React.FC<{
  question: Board;
  rules: Map<string, Rule>;
  last: boolean;
  onAnswer: (target: Target, correct: boolean) => void;
  onDone: () => void;
}> = ({ question, rules, last, onAnswer, onDone }) => {
  const pairs = question.pairs;
  const snips = useMemo(() => pairs.map(snippet), [pairs]);
  const [left, setLeft] = useState<number | null>(null);
  const [right, setRight] = useState<number | null>(null);
  const [matched, setMatched] = useState<Set<number>>(new Set());
  const [answered, setAnswered] = useState<Set<number>>(new Set());
  const [misses, setMisses] = useState<Map<number, string>>(new Map());
  const [flash, setFlash] = useState<{ left: number; right: number } | null>(null);
  const done = matched.size === pairs.length;

  useEffect(() => {
    if (!flash) return;
    const timer = setTimeout(() => setFlash(null), 700);
    return () => clearTimeout(timer);
  }, [flash]);

  const ruleIndexOf = (i: number) => question.rules.indexOf(ruleOf(pairs[i]));
  const isRuleMatched = (j: number) => [...matched].some(i => ruleIndexOf(i) === j);

  const tryPair = (i: number, j: number) => {
    const correct = ruleIndexOf(i) === j;
    if (!answered.has(i)) {
      setAnswered(prev => new Set(prev).add(i));
      onAnswer(pairs[i], correct);
      if (!correct) setMisses(prev => new Map(prev).set(i, question.rules[j]));
    }
    if (correct) setMatched(prev => new Set(prev).add(i));
    else setFlash({ left: i, right: j });
    setLeft(null);
    setRight(null);
  };
  const pickLeft = (i: number) => {
    if (flash || matched.has(i)) return;
    if (right !== null) tryPair(i, right); else setLeft(left === i ? null : i);
  };
  const pickRight = (j: number) => {
    if (flash || isRuleMatched(j)) return;
    if (left !== null) tryPair(left, j); else setRight(right === j ? null : j);
  };

  // relative + pr-8: the check sits in the corner, in space every tile keeps free, so matching never reflows a tile.
  const tile = 'relative h-full min-h-20 p-3 pr-8 rounded-2xl border-2 text-left flex flex-col justify-center gap-0.5 transition-colors';
  const lockedTile = 'bg-zinc-100 border-line text-muted';
  const flashTile = 'bg-wrong-soft border-wrong text-wrong-ink';
  const Check = () => <Icon name="check" className="absolute top-2.5 right-2.5 text-green-ink text-[18px]! font-bold" />;
  const missed = [...misses.keys()];

  return (
    <>
      <main className="flex-1 overflow-y-auto px-5 pt-5 pb-4 flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <p className="text-xs font-extrabold tracking-widest text-muted">EŞLEŞTİR</p>
          <h1 className="text-[22px] font-extrabold tracking-tight">Her büyük harfi kuralıyla eşle</h1>
        </div>
        {/* One grid, row by row: every row is as tall as the tallest tile from the start (auto-rows-fr),
            so the two columns stay level and no tile grows when it's picked or matched. */}
        <div className="grid grid-cols-2 auto-rows-fr gap-2.5">
          {pairs.map((_, i) => {
            const s = snips[i];
            const leftMatched = matched.has(i);
            const id = question.rules[i];
            const rightMatched = isRuleMatched(i);
            return (
              <React.Fragment key={i}>
                <button onClick={() => pickLeft(i)} disabled={leftMatched} aria-pressed={left === i}
                  className={`${tile} ${leftMatched ? lockedTile : flash?.left === i ? flashTile
                    : left === i ? 'bg-panel border-panel text-white shadow-[0_4px_0_var(--color-primary)]'
                    : 'bg-surface border-line'}`}>
                  <span className="block text-lg font-extrabold leading-tight">{s.word}</span>
                  <span className={`block text-xs leading-snug ${left === i && !leftMatched ? 'text-white/70' : 'text-muted'}`}>
                    {s.before && `${s.before} `}<b>{s.word}</b>{s.after && ` ${s.after}`}
                  </span>
                  {leftMatched && <Check />}
                </button>
                <button onClick={() => pickRight(i)} disabled={rightMatched} aria-pressed={right === i}
                  className={`${tile} text-sm font-bold leading-snug ${rightMatched ? lockedTile : flash?.right === i ? flashTile
                    : right === i ? 'bg-panel border-panel text-white'
                    : left !== null ? 'bg-surface border-dashed border-[#9FB0A5]'
                    : 'bg-surface border-line'}`}>
                  <span className="block">{rules.get(id)?.short ?? id}</span>
                  {rightMatched && <Check />}
                </button>
              </React.Fragment>
            );
          })}
        </div>
      </main>
      {done ? (
        <section className="bg-surface rounded-t-[28px] shadow-[0_-12px_32px_rgba(13,26,17,0.10)] px-5 pt-5 pb-8 flex flex-col gap-3.5 max-h-[60dvh] overflow-y-auto">
          <div className="flex items-center gap-2.5">
            <span className={`size-8 rounded-full flex items-center justify-center ${missed.length ? 'bg-wrong-soft text-wrong' : 'bg-green-soft text-green-ink'}`}>
              <Icon name={missed.length ? 'priority_high' : 'check'} className="text-[18px]!" />
            </span>
            <h2 className="text-lg font-extrabold">{missed.length ? `${pairs.length - missed.length}/${pairs.length} ilk denemede` : 'Hepsi ilk denemede!'}</h2>
          </div>
          {missed.map(i => (
            <div key={i} className="grid grid-cols-[4px_minmax(0,1fr)] gap-x-3">
              <span className="rounded-sm bg-green-ink" />
              <div>
                <p className="font-extrabold text-green-ink-strong">{markOf(pairs[i]).text}: {rules.get(ruleOf(pairs[i]))?.short}</p>
                <p className="mt-0.5 text-sm text-zinc-700 leading-snug">{rules.get(ruleOf(pairs[i]))?.title}</p>
                <p className="mt-1 text-xs text-wrong-ink"><b>Senin eşlediğin:</b> {rules.get(misses.get(i)!)?.short}</p>
              </div>
            </div>
          ))}
          <button onClick={onDone} className="h-14 rounded-2xl bg-panel text-white font-extrabold text-base">{last ? 'Tamamla' : 'Devam et'}</button>
        </section>
      ) : (
        <p className="px-5 pt-3 pb-8 text-[13px] font-bold text-muted text-right">
          {left !== null ? 'Şimdi kuralına dokun' : right !== null ? 'Şimdi kelimesine dokun' : 'Bir kelime seç, sonra kuralına dokun'}
        </p>
      )}
    </>
  );
};

export default MatchBoard;
