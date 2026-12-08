import React, { useMemo, useState } from 'react';
import { words } from '../../lib/markup.ts';
import { markOf, parsed, rightAnswer, shownFlips, type Question, type Target } from '../../services/exercises.ts';
import type { Rule } from '../../types.ts';
import { SentenceText } from '../Sentence.tsx';
import { Icon } from '../ui.tsx';

type Single = Exclude<Question, { type: 'MATCH' }>;

const LETTERS = 'ABCD';

const KICKER: Record<Single['type'], string> = {
  TRUE_FALSE: 'DOĞRU MU, YANLIŞ MI?',
  FIND_ERROR: 'HATAYI BUL',
  WHY_CAPITAL: 'NEDEN BÜYÜK?',
  UPPER_LOWER: 'BÜYÜK MÜ, KÜÇÜK MÜ?',
  LGS: 'LGS SORUSU',
};

const PROMPT = (q: Single): string => {
  switch (q.type) {
    case 'TRUE_FALSE': return 'Bu cümlede büyük harfler doğru kullanılmış mı?';
    case 'FIND_ERROR': return 'Yanlış yazılan kelimeye dokun.';
    case 'WHY_CAPITAL': return 'İşaretli kelime neden büyük harfle başlıyor?';
    case 'UPPER_LOWER': return 'Boşluğa hangisi gelmeli?';
    case 'LGS': return q.variant === 'yanlis'
      ? 'Aşağıdaki cümlelerin hangisinde büyük harflerin kullanımıyla ilgili bir yanlışlık yapılmıştır?'
      : 'Aşağıdaki cümlelerin hangisinde büyük harflerin kullanımıyla ilgili bir yanlışlık yapılmamıştır?';
  }
};

/** Why a marked word is written the way it is: the rule, or its trap for a lowercase word. */
export const reasonFor = (rule: Rule | undefined, cap: boolean): string =>
  !rule ? '' : cap ? rule.title : (rule.pitfall?.text ?? rule.title);

/** The right form of a target's word and why, with a colored bar (mockup "Geribildirim"). */
const Explained: React.FC<{ target: Target; rules: Map<string, Rule>; lead?: string }> = ({ target, rules, lead }) => {
  const m = markOf(target);
  const w = words(parsed(target.sentence)).find(w => w.mark?.index === target.mark);
  const rule = rules.get(m.rule);
  return (
    <div className="grid grid-cols-[4px_minmax(0,1fr)] gap-x-3">
      <span className="rounded-sm bg-green-ink" />
      <div>
        {lead && <p className="text-xs font-extrabold text-muted mb-0.5">{lead}</p>}
        <SentenceText parsed={parsed(target.sentence)} mark={target.mark} tone="right" className="text-[15px] leading-relaxed" />
        <p className="mt-1.5 text-sm text-zinc-700 leading-snug">
          <span className="font-extrabold">{w?.text.replace(/[.,;:!?"]+$/, '')}</span> {m.cap ? 'büyük' : 'küçük'} harfle başlar. {reasonFor(rule, m.cap)}
        </p>
        <p className="mt-1 text-[11px] font-extrabold tracking-wider text-muted">KURAL {rule?.id} · {rule?.short.toLocaleUpperCase('tr-TR')}</p>
      </div>
    </div>
  );
};

/**
 * One question (E2–E6) on the session screen ported from the deyimler app: pick, "Kontrol et",
 * then a feedback sheet with the right sentence and the rule.
 */
const QuestionStep: React.FC<{
  question: Single;
  rules: Map<string, Rule>;
  last: boolean;
  onAnswer: (correct: boolean, picked?: number) => void;
  onNext: () => void;
}> = ({ question: q, rules, last, onAnswer, onNext }) => {
  const [selected, setSelected] = useState<string | null>(null);
  const [answered, setAnswered] = useState(false);
  const [correct, setCorrect] = useState(false);

  const p = q.type === 'LGS' ? null : parsed(q.target.sentence);
  const flips = shownFlips(q);
  const shownWords = useMemo(() => (p ? words(p, flips) : []), [q]);

  /** Büyük mü, küçük mü: both spellings of the word, in a random order fixed for the question. */
  const forms = useMemo(() => {
    if (q.type !== 'UPPER_LOWER' || !p) return [];
    const right = words(p).find(w => w.mark?.index === q.target.mark)!.text.replace(/[.,;:!?"]+$/, '');
    const wrong = words(p, new Set([q.target.mark])).find(w => w.mark?.index === q.target.mark)!.text.replace(/[.,;:!?"]+$/, '');
    return Math.random() < 0.5 ? [right, wrong] : [wrong, right];
  }, [q]);

  const isRight = (value: string): boolean => {
    if (q.type === 'FIND_ERROR') return shownWords[Number(value)]?.mark?.index === q.target.mark;
    if (q.type === 'UPPER_LOWER') {
      const w = words(parsed(q.target.sentence)).find(w => w.mark?.index === q.target.mark)!;
      return value === w.text.replace(/[.,;:!?"]+$/, '');
    }
    return value === rightAnswer(q);
  };

  const check = () => {
    if (selected === null) return;
    const ok = isRight(selected);
    setCorrect(ok);
    setAnswered(true);
    onAnswer(ok, q.type === 'LGS' ? Number(selected) : undefined);
  };

  const optionClass = (value: string) => {
    const base = 'w-full min-h-14 px-4 py-3 rounded-2xl border-2 text-left text-base flex items-center gap-2.5 transition-colors';
    const right = isRight(value);
    if (answered && right) return `${base} bg-green-soft border-green-ink text-green-ink-strong font-extrabold`;
    if (answered && selected === value) return `${base} bg-wrong-soft border-wrong text-wrong-ink font-bold`;
    if (answered) return `${base} bg-surface border-line text-muted font-bold`;
    if (selected === value) return `${base} bg-surface border-panel font-extrabold shadow-[0_3px_0_var(--color-panel)]`;
    return `${base} bg-surface border-line font-bold`;
  };
  const Mark: React.FC<{ value: string }> = ({ value }) => {
    if (!answered) return null;
    if (isRight(value)) return <Icon name="check" className="ml-auto text-[20px]!" />;
    if (selected === value) return <Icon name="close" className="ml-auto text-[20px]!" />;
    return null;
  };
  const Option: React.FC<{ value: string; children: React.ReactNode; className?: string }> = ({ value, children, className = '' }) => (
    <button role="radio" aria-checked={selected === value} disabled={answered} onClick={() => setSelected(value)} className={`${optionClass(value)} ${className}`}>
      {children}<Mark value={value} />
    </button>
  );

  const sentenceBox = 'bg-surface border border-line rounded-[20px] p-4.5';

  const body = () => {
    switch (q.type) {
      case 'TRUE_FALSE':
        return (
          <>
            <div className={sentenceBox}><SentenceText parsed={p!} flipped={flips} className="text-xl font-semibold leading-relaxed" /></div>
            <div className="grid grid-cols-2 gap-2.5" role="radiogroup">
              <Option value="dogru" className="justify-center">Doğru</Option>
              <Option value="yanlis" className="justify-center">Yanlış</Option>
            </div>
          </>
        );
      case 'FIND_ERROR':
        return (
          <div className={`${sentenceBox} flex flex-wrap gap-x-1.5 gap-y-2`} role="radiogroup">
            {shownWords.map((w, i) => {
              const value = String(i);
              const isTarget = w.mark?.index === q.target.mark;
              const cls = answered && isTarget ? 'bg-green-soft border-green-ink text-green-ink-strong'
                : answered && selected === value ? 'bg-wrong-soft border-wrong text-wrong-ink'
                : selected === value ? 'bg-panel border-panel text-white'
                : 'bg-surface border-line';
              return (
                <button key={i} role="radio" aria-checked={selected === value} disabled={answered} onClick={() => setSelected(value)}
                  className={`h-11 px-3 rounded-xl border-2 text-lg font-semibold ${cls}`}>
                  {w.text}
                </button>
              );
            })}
          </div>
        );
      case 'WHY_CAPITAL':
        return (
          <>
            <div className={sentenceBox}><SentenceText parsed={p!} mark={q.target.mark} className="text-xl font-semibold leading-relaxed" /></div>
            <div className="flex flex-col gap-2.5" role="radiogroup">
              {q.options.map(id => <Option key={id} value={id}>{rules.get(id)?.short ?? id}</Option>)}
            </div>
          </>
        );
      case 'UPPER_LOWER':
        return (
          <>
            <div className={sentenceBox}>
              <SentenceText parsed={p!} blank={q.target.mark} blankText={selected ?? undefined} className="text-xl font-semibold leading-relaxed" />
            </div>
            <div className="grid grid-cols-2 gap-2.5" role="radiogroup">
              {forms.map(f => <Option key={f} value={f} className="justify-center text-lg">{f}</Option>)}
            </div>
          </>
        );
      case 'LGS':
        return (
          <div className="flex flex-col gap-2.5" role="radiogroup">
            {q.items.map((it, i) => (
              <Option key={i} value={String(i)} className="items-start! text-[15px] leading-snug">
                <span aria-hidden="true" className={`size-6 shrink-0 rounded-lg text-xs font-extrabold flex items-center justify-center ${selected === String(i) && !answered ? 'bg-panel text-gold-light' : 'bg-zinc-100 text-ink'}`}>
                  {LETTERS[i]}
                </span>
                <SentenceText parsed={parsed(it.sentence)} flipped={it.flipped === null ? undefined : new Set([it.flipped])} className="flex-1 font-semibold" />
              </Option>
            ))}
          </div>
        );
    }
  };

  const feedback = () => {
    if (q.type === 'LGS') {
      const flipped = q.items.map((it, i) => ({ it, i })).filter(({ it }) => it.flipped !== null);
      return (
        <div className="flex flex-col gap-3">
          {q.variant === 'dogru' && <p className="text-sm text-zinc-700">Doğru cevap <b>{LETTERS[q.answer]}</b>: bu cümlede yanlışlık yok. Diğerlerinde:</p>}
          {flipped.map(({ it, i }) => (
            <Explained key={i} target={{ sentence: it.sentence, mark: it.flipped! }} rules={rules} lead={`${LETTERS[i]} seçeneğinde`} />
          ))}
        </div>
      );
    }
    const intro =
      q.type === 'TRUE_FALSE' && !q.flipped ? 'Bu cümlede yanlışlık yok.'
      : q.type === 'TRUE_FALSE' ? 'Bu cümlede bir yanlışlık var.'
      : q.type === 'FIND_ERROR' && !correct && selected !== null ? `"${shownWords[Number(selected)]?.text}" doğru yazılmış. Yanlış olan başka bir kelimeydi.`
      : null;
    const picked = q.type === 'WHY_CAPITAL' && !correct && selected ? rules.get(selected) : undefined;
    return (
      <div className="flex flex-col gap-3">
        {intro && <p className="text-sm text-zinc-700">{intro}</p>}
        <Explained target={q.target} rules={rules} />
        {picked && (
          <div className="grid grid-cols-[4px_minmax(0,1fr)] gap-x-3">
            <span className="rounded-sm bg-wrong" />
            <div>
              <p className="font-extrabold text-wrong-ink text-sm">{picked.short} · senin seçimin</p>
              <p className="mt-0.5 text-sm text-zinc-700 leading-snug">{picked.title}</p>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      <main className="flex-1 overflow-y-auto px-5 pt-5 pb-4 flex flex-col gap-3.5">
        <p className="text-xs font-extrabold tracking-widest text-muted">{KICKER[q.type]}</p>
        <h1 className={`${q.type === 'LGS' ? 'text-base' : 'text-lg'} font-extrabold leading-snug`}>{PROMPT(q)}</h1>
        {body()}
      </main>
      {!answered ? (
        <div className="px-5 pt-3 pb-8">
          <button onClick={check} disabled={selected === null} className="w-full h-14 rounded-2xl font-extrabold text-base bg-panel text-white disabled:bg-line disabled:text-muted">
            Kontrol et
          </button>
        </div>
      ) : (
        <section className="bg-surface rounded-t-[28px] shadow-[0_-12px_32px_rgba(13,26,17,0.10)] px-5 pt-5 pb-8 flex flex-col gap-3.5 max-h-[60dvh] overflow-y-auto">
          <div className="flex items-center gap-2.5">
            <span className={`size-8 rounded-full flex items-center justify-center ${correct ? 'bg-green-soft text-green-ink' : 'bg-wrong-soft text-wrong'}`}>
              <Icon name={correct ? 'check' : 'priority_high'} className="text-[18px]!" />
            </span>
            <h2 className="text-lg font-extrabold">{correct ? 'Doğru!' : 'Bu sefer olmadı'}</h2>
          </div>
          {feedback()}
          <button onClick={onNext} className="h-14 rounded-2xl bg-panel text-white font-extrabold text-base">{last ? 'Tamamla' : 'Devam et'}</button>
        </section>
      )}
    </>
  );
};

export default QuestionStep;
