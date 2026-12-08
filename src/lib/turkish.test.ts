import { describe, expect, it } from 'vitest';
import { flipFirst, isCapitalized, isLowercased, numberPossessive, same, upperFirst } from './turkish.ts';

describe('turkish casing', () => {
  it('flips only the first letter, Turkish style', () => {
    expect(flipFirst('istanbul')).toBe('İstanbul');
    expect(flipFirst('İstanbul')).toBe('istanbul');
    expect(flipFirst('Irmak')).toBe('ırmak');
    expect(flipFirst('ırmak')).toBe('Irmak');
    expect(flipFirst('Ankara')).toBe('ankara');
    expect(flipFirst('çanakkale')).toBe('Çanakkale');
    expect(flipFirst('Ünye')).toBe('ünye');
  });
  it('leaves words that do not start with a letter', () => {
    expect(flipFirst('29')).toBe('29');
    expect(flipFirst('"Kitap')).toBe('"Kitap');
  });
  it('detects case', () => {
    expect(isCapitalized('İzmir')).toBe(true);
    expect(isCapitalized('ılık')).toBe(false);
    expect(isLowercased('ılık')).toBe(true);
    expect(isLowercased('3.')).toBe(false);
  });
  it('compares ignoring case', () => {
    expect(same('İSTANBUL', 'istanbul')).toBe(true);
    expect(same('ISPARTA', 'ısparta')).toBe(true);
    expect(upperFirst('iğdır')).toBe('İğdır');
  });
});

describe('numberPossessive', () => {
  it('follows how the number is read', () => {
    const cases: [number, string][] = [[0, 'ı'], [1, 'i'], [2, 'si'], [3, 'ü'], [6, 'sı'], [9, 'u'], [10, 'u'], [13, 'ü'], [20, 'si'], [25, 'i'], [40, 'ı'], [50, 'si'], [60, 'ı'], [67, 'si'], [80, 'i'], [90, 'ı'], [100, 'ü'], [1000, 'i']];
    for (const [n, s] of cases) expect(`${n}'${numberPossessive(n)}`).toBe(`${n}'${s}`);
  });
});
