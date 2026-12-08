import type { RuleId } from '../types.ts';
import type { Learner } from './sessions.ts';

/**
 * The student's progress (docs/implementation_plan.md S6.1). Pure functions over a plain object;
 * App holds the state and saves it to localStorage.
 *
 * - Per rule: the last RECENT answers decide the stage (yeni → çalışılıyor → öğrenildi, or zayıf).
 * - Per sentence: a wrong answer puts it in Hatalarım; a right one takes it out.
 * - A unit is done once its session was finished; units never lock.
 */

export const RECENT = 10;
export const LEARNED_MIN_ANSWERS = 5;
export const LEARNED_ACCURACY = 0.8;
export const WEAK_ACCURACY = 0.6;

export interface RuleRecord { recent: boolean[]; attempts: number; correct: number; last: number }

export interface TopicProgress {
  rules: Record<RuleId, RuleRecord>;
  /** Rule cards seen: rule → epoch ms. */
  seenRules: Record<RuleId, number>;
  /** Hatalarım: sentence id → when it was missed. */
  mistakes: Record<string, number>;
  /** Units whose session was finished: unit → epoch ms of the last time. */
  units: Record<number, number>;
}

export interface ProgressState {
  version: 1;
  topics: Record<string, TopicProgress>;
  /** Answers per local date (YYYY-MM-DD), for the streak and the week strip. */
  days: Record<string, { answers: number; correct: number }>;
}

export const emptyProgress = (): ProgressState => ({ version: 1, topics: {}, days: {} });
const emptyTopic = (): TopicProgress => ({ rules: {}, seenRules: {}, mistakes: {}, units: {} });

export const topicProgress = (state: ProgressState, topicId: string): TopicProgress => state.topics[topicId] ?? emptyTopic();

// ---- Dates (ported from the deyimler app) -----------------------------------------------------

const pad = (n: number) => String(n).padStart(2, '0');
export const localDate = (ms: number): string => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
export const addDays = (date: string, days: number): string => {
  const [y, m, d] = date.split('-').map(Number);
  const next = new Date(y, m - 1, d + days);
  return `${next.getFullYear()}-${pad(next.getMonth() + 1)}-${pad(next.getDate())}`;
};

/** Days in a row with at least one answer, ending today (or yesterday, if today has none yet). */
export const dayStreak = (state: ProgressState, today: string): number => {
  let day = state.days[today]?.answers ? today : addDays(today, -1);
  let n = 0;
  while (state.days[day]?.answers) { n++; day = addDays(day, -1); }
  return n;
};

// ---- Reading ------------------------------------------------------------------------------------

export type Stage = 'yeni' | 'zayif' | 'calisiliyor' | 'ogrenildi';

export const accuracy = (r: RuleRecord | undefined): number | null =>
  r && r.recent.length ? r.recent.filter(Boolean).length / r.recent.length : null;

export const stageOf = (r: RuleRecord | undefined): Stage => {
  const acc = accuracy(r);
  if (acc === null) return 'yeni';
  if (r!.recent.length >= LEARNED_MIN_ANSWERS && acc >= LEARNED_ACCURACY) return 'ogrenildi';
  if (r!.recent.length >= 3 && acc < WEAK_ACCURACY) return 'zayif';
  return 'calisiliyor';
};

export const STAGE_LABEL: Record<Stage, string> = { yeni: 'Yeni', zayif: 'Zayıf', calisiliyor: 'Çalışılıyor', ogrenildi: 'Öğrenildi' };

/** Hatalarım, newest first. */
export const mistakeIds = (tp: TopicProgress): string[] =>
  Object.entries(tp.mistakes).sort(([, a], [, b]) => b - a).map(([id]) => id);

/** The view of progress that session builders use. */
export const learnerOf = (tp: TopicProgress): Learner => ({
  seenRules: new Set(Object.keys(tp.seenRules)),
  accuracy: rule => accuracy(tp.rules[rule]),
  mistakes: mistakeIds(tp),
});

// ---- Writing (each returns a new state) --------------------------------------------------------

const withTopic = (state: ProgressState, topicId: string, f: (tp: TopicProgress) => TopicProgress): ProgressState =>
  ({ ...state, topics: { ...state.topics, [topicId]: f(topicProgress(state, topicId)) } });

/**
 * One answer. `results` are what it says per rule and sentence (exercises.ts `outcomes`); it counts
 * once toward the day, right only if every part of it was right.
 */
export const recordAnswer = (
  state: ProgressState, topicId: string, results: { rule: RuleId; sentenceId: string; correct: boolean }[], now: number,
): ProgressState => {
  if (results.length === 0) return state;
  const next = withTopic(state, topicId, tp => {
    const rules = { ...tp.rules };
    const mistakes = { ...tp.mistakes };
    for (const r of results) {
      const prev = rules[r.rule] ?? { recent: [], attempts: 0, correct: 0, last: 0 };
      rules[r.rule] = {
        recent: [...prev.recent, r.correct].slice(-RECENT),
        attempts: prev.attempts + 1,
        correct: prev.correct + (r.correct ? 1 : 0),
        last: now,
      };
      if (r.correct) delete mistakes[r.sentenceId];
      else mistakes[r.sentenceId] = now;
    }
    return { ...tp, rules, mistakes };
  });
  const today = localDate(now);
  const day = next.days[today] ?? { answers: 0, correct: 0 };
  const allRight = results.every(r => r.correct);
  return { ...next, days: { ...next.days, [today]: { answers: day.answers + 1, correct: day.correct + (allRight ? 1 : 0) } } };
};

export const markSeen = (state: ProgressState, topicId: string, rule: RuleId, now: number): ProgressState =>
  withTopic(state, topicId, tp => ({ ...tp, seenRules: { ...tp.seenRules, [rule]: now } }));

export const completeUnit = (state: ProgressState, topicId: string, unit: number, now: number): ProgressState =>
  withTopic(state, topicId, tp => ({ ...tp, units: { ...tp.units, [unit]: now } }));

export const resetTopic = (state: ProgressState, topicId: string): ProgressState => {
  const topics = { ...state.topics };
  delete topics[topicId];
  return { ...state, topics };
};

// ---- Storage ------------------------------------------------------------------------------------

export const PROGRESS_KEY = 'dilbilgisi_progress_v1';

export const loadProgress = (): ProgressState => {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ProgressState;
      if (parsed?.version === 1) return { ...emptyProgress(), ...parsed };
    }
  } catch { /* unreadable: start fresh */ }
  return emptyProgress();
};

export const saveProgress = (state: ProgressState): void => {
  try { localStorage.setItem(PROGRESS_KEY, JSON.stringify(state)); } catch { /* not saved; the app still works */ }
};
