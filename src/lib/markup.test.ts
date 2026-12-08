import { describe, expect, it } from 'vitest';
import { MarkupError, parse, plain, render, words } from './markup.ts';

describe('parse and render', () => {
  it('reads capitals and traps', () => {
    const p = parse('Her yıl [ekim|Ç] ayında {Ankara|C13}\'ya gideriz.');
    expect(p.marks.map(m => [m.text, m.rule, m.cap])).toEqual([['ekim', 'Ç', false], ['Ankara', 'C13', true]]);
    expect(render(p)).toBe("Her yıl ekim ayında Ankara'ya gideriz.");
    expect(render(p, new Set([0]))).toBe("Her yıl Ekim ayında Ankara'ya gideriz.");
    expect(render(p, new Set([1]))).toBe("Her yıl ekim ayında ankara'ya gideriz.");
  });
  it('expands groups, lowercase words becoming traps', () => {
    const p = parse('{Suç ve Ceza|C21} adlı romanı okudum.');
    expect(p.marks.map(m => [m.text, m.cap])).toEqual([['Suç', true], ['ve', false], ['Ceza', true]]);
    expect(plain('{Suç ve Ceza|C21} adlı romanı okudum.')).toBe('Suç ve Ceza adlı romanı okudum.');
  });
  it('keeps non-letter words of a group plain', () => {
    const p = parse('{Dil ve Tarih-Coğrafya Fakültesi|C18}');
    expect(p.marks.map(m => m.text)).toEqual(['Dil', 've', 'Tarih-Coğrafya', 'Fakültesi']);
  });
  it('rejects bad markup', () => {
    expect(() => parse('{ankara|C13}')).toThrow(MarkupError);
    expect(() => parse('[Ekim|Ç]')).toThrow(MarkupError);
    expect(() => parse('{Ankara|C13')).toThrow(MarkupError);
    expect(() => parse('{Ankara}')).toThrow(MarkupError);
    expect(() => parse('[batı|C12}')).toThrow(MarkupError);
    expect(() => parse('{ve Ceza|C21}')).toThrow(MarkupError);
    expect(() => parse('Ankara|C13')).toThrow(MarkupError);
  });
});

describe('words', () => {
  it('splits into tappable words, each with its mark', () => {
    const p = parse('Dün "{Çalıkuşu|C21}" romanını {Ankara|C13}\'da okudum.');
    const ws = words(p);
    expect(ws.map(w => w.text)).toEqual(['Dün', '"Çalıkuşu"', 'romanını', "Ankara'da", 'okudum.']);
    expect(ws.map(w => w.mark?.text ?? null)).toEqual([null, 'Çalıkuşu', null, 'Ankara', null]);
    expect(ws[1].parts).toEqual(['"', 'Çalıkuşu', '"']);
  });
  it('writes flipped marks the wrong way', () => {
    const p = parse('{Van|C26} [kedisi|C26] çok güzeldir.');
    expect(words(p, new Set([1])).map(w => w.text).join(' ')).toBe('Van Kedisi çok güzeldir.');
  });
  it('splits a group into one word per mark', () => {
    const ws = words(parse('{Suç ve Ceza|C21}, ünlü bir romandır.'));
    expect(ws.map(w => w.text)).toEqual(['Suç', 've', 'Ceza,', 'ünlü', 'bir', 'romandır.']);
  });
});
