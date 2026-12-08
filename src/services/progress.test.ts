import { describe, expect, it } from 'vitest';
import {
  accuracy, addDays, completeUnit, dayStreak, emptyProgress, learnerOf, localDate, markSeen, mistakeIds, recordAnswer, resetTopic, stageOf, topicProgress,
} from './progress.ts';

const T = 'buyuk-harf';
const now = new Date(2026, 11, 9, 15).getTime();
const ans = (rule: string, sentenceId: string, correct: boolean) => ({ rule, sentenceId, correct });

describe('recordAnswer', () => {
  it('keeps the last ten answers per rule and the totals', () => {
    let s = emptyProgress();
    for (let i = 0; i < 12; i++) s = recordAnswer(s, T, [ans('C14', `s${i}`, i % 2 === 0)], now);
    const r = topicProgress(s, T).rules.C14;
    expect(r.recent.length).toBe(10);
    expect(r.attempts).toBe(12);
    expect(r.correct).toBe(6);
    expect(accuracy(r)).toBe(0.5);
  });
  it('puts a missed sentence in Hatalarım and takes it out when answered right', () => {
    let s = recordAnswer(emptyProgress(), T, [ans('C14', 'a', false)], now);
    s = recordAnswer(s, T, [ans('Ç', 'b', false)], now + 1);
    expect(mistakeIds(topicProgress(s, T))).toEqual(['b', 'a']);
    s = recordAnswer(s, T, [ans('C14', 'a', true)], now + 2);
    expect(mistakeIds(topicProgress(s, T))).toEqual(['b']);
  });
  it('counts one answer per call toward the day', () => {
    const s = recordAnswer(emptyProgress(), T, [ans('C14', 'a', true), ans('Ç', 'b', false)], now);
    expect(s.days[localDate(now)]).toEqual({ answers: 1, correct: 0 });
  });
  it('ignores an empty result', () => {
    const s = emptyProgress();
    expect(recordAnswer(s, T, [], now)).toBe(s);
  });
});

describe('stages', () => {
  const rec = (answers: boolean[]) => ({ recent: answers, attempts: answers.length, correct: answers.filter(Boolean).length, last: 0 });
  it('yeni, çalışılıyor, öğrenildi, zayıf', () => {
    expect(stageOf(undefined)).toBe('yeni');
    expect(stageOf(rec([true, true]))).toBe('calisiliyor');
    expect(stageOf(rec([true, true, true, true, true]))).toBe('ogrenildi');
    expect(stageOf(rec([true, true, true, true, false]))).toBe('ogrenildi');
    expect(stageOf(rec([false, false, true]))).toBe('zayif');
    expect(stageOf(rec([false, true]))).toBe('calisiliyor');
  });
});

describe('cards, units, learner, reset', () => {
  it('records seen rules and finished units, and exposes them to sessions', () => {
    let s = markSeen(emptyProgress(), T, 'C14', now);
    s = completeUnit(s, T, 4, now);
    s = recordAnswer(s, T, [ans('C14', 'a', false)], now);
    const l = learnerOf(topicProgress(s, T));
    expect([...l.seenRules]).toEqual(['C14']);
    expect(l.accuracy('C14')).toBe(0);
    expect(l.accuracy('Ç')).toBeNull();
    expect(l.mistakes).toEqual(['a']);
    expect(topicProgress(s, T).units[4]).toBe(now);
    expect(topicProgress(resetTopic(s, T), T).units).toEqual({});
  });
});

describe('dayStreak', () => {
  it('counts days in a row, ending today or yesterday', () => {
    const today = localDate(now);
    const s = { ...emptyProgress(), days: { [addDays(today, -1)]: { answers: 2, correct: 1 }, [addDays(today, -2)]: { answers: 1, correct: 1 }, [addDays(today, -4)]: { answers: 1, correct: 1 } } };
    expect(dayStreak(s, today)).toBe(2);
    expect(dayStreak(emptyProgress(), today)).toBe(0);
  });
});
