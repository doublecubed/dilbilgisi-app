/** A rule id, in TDK's own numbering on "Büyük Harflerin Kullanıldığı Yerler": "A1", "C14", "Ç", "D". */
export type RuleId = string;

export type RuleLevel = 'temel' | 'ileri';

/**
 * One rule of a topic (content/<topic>/rules.json). Examples and pitfall examples are sentence
 * markup (src/lib/markup.ts): `{Word|rule}` a required capital, `[word|rule]` a correct lowercase
 * that students tend to capitalize.
 */
export interface Rule {
  id: RuleId;
  /** The unit of the path it's taught in (1-based). */
  unit: number;
  level: RuleLevel;
  /** At most ~4 words: shown as an answer option and on the matching board. */
  short: string;
  /** The rule in one sentence. */
  title: string;
  /** 1–3 sentences, student level, in our own words. */
  explanation: string;
  examples: string[];
  /** TDK's "Uyarı" for this rule: the exception, which becomes trap words in the sentences. */
  pitfall?: { text: string; examples: string[] };
  /** Rules students mix this one up with: the preferred wrong options in "Neden büyük?". */
  confusers: RuleId[];
  /**
   * Rules that can also be true of this rule's words (a quoted sentence also starts a sentence, so
   * A1 is true of an A2 word). Never offered as wrong options in "Neden büyük?".
   */
  overlaps?: RuleId[];
  /** Taught on its rule card only; no practice sentences (signs, headings, captions). */
  cardOnly?: boolean;
}

export interface Unit {
  n: number;
  title: string;
  /** One line under the title on the path. */
  subtitle: string;
}

/** A practice sentence, written once in its correct form, in markup. */
export interface Sentence {
  id: string;
  /** The rule it was written for; its marks may include other rules too. */
  rule: RuleId;
  markup: string;
}

export interface TopicContent {
  rules: Rule[];
  units: Unit[];
  sentences: Sentence[];
}

export interface TopicInfo {
  id: string;
  name: string;
  /** One line on the home screen. */
  blurb: string;
  status: 'active' | 'soon';
}
