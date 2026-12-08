import React from 'react';
import { parse, words, type Parsed } from '../lib/markup.ts';

/** How a marked word is drawn: the question's focus, the right form, or the student's wrong one. */
export type Tone = 'focus' | 'right' | 'wrong';

const TONE: Record<Tone, string> = {
  focus: 'bg-gold-soft text-gold-ink underline decoration-gold decoration-2 underline-offset-4 rounded px-0.5',
  right: 'bg-green-soft text-green-ink-strong rounded px-0.5 font-extrabold',
  wrong: 'bg-wrong-soft text-wrong-ink line-through decoration-wrong/60 rounded px-0.5 font-extrabold',
};

/**
 * A sentence as plain text, with `flipped` marks written the wrong way, one mark drawn in a tone,
 * and optionally one word replaced by a blank (Büyük mü, küçük mü?).
 */
export const SentenceText: React.FC<{
  parsed: Parsed;
  flipped?: ReadonlySet<number>;
  mark?: number;
  tone?: Tone;
  blank?: number;
  blankText?: string;
  className?: string;
}> = ({ parsed, flipped, mark, tone = 'focus', blank, blankText, className = '' }) => (
  <p className={className}>
    {words(parsed, flipped).map((w, i) => {
      const isMark = w.mark !== null && w.mark.index === mark;
      const isBlank = w.mark !== null && w.mark.index === blank;
      return (
        <React.Fragment key={i}>
          {i > 0 && ' '}
          {isBlank ? (
            <span className={`inline-block min-w-20 px-2 border-b-4 text-center ${blankText ? 'border-panel' : 'border-gold text-gold-ink'}`}>{blankText ?? '?'}</span>
          ) : isMark ? (
            <>{w.parts[0]}<span className={TONE[tone]}>{w.parts[1]}</span>{w.parts[2]}</>
          ) : w.text}
        </React.Fragment>
      );
    })}
  </p>
);

/**
 * A rule example in markup: required capitals in green with the first letter stressed, traps
 * (correct lowercase) in orange with a wavy underline.
 */
export const Example: React.FC<{ markup: string; className?: string }> = ({ markup, className = '' }) => {
  const p = parse(markup);
  return (
    <p className={className}>
      {p.tokens.map((t, i) => t.kind === 'text' ? <React.Fragment key={i}>{t.text}</React.Fragment> : t.cap ? (
        <span key={i} className="text-green-ink-strong font-extrabold"><span className="underline decoration-primary decoration-[3px] underline-offset-4">{t.text.charAt(0)}</span>{t.text.slice(1)}</span>
      ) : (
        <span key={i} className="text-wrong-ink font-extrabold underline decoration-wavy decoration-wrong/70 underline-offset-4">{t.text}</span>
      ))}
    </p>
  );
};
