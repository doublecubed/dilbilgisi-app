import { describe, expect, it } from 'vitest';
import { seeded, sentencesOf, type Question, type Step } from './exercises.ts';
import { answerCount, lgsTest, mistakesSession, mixedReview, ruleSession, unitSession, weakestRules } from './sessions.ts';
import { CONTENT, learner } from './testContent.ts';

const questions = (steps: Step[] | null) => (steps ?? []).filter((s): s is Question => s.type !== 'LEARN');
const noRepeats = (steps: Step[] | null) => {
  const ids = questions(steps).flatMap(sentencesOf);
  expect(new Set(ids).size).toBe(ids.length);
};

describe('unitSession', () => {
  it('starts with cards for unseen rules, then questions, the board last', () => {
    const steps = unitSession(CONTENT, 6, learner(), seeded(1))!;
    const unitRules = CONTENT.rules.filter(r => r.unit === 6).map(r => r.id);
    const learn = steps.filter(s => s.type === 'LEARN').map(s => (s as { rule: string }).rule);
    expect(learn).toEqual(unitRules);
    expect(steps.slice(0, learn.length).every(s => s.type === 'LEARN')).toBe(true);
    const qs = questions(steps);
    expect(qs.length).toBeGreaterThanOrEqual(10);
    if (qs.some(q => q.type === 'MATCH')) expect(qs[qs.length - 1].type).toBe('MATCH');
    noRepeats(steps);
  });
  it('skips cards already seen', () => {
    const seen = new Set(CONTENT.rules.map(r => r.id));
    const steps = unitSession(CONTENT, 6, learner({ seenRules: seen }), seeded(1))!;
    expect(steps.some(s => s.type === 'LEARN')).toBe(false);
  });
  it('mixes in weak rules of earlier units', () => {
    const acc = (r: string) => (r === 'C14' ? 0.2 : null);
    const steps = unitSession(CONTENT, 6, learner({ accuracy: acc }), seeded(3))!;
    const about = questions(steps).filter(q => q.type !== 'LGS' && q.type !== 'MATCH').map(q => (q as { target: { sentence: { rule: string } } }).target.sentence.rule);
    expect(about).toContain('C14');
  });
  it('gives only cards when a unit has no sentences yet', () => {
    const steps = unitSession(CONTENT, 3, learner(), seeded(1))!;
    expect(steps.every(s => s.type === 'LEARN')).toBe(true);
  });
  it('is the same for the same seed', () => {
    expect(unitSession(CONTENT, 4, learner(), seeded(9))).toEqual(unitSession(CONTENT, 4, learner(), seeded(9)));
  });
});

describe('other sessions', () => {
  it('ruleSession: up to 8 questions on the rule, no card first', () => {
    const steps = ruleSession(CONTENT, 'C21', seeded(1))!;
    expect(steps.some(s => s.type === 'LEARN')).toBe(false);
    expect(steps.length).toBeGreaterThanOrEqual(6);
    expect(steps.length).toBeLessThanOrEqual(8);
    noRepeats(steps);
  });
  it('ruleSession: null for a card-only rule or a rule without sentences', () => {
    expect(ruleSession(CONTENT, 'D', seeded(1))).toBeNull();
    expect(ruleSession(CONTENT, 'C9', seeded(1))).toBeNull();
  });
  it('mixedReview: null without answers, else on the weakest rules', () => {
    expect(mixedReview(CONTENT, learner(), seeded(1))).toBeNull();
    const acc = (r: string) => ({ C14: 0.5, 'Ç': 0.9, C21: 0.1 } as Record<string, number>)[r] ?? null;
    expect(weakestRules(CONTENT, learner({ accuracy: acc }))).toEqual(['C21', 'C14', 'Ç']);
    const steps = mixedReview(CONTENT, learner({ accuracy: acc }), seeded(1));
    expect(questions(steps).length).toBeGreaterThan(5);
    noRepeats(steps);
  });
  it('lgsTest: LGS questions only', () => {
    const steps = lgsTest(CONTENT, seeded(1))!;
    expect(steps.length).toBeGreaterThanOrEqual(5);
    expect(steps.every(s => s.type === 'LGS')).toBe(true);
    noRepeats(steps);
  });
  it('mistakesSession: one question per missed sentence', () => {
    expect(mistakesSession(CONTENT, learner(), seeded(1))).toBeNull();
    const steps = mistakesSession(CONTENT, learner({ mistakes: ['c14-01', 'ç-02', 'nope'] }), seeded(1))!;
    expect(questions(steps).flatMap(sentencesOf).sort()).toEqual(['c14-01', 'ç-02']);
  });
  it('answerCount counts a board per pair', () => {
    const steps = unitSession(CONTENT, 4, learner(), seeded(2))!;
    const qs = questions(steps);
    expect(answerCount(steps)).toBe(qs.length + (qs.some(q => q.type === 'MATCH') ? 3 : 0));
  });
});
