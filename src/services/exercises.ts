import { parse, type Mark, type Parsed } from '../lib/markup.ts';
import type { Rule, RuleId, Sentence, TopicContent } from '../types.ts';

/**
 * Exercise generators (docs/plan.md §4). Every question comes from a sentence written once in its
 * correct form; an error is one marked word written the wrong way ("flipped"). Pure functions; the
 * random source is passed in so tests can fix it.
 */

export type Rng = () => number;

/** A seeded random source (mulberry32), for tests and reproducible sessions. */
export const seeded = (seed: number): Rng => () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export const pick = <T>(xs: readonly T[], rng: Rng): T => xs[Math.floor(rng() * xs.length)];

export const shuffle = <T>(xs: readonly T[], rng: Rng): T[] => {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

// ---- Parsed sentences ---------------------------------------------------------------------------

const cache = new Map<string, Parsed>();
/** A sentence's parsed markup (cached by markup). */
export const parsed = (s: Sentence): Parsed => {
  let p = cache.get(s.markup);
  if (!p) { p = parse(s.markup); cache.set(s.markup, p); }
  return p;
};

/** One marked word in one sentence: what a question is "about". */
export interface Target { sentence: Sentence; mark: number }

export const markOf = (t: Target): Mark => parsed(t.sentence).marks[t.mark];
export const ruleOf = (t: Target): RuleId => markOf(t).rule;

/** Every marked word of the topic, by rule (a sentence counts under each rule it has a mark of). */
export const targetsByRule = (content: TopicContent): Map<RuleId, Target[]> => {
  const map = new Map<RuleId, Target[]>();
  for (const s of content.sentences) {
    parsed(s).marks.forEach(m => {
      const list = map.get(m.rule) ?? [];
      list.push({ sentence: s, mark: m.index });
      map.set(m.rule, list);
    });
  }
  return map;
};

/** A mark of the sentence to ask about: one of its own rule if it has any. */
export const ownMark = (s: Sentence, rng: Rng, capOnly = false): number | null => {
  const marks = parsed(s).marks.filter(m => !capOnly || m.cap);
  if (marks.length === 0) return null;
  const own = marks.filter(m => m.rule === s.rule);
  return pick(own.length ? own : marks, rng).index;
};

// ---- Questions ----------------------------------------------------------------------------------

export type Question =
  /** E2 Doğru mu, yanlış mı: `flipped` false = the sentence is shown as written, and right. */
  | { type: 'TRUE_FALSE'; target: Target; flipped: boolean }
  /** E3 Hatayı bul: the target's word is written wrong; the student taps it. */
  | { type: 'FIND_ERROR'; target: Target }
  /** E4 Neden büyük: the target's capital, and four rules to explain it. */
  | { type: 'WHY_CAPITAL'; target: Target; options: RuleId[] }
  /** E5 Büyük mü, küçük mü: the target word in a slot; both spellings offered. */
  | { type: 'UPPER_LOWER'; target: Target }
  /**
   * E6 LGS sorusu. `yanlis`: "hangisinde … yanlışlık yapılmıştır?", one item flipped.
   * `dogru`: "… yapılmamıştır?", three flipped. `answer` = the index of the odd one out.
   */
  | { type: 'LGS'; variant: 'yanlis' | 'dogru'; items: { sentence: Sentence; flipped: number | null }[]; answer: number }
  /** E7 Eşleştir: four capitals of four rules, matched to the rules' short names. */
  | { type: 'MATCH'; pairs: Target[]; rules: RuleId[] };

export type QuestionType = Question['type'];

/** A session step: a rule card (E1) or a question. */
export type Step = { type: 'LEARN'; rule: RuleId } | Question;

export const trueFalse = (target: Target, rng: Rng): Question => ({ type: 'TRUE_FALSE', target, flipped: rng() < 0.5 });

export const findError = (target: Target): Question => ({ type: 'FIND_ERROR', target });

export const upperLower = (target: Target): Question => ({ type: 'UPPER_LOWER', target });

/**
 * E4: the answer plus three wrong rules: the rule's confusers first, then rules of the same unit,
 * then any. Card-only rules can be options; the rules are distinct. The rule's overlaps are never
 * options: they could be true of the word too.
 */
export const whyCapital = (content: TopicContent, target: Target, rng: Rng): Question | null => {
  const mark = markOf(target);
  if (!mark.cap) return null;
  const rule = content.rules.find(r => r.id === mark.rule);
  if (!rule) return null;
  const others = (xs: Rule[]) => shuffle(xs.filter(r => r.id !== rule.id).map(r => r.id), rng);
  const allowed = (id: RuleId) => id !== rule.id && !rule.overlaps?.includes(id);
  const wrong: RuleId[] = [];
  for (const id of [...shuffle(rule.confusers, rng), ...others(content.rules.filter(r => r.unit === rule.unit)), ...others(content.rules)]) {
    if (allowed(id) && !wrong.includes(id)) wrong.push(id);
    if (wrong.length === 3) break;
  }
  if (wrong.length < 3) return null;
  return { type: 'WHY_CAPITAL', target, options: shuffle([rule.id, ...wrong], rng) };
};

/**
 * E6: `target` is the sentence the question is about; `fillers` are three more sentences (of other
 * rules where possible). In `yanlis` the target is the flipped one; in `dogru` the target is among
 * the three flipped and a filler is the right one.
 */
export const lgs = (target: Target, fillers: Sentence[], variant: 'yanlis' | 'dogru', rng: Rng): Question | null => {
  if (fillers.length < 3) return null;
  const flipMark = (s: Sentence) => ownMark(s, rng);
  const items: { sentence: Sentence; flipped: number | null }[] = [{ sentence: target.sentence, flipped: target.mark }];
  if (variant === 'yanlis') {
    for (const s of fillers.slice(0, 3)) items.push({ sentence: s, flipped: null });
  } else {
    const [right, ...wrong] = fillers.slice(0, 3);
    for (const s of wrong) {
      const m = flipMark(s);
      if (m === null) return null;
      items.push({ sentence: s, flipped: m });
    }
    items.push({ sentence: right, flipped: null });
  }
  const order = shuffle(items, rng);
  const answer = order.findIndex(it => (variant === 'yanlis' ? it.flipped !== null : it.flipped === null));
  return { type: 'LGS', variant, items: order, answer };
};

/** E7: four capitals of four different rules. */
export const match = (targets: Target[], rng: Rng): Question | null => {
  const rules = targets.map(ruleOf);
  if (targets.length !== 4 || new Set(rules).size !== 4 || !targets.every(t => markOf(t).cap)) return null;
  return { type: 'MATCH', pairs: targets, rules: shuffle(rules, rng) };
};

// ---- Answers ------------------------------------------------------------------------------------

/** The sentence as shown in a question: the target flipped when the question shows an error. */
export const shownFlips = (q: Question): Set<number> => {
  if (q.type === 'FIND_ERROR') return new Set([q.target.mark]);
  if (q.type === 'TRUE_FALSE' && q.flipped) return new Set([q.target.mark]);
  return new Set();
};

/** The right answer of a single-choice question, in the form the screen reports it. */
export const rightAnswer = (q: Question): string => {
  switch (q.type) {
    case 'TRUE_FALSE': return q.flipped ? 'yanlis' : 'dogru';
    case 'FIND_ERROR': return String(q.target.mark);
    case 'WHY_CAPITAL': return ruleOf(q.target);
    case 'UPPER_LOWER': return markOf(q.target).text;
    case 'LGS': return String(q.answer);
    case 'MATCH': return '';
  }
};

/**
 * What an answer says about the student, for progress: each (rule, sentence) it tests and whether
 * they got it. In an LGS question only the items the student judged count: `yanlis` credits or
 * debits the flipped item (a wrong pick means they missed it); `dogru` right credits all three
 * flipped items, a wrong pick debits only the flipped item they took for right. `picked` = the
 * option index chosen.
 */
export const outcomes = (q: Question, correct: boolean, picked?: number): { rule: RuleId; sentenceId: string; correct: boolean }[] => {
  const of = (it: { sentence: Sentence; flipped: number | null }) =>
    ({ rule: parsed(it.sentence).marks[it.flipped!].rule, sentenceId: it.sentence.id, correct });
  switch (q.type) {
    case 'LGS': {
      const flipped = q.items.filter(it => it.flipped !== null);
      if (q.variant === 'yanlis' || correct) return flipped.map(of);
      const it = picked !== undefined ? q.items[picked] : undefined;
      return it && it.flipped !== null ? [of(it)] : [];
    }
    case 'MATCH':
      return []; // reported per pair by the board
    default:
      return [{ rule: ruleOf(q.target), sentenceId: q.target.sentence.id, correct }];
  }
};

/** The sentences a question uses, so a session doesn't repeat one. */
export const sentencesOf = (q: Question): string[] => {
  switch (q.type) {
    case 'LGS': return q.items.map(it => it.sentence.id);
    case 'MATCH': return q.pairs.map(t => t.sentence.id);
    default: return [q.target.sentence.id];
  }
};
