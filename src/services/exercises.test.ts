import { describe, expect, it } from 'vitest';
import { render, words } from '../lib/markup.ts';
import { lower } from '../lib/turkish.ts';
import {
  findError, lgs, markOf, match, outcomes, parsed, rightAnswer, ruleOf, seeded, shownFlips, targetsByRule, trueFalse, whyCapital, type Target,
} from './exercises.ts';
import { CONTENT } from './testContent.ts';

const allTargets: Target[] = [...targetsByRule(CONTENT).values()].flat();

describe('content', () => {
  it('has sentences to test with', () => {
    expect(CONTENT.sentences.length).toBeGreaterThan(30);
  });
});

describe('flipping', () => {
  it('changes exactly one word, only in case', () => {
    for (const t of allTargets) {
      const p = parsed(t.sentence);
      const a = words(p).map(w => w.text);
      const b = words(p, new Set([t.mark])).map(w => w.text);
      expect(b.length).toBe(a.length);
      const diff = a.map((w, i) => (w !== b[i] ? i : -1)).filter(i => i >= 0);
      expect(diff.length, t.sentence.markup).toBe(1);
      expect(lower(a[diff[0]])).toBe(lower(b[diff[0]]));
    }
  });
  it('shows the error in Hatayı bul and maybe in Doğru mu yanlış mı', () => {
    const t = allTargets[0];
    const fe = findError(t);
    expect(render(parsed(t.sentence), shownFlips(fe))).not.toBe(render(parsed(t.sentence)));
    const rng = seeded(1);
    const kinds = new Set(Array.from({ length: 20 }, () => (trueFalse(t, rng) as { flipped: boolean }).flipped));
    expect(kinds).toEqual(new Set([true, false]));
  });
});

describe('Neden büyük', () => {
  it('offers four distinct rules including the answer, for every capital', () => {
    const rng = seeded(7);
    for (const t of allTargets.filter(t => markOf(t).cap)) {
      const q = whyCapital(CONTENT, t, rng);
      expect(q).not.toBeNull();
      if (q?.type !== 'WHY_CAPITAL') continue;
      expect(new Set(q.options).size).toBe(4);
      expect(q.options).toContain(ruleOf(t));
      expect(rightAnswer(q)).toBe(ruleOf(t));
    }
  });
  it('is not asked about a trap', () => {
    const trap = allTargets.find(t => !markOf(t).cap)!;
    expect(whyCapital(CONTENT, trap, seeded(1))).toBeNull();
  });
  it('prefers the rule\'s confusers', () => {
    const t = allTargets.find(t => ruleOf(t) === 'C14' && markOf(t).cap)!;
    const q = whyCapital(CONTENT, t, seeded(3));
    if (q?.type !== 'WHY_CAPITAL') throw new Error('no question');
    const confusers = CONTENT.rules.find(r => r.id === 'C14')!.confusers;
    expect(q.options.filter(o => o !== 'C14').sort()).toEqual([...confusers].sort());
  });
  it('never offers a rule that overlaps the answer', () => {
    const rules = CONTENT.rules.map(r => r.id === 'C14' ? { ...r, confusers: ['C13'], overlaps: ['C15', 'C16'] } : r);
    const t = allTargets.find(t => ruleOf(t) === 'C14' && markOf(t).cap)!;
    for (let seed = 1; seed <= 20; seed++) {
      const q = whyCapital({ ...CONTENT, rules }, t, seeded(seed));
      if (q?.type !== 'WHY_CAPITAL') throw new Error('no question');
      expect(q.options).toContain('C14');
      expect(q.options).not.toContain('C15');
      expect(q.options).not.toContain('C16');
    }
  });
});

describe('LGS sorusu', () => {
  const [t] = allTargets.filter(t => t.sentence.rule === 'C14');
  const fill = CONTENT.sentences.filter(s => s.rule !== 'C14').slice(0, 3);
  it('yanlış: exactly one flipped item, which is the answer', () => {
    const q = lgs(t, fill, 'yanlis', seeded(2));
    if (q?.type !== 'LGS') throw new Error('no question');
    expect(q.items.length).toBe(4);
    expect(new Set(q.items.map(i => i.sentence.id)).size).toBe(4);
    expect(q.items.filter(i => i.flipped !== null).length).toBe(1);
    expect(q.items[q.answer].flipped).not.toBeNull();
    expect(outcomes(q, true)).toEqual([{ rule: ruleOf(t), sentenceId: t.sentence.id, correct: true }]);
  });
  it('doğru: three flipped, the answer is the right one', () => {
    const q = lgs(t, fill, 'dogru', seeded(2));
    if (q?.type !== 'LGS') throw new Error('no question');
    expect(q.items.filter(i => i.flipped !== null).length).toBe(3);
    expect(q.items[q.answer].flipped).toBeNull();
    expect(outcomes(q, true).length).toBe(3);
    const wrongPick = q.items.findIndex(i => i.flipped !== null);
    expect(outcomes(q, false, wrongPick)).toEqual([{ rule: ruleOf({ sentence: q.items[wrongPick].sentence, mark: q.items[wrongPick].flipped! }), sentenceId: q.items[wrongPick].sentence.id, correct: false }]);
  });
  it('needs three fillers', () => {
    expect(lgs(t, fill.slice(0, 2), 'yanlis', seeded(1))).toBeNull();
  });
});

describe('Eşleştir', () => {
  it('needs four capitals of four rules', () => {
    const pick = (rule: string) => allTargets.find(t => ruleOf(t) === rule && markOf(t).cap)!;
    const q = match([pick('C14'), pick('C21'), pick('Ç'), pick('C13')], seeded(1));
    expect(q?.type).toBe('MATCH');
    expect(match([pick('C14'), pick('C14'), pick('Ç'), pick('C13')], seeded(1))).toBeNull();
  });
});

describe('seeded', () => {
  it('repeats with the same seed', () => {
    const a = seeded(42), b = seeded(42);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });
});
