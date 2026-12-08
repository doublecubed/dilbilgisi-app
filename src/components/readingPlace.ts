/**
 * Where the student stopped reading rules, per topic: only for "Kaldığın yerden devam et". It's
 * not progress: reading a rule doesn't count as seeing it in a session (the user left this to
 * Claude, 2026-12-09: unit sessions still show their cards as a reminder before the questions).
 */
const key = (topicId: string) => `dilbilgisi_reading_${topicId}`;

export const readingPlace = (topicId: string): string | null => {
  try { return localStorage.getItem(key(topicId)); } catch { return null; }
};

export const saveReadingPlace = (topicId: string, ruleId: string): void => {
  try { localStorage.setItem(key(topicId), ruleId); } catch { /* not saved; nothing breaks */ }
};
