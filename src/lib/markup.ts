import { flipFirst, isCapitalized, isLowercased } from './turkish.ts';

/**
 * Sentence markup (docs/plan.md §3.2, docs/implementation_plan.md S3.2).
 *
 *   {Word|C13}          a capital required by rule C13 (flippable)
 *   [word|C14]          a correct lowercase that's a trap under C14 (flippable)
 *   {Suç ve Ceza|C21}   a group: one mark per word, same rule; capitalized words are capitals,
 *                       lowercase ones ("ve") traps. Words not starting with a letter stay plain.
 *
 * Everything else is plain text and is never flipped. Suffixes after an apostrophe go outside the
 * braces: {Ankara|C13}'da.
 */

export interface Mark {
  kind: 'mark';
  text: string;
  rule: string;
  /** true: a required capital; false: a trap, correctly lowercase. */
  cap: boolean;
  /** Position among the sentence's marks. */
  index: number;
}
export type Token = { kind: 'text'; text: string } | Mark;

export interface Parsed {
  tokens: Token[];
  marks: Mark[];
}

export class MarkupError extends Error {}

export const parse = (markup: string): Parsed => {
  const tokens: Token[] = [];
  const marks: Mark[] = [];
  let text = '';
  const flushText = () => { if (text) { tokens.push({ kind: 'text', text }); text = ''; } };

  for (let i = 0; i < markup.length; i++) {
    const c = markup[i];
    if (c === '}' || c === ']') throw new MarkupError(`Unexpected "${c}" at ${i} in: ${markup}`);
    if (c !== '{' && c !== '[') { text += c; continue; }
    const close = c === '{' ? '}' : ']';
    const end = markup.indexOf(close, i + 1);
    if (end < 0) throw new MarkupError(`Unclosed "${c}" at ${i} in: ${markup}`);
    const inner = markup.slice(i + 1, end);
    if (/[{}[\]]/.test(inner)) throw new MarkupError(`Nested or mismatched brackets at ${i} in: ${markup}`);
    const bar = inner.lastIndexOf('|');
    if (bar < 0) throw new MarkupError(`Missing "|rule" in "${inner}" in: ${markup}`);
    const body = inner.slice(0, bar);
    const rule = inner.slice(bar + 1).trim();
    if (!body.trim() || !rule) throw new MarkupError(`Empty text or rule in "${inner}" in: ${markup}`);
    if (body !== body.trim()) throw new MarkupError(`Space inside the brackets of "${inner}" in: ${markup}`);

    flushText();
    const words = body.split(/(\s+)/);
    const isGroup = words.length > 1;
    words.forEach((w, k) => {
      if (k % 2 === 1 || !isCapitalized(w) && !isLowercased(w)) {
        if (w) tokens.push({ kind: 'text', text: w });
        return;
      }
      const cap = isCapitalized(w);
      if (c === '{' && !cap && (!isGroup || k === 0)) throw new MarkupError(`"{${w}|…}" should start with a capital in: ${markup}`);
      if (c === '[' && cap) throw new MarkupError(`"[${w}|…]" should start with a lowercase letter in: ${markup}`);
      const mark: Mark = { kind: 'mark', text: w, rule, cap, index: marks.length };
      marks.push(mark);
      tokens.push(mark);
    });
    i = end;
  }
  flushText();
  if (/[|]/.test(tokens.filter(t => t.kind === 'text').map(t => t.text).join(''))) {
    throw new MarkupError(`Stray "|" in: ${markup}`);
  }
  return { tokens, marks };
};

/** The plain sentence, with the marks whose index is in `flipped` written the wrong way. */
export const render = (p: Parsed, flipped: ReadonlySet<number> = new Set()): string =>
  p.tokens.map(t => (t.kind === 'mark' && flipped.has(t.index) ? flipFirst(t.text) : t.text)).join('');

/** The plain (correct) sentence. */
export const plain = (markup: string) => render(parse(markup));

export interface Word {
  /** The word as shown, with attached punctuation and suffixes ("Ankara'da,"). */
  text: string;
  /** The mark inside it, if any. */
  mark: Mark | null;
  /** Its parts, so a screen can highlight only the mark: [before, markText, after]. */
  parts: [string, string, string];
}

/**
 * The sentence as space-separated words (for tapping, in "Hatayı bul"), each knowing which mark it
 * holds. `flipped` marks are written the wrong way.
 */
export const words = (p: Parsed, flipped: ReadonlySet<number> = new Set()): Word[] => {
  const out: Word[] = [];
  let cur: { before: string; mark: Mark | null; markText: string; after: string } | null = null;
  const push = () => {
    if (cur && (cur.before || cur.markText || cur.after)) {
      out.push({ text: cur.before + cur.markText + cur.after, mark: cur.mark, parts: [cur.before, cur.markText, cur.after] });
    }
    cur = null;
  };
  const append = (s: string) => {
    if (!cur) cur = { before: '', mark: null, markText: '', after: '' };
    if (cur.mark) cur.after += s; else cur.before += s;
  };
  for (const t of p.tokens) {
    if (t.kind === 'mark') {
      if (cur && (cur as { mark: Mark | null }).mark) push(); // two marks in one word can't happen; be safe
      if (!cur) cur = { before: '', mark: null, markText: '', after: '' };
      cur.mark = t;
      cur.markText = flipped.has(t.index) ? flipFirst(t.text) : t.text;
      continue;
    }
    const pieces = t.text.split(/(\s+)/);
    pieces.forEach((piece, k) => {
      if (k % 2 === 1) push();
      else if (piece) append(piece);
    });
  }
  push();
  return out;
};
