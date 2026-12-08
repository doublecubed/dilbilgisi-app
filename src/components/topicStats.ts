import type { Rule, TopicContent } from '../types.ts';
import { stageOf, type Stage, type TopicProgress } from '../services/progress.ts';

/** Rules that are practised (card-only rules have no questions, so no stage). */
export const practised = (content: TopicContent): Rule[] => content.rules.filter(r => !r.cardOnly);

export const stageCounts = (rules: Rule[], tp: TopicProgress): Record<Stage, number> => {
  const c: Record<Stage, number> = { yeni: 0, zayif: 0, calisiliyor: 0, ogrenildi: 0 };
  for (const r of rules) c[stageOf(tp.rules[r.id])]++;
  return c;
};

/** The unit to continue with: the first one not finished yet (the last one when all are). */
export const nextUnit = (content: TopicContent, tp: TopicProgress): number =>
  content.units.find(u => !tp.units[u.n])?.n ?? content.units[content.units.length - 1].n;
