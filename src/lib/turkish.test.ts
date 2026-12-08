import { describe, expect, it } from 'vitest';
import { flipFirst, isCapitalized, isLowercased, same, upperFirst } from './turkish.ts';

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
