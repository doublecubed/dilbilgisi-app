/**
 * Turkish casing. Always tr-TR: i ↔ İ and ı ↔ I. Never call a bare toUpperCase()/toLowerCase()
 * on Turkish text (CLAUDE.md).
 */
const TR = 'tr-TR';

export const upper = (s: string) => s.toLocaleUpperCase(TR);
export const lower = (s: string) => s.toLocaleLowerCase(TR);

const isLetter = (c: string) => /\p{L}/u.test(c);

/** True when the word's first character is an uppercase letter. */
export const isCapitalized = (word: string): boolean => {
  const c = word.charAt(0);
  return isLetter(c) && c !== lower(c);
};

/** True when the word's first character is a lowercase letter. */
export const isLowercased = (word: string): boolean => {
  const c = word.charAt(0);
  return isLetter(c) && c !== upper(c);
};

/** Only the first letter changes: "ankara'da" → "Ankara'da", "ırmak" → "Irmak", "istanbul" → "İstanbul". */
export const upperFirst = (word: string) => upper(word.charAt(0)) + word.slice(1);
export const lowerFirst = (word: string) => lower(word.charAt(0)) + word.slice(1);

/** Swaps the case of the first letter; anything not starting with a letter is returned unchanged. */
export const flipFirst = (word: string) =>
  isCapitalized(word) ? lowerFirst(word) : isLowercased(word) ? upperFirst(word) : word;

/** Equal ignoring case (Turkish rules) and surrounding space. */
export const same = (a: string, b: string) => lower(a.trim()) === lower(b.trim());
