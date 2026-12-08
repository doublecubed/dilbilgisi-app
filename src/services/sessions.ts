import type { RuleId, Sentence, TopicContent } from '../types.ts';
import {
  findError, lgs, markOf, match, ownMark, parsed, pick, ruleOf, sentencesOf, shuffle, targetsByRule, trueFalse, upperLower, whyCapital,
  type Question, type Rng, type Step, type Target,
} from './exercises.ts';

/**
 * Session builders (docs/implementation_plan.md S3.5). Each returns null when there's nothing to
 * practise, so the screen can say so; never a silent fallback to something the student didn't pick.
 */

/** What the builders need to know about the student (progress.ts provides it). */
export interface Learner {
  seenRules: ReadonlySet<RuleId>;
  /** Share of recent answers right, or null when the rule has no answers. */
  accuracy: (rule: RuleId) => number | null;
  /** Sentence ids answered wrong last time, newest first. */
  mistakes: readonly string[];
}

export const QUESTIONS_PER_SESSION = 12;

/** The question kinds of a regular session, in a fixed mix (the board comes last). */
const MIX: Question['type'][] = ['TRUE_FALSE', 'FIND_ERROR', 'UPPER_LOWER', 'WHY_CAPITAL', 'FIND_ERROR', 'LGS', 'TRUE_FALSE', 'WHY_CAPITAL', 'UPPER_LOWER', 'FIND_ERROR', 'LGS'];

const practisable = (content: TopicContent) => content.rules.filter(r => !r.cardOnly);

/** Sentences for LGS fillers: of rules other than `avoid`, distinct rules, not already used. */
const fillers = (pool: Sentence[], avoid: RuleId, used: Set<string>, n: number, rng: Rng): Sentence[] => {
  const out: Sentence[] = [];
  const rules = new Set<RuleId>([avoid]);
  for (const s of shuffle(pool, rng)) {
    if (used.has(s.id) || rules.has(s.rule)) continue;
    out.push(s); rules.add(s.rule);
    if (out.length === n) return out;
  }
  for (const s of shuffle(pool, rng)) { // not enough distinct rules: allow repeats of a rule
    if (used.has(s.id) || out.includes(s) || s.rule === avoid) continue;
    out.push(s);
    if (out.length === n) return out;
  }
  return out;
};

/**
 * Builds questions of the given kinds, each about a target drawn from `targets` (in order of
 * preference), never using a sentence twice. `pool` feeds LGS fillers and the board.
 */
const build = (content: TopicContent, kinds: Question['type'][], targets: Target[], pool: Sentence[], rng: Rng, boardRules?: RuleId[]): Question[] => {
  const used = new Set<string>();
  const out: Question[] = [];
  const next = (capOnly: boolean): Target | undefined => {
    const t = targets.find(t => !used.has(t.sentence.id) && (!capOnly || markOf(t).cap));
    if (t) used.add(t.sentence.id);
    return t;
  };
  for (const kind of kinds) {
    let q: Question | null = null;
    if (kind === 'WHY_CAPITAL') {
      const t = next(true);
      q = t ? whyCapital(content, t, rng) : null;
    } else {
      const t = next(false);
      if (!t) continue;
      if (kind === 'TRUE_FALSE') q = trueFalse(t, rng);
      else if (kind === 'FIND_ERROR') q = findError(t);
      else if (kind === 'UPPER_LOWER') q = upperLower(t);
      else if (kind === 'LGS') {
        const f = fillers(pool, ruleOf(t), used, 3, rng);
        q = lgs(t, f, rng() < 0.7 ? 'yanlis' : 'dogru', rng);
      }
      if (!q) q = findError(t);
    }
    if (q) { sentencesOf(q).forEach(id => used.add(id)); out.push(q); }
  }
  // The board: four capitals of four rules, preferring `boardRules`.
  if (boardRules) {
    const byRule = targetsByRule(content);
    const chosen: Target[] = [];
    const ruleOrder = [...shuffle(boardRules, rng), ...shuffle(practisable(content).map(r => r.id), rng)];
    for (const rule of ruleOrder) {
      if (chosen.length === 4 || chosen.some(t => ruleOf(t) === rule)) continue;
      const t = shuffle(byRule.get(rule) ?? [], rng).find(t => markOf(t).cap && !used.has(t.sentence.id) && !chosen.some(c => c.sentence.id === t.sentence.id));
      if (t) chosen.push(t);
    }
    const board = match(chosen, rng);
    if (board) { chosen.forEach(t => used.add(t.sentence.id)); out.push(board); }
  }
  return out;
};

/** Targets of the given rules, in random order, each rule's own sentences first. */
const targetsOf = (content: TopicContent, rules: RuleId[], rng: Rng): Target[] => {
  const byRule = targetsByRule(content);
  const own = (t: Target) => t.sentence.rule === ruleOf(t);
  return shuffle(rules.flatMap(r => byRule.get(r) ?? []), rng).sort((a, b) => Number(own(b)) - Number(own(a)));
};

/** Interleaves target lists so a session's questions spread across rules. */
const interleave = (lists: Target[][]): Target[] => {
  const out: Target[] = [];
  for (let i = 0; lists.some(l => i < l.length); i++) for (const l of lists) if (i < l.length) out.push(l[i]);
  return out;
};

/** Rules the student answered, weakest first (ties: fewer answers first). */
export const weakestRules = (content: TopicContent, learner: Learner, rules = practisable(content).map(r => r.id)): RuleId[] =>
  rules
    .map(id => ({ id, acc: learner.accuracy(id) }))
    .filter((r): r is { id: RuleId; acc: number } => r.acc !== null)
    .sort((a, b) => a.acc - b.acc)
    .map(r => r.id);

/**
 * A unit of the path: rule cards for the unit's rules not seen yet, then ~12 questions, about 70%
 * on the unit's rules and 30% on the weakest rules of earlier units. İleri rules get at most two
 * questions; the board comes last.
 */
export const unitSession = (content: TopicContent, unit: number, learner: Learner, rng: Rng): Step[] | null => {
  const unitRules = content.rules.filter(r => r.unit === unit);
  if (unitRules.length === 0) return null;
  const learn: Step[] = unitRules.filter(r => !learner.seenRules.has(r.id)).map(r => ({ type: 'LEARN', rule: r.id }));

  const temel = unitRules.filter(r => !r.cardOnly && r.level === 'temel').map(r => r.id);
  const ileri = unitRules.filter(r => !r.cardOnly && r.level === 'ileri').map(r => r.id);
  const earlier = weakestRules(content, learner, practisable(content).filter(r => r.unit < unit).map(r => r.id)).slice(0, 4);

  const own = interleave(temel.map(r => targetsOf(content, [r], rng)));
  const advanced = targetsOf(content, ileri, rng).slice(0, 2);
  const review = interleave(earlier.map(r => targetsOf(content, [r], rng)));
  const nReview = Math.min(review.length, Math.round(MIX.length * 0.3));
  const nOwn = MIX.length - nReview - advanced.length;
  // The first MIX.length targets are the session; the rest are spares for kinds a target can't serve.
  const targets = [...shuffle([...own.slice(0, nOwn), ...advanced, ...review.slice(0, nReview)], rng), ...own.slice(nOwn), ...review.slice(nReview)];
  if (targets.length === 0) return learn.length ? learn : null;

  const pool = content.sentences.filter(s => (content.rules.find(r => r.id === s.rule)?.unit ?? 99) <= unit);
  const questions = build(content, MIX, targets, pool, rng, [...temel, ...ileri]);
  return questions.length || learn.length ? [...learn, ...questions] : null;
};

/**
 * One rule's questions (up to 8), started from the rule reader. No rule card first: the student has
 * just read it there. Null when the rule has no sentences yet, or is card-only.
 */
export const ruleSession = (content: TopicContent, rule: RuleId, rng: Rng): Step[] | null => {
  const r = content.rules.find(x => x.id === rule);
  if (!r || r.cardOnly) return null;
  const kinds: Question['type'][] = ['TRUE_FALSE', 'FIND_ERROR', 'UPPER_LOWER', 'WHY_CAPITAL', 'LGS', 'FIND_ERROR', 'TRUE_FALSE', 'UPPER_LOWER'];
  const qs = build(content, kinds, targetsOf(content, [rule], rng), content.sentences, rng);
  return qs.length ? qs : null;
};

/** Karma tekrar: 12 questions on the five weakest rules answered so far. */
export const mixedReview = (content: TopicContent, learner: Learner, rng: Rng): Step[] | null => {
  const weak = weakestRules(content, learner).slice(0, 5);
  if (weak.length === 0) return null;
  const targets = interleave(weak.map(r => targetsOf(content, [r], rng)));
  const qs = build(content, MIX, targets, content.sentences, rng, weak);
  return qs.length ? qs : null;
};

/** LGS denemesi: 10 LGS-style questions across the topic. */
export const lgsTest = (content: TopicContent, rng: Rng, count = 10): Step[] | null => {
  const rules = shuffle(practisable(content).map(r => r.id), rng);
  const targets = interleave(rules.map(r => targetsOf(content, [r], rng)));
  const qs = build(content, Array(count).fill('LGS'), targets, content.sentences, rng).filter(q => q.type === 'LGS');
  return qs.length ? qs : null;
};

/** Hatalarım: one question per missed sentence (up to 12), on the rule it was missed on. */
export const mistakesSession = (content: TopicContent, learner: Learner, rng: Rng): Step[] | null => {
  const byId = new Map(content.sentences.map(s => [s.id, s]));
  const targets: Target[] = [];
  for (const id of learner.mistakes.slice(0, QUESTIONS_PER_SESSION)) {
    const s = byId.get(id);
    const m = s ? ownMark(s, rng) : null;
    if (s && m !== null) targets.push({ sentence: s, mark: m });
  }
  if (targets.length === 0) return null;
  const kinds = targets.map(() => pick(['FIND_ERROR', 'TRUE_FALSE', 'UPPER_LOWER'] as const, rng));
  const qs = build(content, kinds, targets, content.sentences, rng);
  return qs.length ? qs : null;
};

/** The number of answers a session's questions give (a board gives one per pair). */
export const answerCount = (steps: Step[]): number =>
  steps.reduce((n, s) => n + (s.type === 'LEARN' ? 0 : s.type === 'MATCH' ? s.pairs.length : 1), 0);

