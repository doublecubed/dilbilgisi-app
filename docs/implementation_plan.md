# Implementation Plan: Sprint 1 (Büyük harflerin kullanıldığı yerler)

Written 2026-12-09, from `docs/plan.md` (the what and why; read it first). This file covers the how: the order of steps, the files, the formats, and what "done" means for each step. Every step ends in a working state and a commit.

Reference app: `C:\Workshop\apps\deyimler-atasozleri-app`, **read-only**. "Port" below means copy into this repo and simplify; never write there.

## Current state

- **M1 done (2026-12-09):** Vite + React + Tailwind scaffold, the reference palette, the route shell with placeholder screens, `CLAUDE.md`, git.
- **M2 done except the user's review (2026-12-09):** `src/types.ts`, `content/buyuk-harf/rules.json` (37 rules: 28 temel, 9 ileri; D, E, F `cardOnly`), `units.json` (7 units), `src/topics/registry.ts`. **Waiting on the user:** `content/buyuk-harf/review/rules_review.csv`. S3.1–S3.3 were pulled forward for it: `src/lib/turkish.ts`, `src/lib/markup.ts` (with tests), `scripts/build-content.ts`, `scripts/review-content.ts`.
- **M3 done (2026-12-09):** `src/services/exercises.ts` (generators E2–E7, `outcomes` for progress), `src/services/sessions.ts` (unit, rule, karma tekrar, LGS denemesi, Hatalarım; builders take a `Learner` view of progress), 33 tests passing. The question types are named `TRUE_FALSE, FIND_ERROR, WHY_CAPITAL, UPPER_LOWER, LGS, MATCH`; a session is a list of `Step`s (`LEARN` or a question).
- **M4 pilot written (2026-12-09), waiting on the user:** 36 sentences (C14, C21, Ç) in `content/buyuk-harf/sentences.csv`; review sheet `content/buyuk-harf/review/sentences_review.csv`; guidelines in `content/buyuk-harf/WRITING.md`. The full set (S4.2) waits for the pilot review.
- **M6 done (2026-12-09):** `src/services/progress.ts` (per-rule recent answers and stages yeni/çalışılıyor/zayıf/öğrenildi, Hatalarım, seen cards, finished units, days; key `dilbilgisi_progress_v1`), with tests; wired into App. `outcomes(q, correct, picked)`: a wrong LGS answer debits only the item the student misjudged.
- **M5 done (2026-12-09):** every screen of plan §5 (`src/components/`): Home (week strip, topics), Topic (path of 7 units, practice tiles), Rules, Rule, Progress (with reset), Session (`session/`: LearnCard, QuestionStep for E2–E6, MatchBoard), Result. 40 tests pass; `tsc` clean; `vite build` OK.
- **M7 partly done:** an automated headless-Chrome play-through of units 4 and 6 to the result screen, then the rule, rules and progress pages, on the production build at phone size: no console errors. (The driver is a throwaway script in the session scratchpad, not in the repo.) **Left:** the user plays it; the full content (S4.2).
- **Rule reader (2026-12-09, the user's design):** `/konu/:topic/kural/:rule` is a reader. The top is for reading on: arrows, swipe and the ← → keys flip through all 37 rules in path order, replacing the history entry so back returns to where the reader was opened. A bar with one segment per unit shows the position. The bottom is for practice: "Bu kuralı çalış · N soru" starts `ruleSession` (no rule card first, since the student just read it), and Bitir returns to the same card. Rules without sentences show "Bu kuralın soruları yakında"; D, E, F show "yalnızca okunur". The Kurallar list opens with a "Kuralları oku" card that remembers where reading stopped (`dilbilgisi_reading_<topic>` in localStorage, `src/components/readingPlace.ts`). **Reading doesn't count as seen** (Claude's call, delegated by the user): unit sessions still show the cards as a reminder before their questions. The rule card is one shared component (`RuleCard.tsx`) for the reader and the session.
- **TDK Yazım Kılavuzu check (2026-12-09):** our 37 rules match the guide's *Büyük Harflerin Kullanıldığı Yerler* section rule for rule. Fixes from the comparison: a new `overlaps` field on rules (rules that are also true of the rule's words, e.g. A1 for an A2 word; "Neden büyük?" never offers them as wrong options, and the build rejects a rule listed as both confuser and overlap), new confusers for A1–A6, B1, C3, C4, C7, C9, C17, C20, C25; the all-caps note (DİL VE TARİH-COĞRAFYA FAKÜLTESİ) in the C18 and C21 pitfalls; C19's example Amasya Genelgesi replaced with TDK's Telif Hakkı Yayın ve Satış Yönetmeliği. `rules_review.csv` regenerated (new column `ortusen`).
- **Sources:** `npm run sources:tdk` downloads the whole guide into `sources/tdk-yazim-kilavuzu/` (`html/` as served, `text/` one plain-text file per section). git-ignored: the repo is public and the text is TDK's. For later topics: sections 03, 04, 05, 06, 11 → *Yazım kuralları*; 09 and 14 → *Noktalama*. The grammar topics (fiilimsiler, cümlenin ögeleri, fiilde çatı, cümle türleri, anlatım bozuklukları) aren't in the guide; their source would be the MEB 8th-grade Türkçe book.
- Known, by design: a unit whose rules have no sentences yet shows only its rule cards and isn't marked done. With only the pilot content, LGS questions in unit 4 fall back to Hatayı bul (no other rules' sentences to fill the options).

## Conventions

- Node 24 (runs the TypeScript scripts directly, like the reference). React 19, Vite 6, TypeScript 5.8, Tailwind v4 (npm), react-router 7, Vitest 3, lucide not needed (Material Symbols, as in the reference).
- App code under `src/`; content sources under `content/`; scripts under `scripts/`.
- **Generated files are never hand-edited:** `src/data/*.json` comes from `npm run content:build`.
- Turkish casing always goes through `src/lib/turkish.ts` (`tr-TR` locale), never a bare `toUpperCase()`.
- Run `vite build` from `C:\…`, not `c:\…` (the reference's Windows path-casing quirk).
- One commit per completed milestone (the user's instruction, 2026-12-09), with the milestone in the message (`M3: …`). Steps paused on a user review don't block the commit; the commit message says what's pending.
- The look follows the deyimler app's mockups, saved in `docs/design-reference/` (Main, Ogren, Geribildirim, Eslestirme, Cumle, Tur, Sonuc, Durum, LGS, Kesfet, Madde). The reference app's components implement them; port from those.

---

## Milestone 1: Scaffold

**S1.1 Project setup**
- `git init`; `.gitignore` (node_modules, dist, `.claude/`).
- `package.json` with scripts: `dev`, `build`, `preview`, `test`, `test:watch`, `content:build`, `content:review`.
- `vite.config.ts` (port 3000, react + tailwind plugins, `@` → `src`), `tsconfig.json` (as the reference, minus the Gemini define), `index.html` (`lang="tr"`, Plus Jakarta Sans and Material Symbols links).
- Done: `npm run dev` shows a placeholder page; `npm test` runs (no tests yet); `npm run build` succeeds.

**S1.2 Look and shell**
- Port `index.css` (the `@theme` palette, base layer; drop `museum-gradient`, `gate-gradient`, `card-uniform`).
- Port from `components/ui.tsx`: `Icon`, `PageHeader`, `card`. Write `src/components/ui.tsx`.
- `src/App.tsx` with routes (placeholders for now):

| Route | Screen |
|---|---|
| `/` | `HomeView`: the topic list |
| `/konu/:topicId` | `TopicView`: the unit path + practice modes |
| `/konu/:topicId/kurallar` | `RulesView`: all rules |
| `/konu/:topicId/kural/:ruleId` | `RuleView`: one rule, examples, the student's accuracy |
| `/konu/:topicId/ilerleme` | `ProgressView`: per-rule accuracy |
| `/oturum` | `SessionView` (in-memory session; a fresh load redirects to `/`) |
| `/sonuc` | `ResultView` (in-memory) |

- Light mode only for sprint 1 (the reference's dark variants can be left out of ported classes).
- Done: every route renders a placeholder; the shell looks like the reference app.

**S1.3 `CLAUDE.md`**
- A short map: what the app is, where things live, the never-hand-edit rule for `src/data/`, the Turkish casing rule, the read-only reference repo, "the user makes design decisions; ask with options".

---

## Milestone 2: Rules

**S2.1 Types** (`src/types.ts`)

```ts
type RuleId = string;                 // TDK numbering: "A1", "C14", "Ç", "D"
interface Rule {
  id: RuleId;
  unit: number;                       // 1–7 (plan §5)
  level: 'temel' | 'ileri';
  short: string;                      // ≤ 4 words, for options and boards: "Yer adının türü"
  title: string;                      // one sentence: "Yer adında tür bildiren ikinci isim de büyük başlar."
  explanation: string;                // 1–3 sentences, student level, our own words
  examples: string[];                 // markup (S3.2), 3–5 each
  pitfall?: { text: string; examples: string[] };   // the ⚠ part, if any
  confusers: RuleId[];                // rules students mix this one up with: preferred wrong options in E4
}
interface Unit { n: number; title: string; rules: RuleId[] }
interface Topic { id: string; name: string; status: 'active' | 'soon'; units: Unit[]; rules: Rule[]; sentences: Sentence[] }
```

**S2.2 `content/buyuk-harf/rules.json`**
- All 37 rules of plan §3.1 written out by Claude, from TDK's page, re-read at writing time.
- `content/buyuk-harf/units.json`: the 7 units.
- `src/topics/registry.ts`: Büyük harfler (`active`), plus the other LGS dilbilgisi topics as `soon`: Fiilimsiler, Cümlenin ögeleri, Fiilde çatı, Cümle türleri, Yazım kuralları, Noktalama işaretleri, Anlatım bozuklukları.

**S2.3 User review: rules** ⏸
- The user reads `rules.json` rendered as a table (`npm run content:review -- rules` writes `content/buyuk-harf/review/rules_review.csv`: `id, unit, level, short, title, explanation, examples, pitfall, karar, duzeltme, yorum`).
- Approves wording, *ileri* tags, units, confusers. Claude applies the changes to `rules.json`.
- Done: rules approved; the `RulesView` and `RuleView` screens show them (examples with capitals highlighted, which needs S3.2, so do this step after S3.2 if they run in parallel).

---

## Milestone 3: Engine (pure functions, tested)

**S3.1 `src/lib/turkish.ts`**
- `upperFirst(word)`, `lowerFirst(word)`, `flipFirst(word)`: change only the first letter, `tr-TR` (i↔İ, ı↔I).
- `isCapitalized(word)`.
- `same(a, b)`: compare with `tr-TR` lowercase (from the reference).
- Tests: *istanbul → İstanbul, Irmak → ırmak, Ankara'da → ankara'da, Çanakkale → çanakkale, "29" unchanged*.

**S3.2 `src/lib/markup.ts`**: the sentence format of plan §3.2

Syntax:
- `{Word|C14}`: a capital required by rule C14 (flippable).
- `[word|C14]`: a correct lowercase that's a trap under C14 (flippable).
- `{Suç ve Ceza|C21}`: a group. Each word becomes its own token with the same rule: capitalized words act as `{}`, lowercase ones (*ve*) as `[]`. Saves writing `{Suç|C21} [ve|C21] {Ceza|C21}`.
- Apostrophe suffixes stay inside the word: `{Ankara|C13}'da` is fine (the suffix is plain text after the token).
- Everything else is plain text and never flipped (so the first word of a sentence is only practised when marked `{…|A1}`).

```ts
type Token =
  | { kind: 'text'; text: string }
  | { kind: 'mark'; text: string; rule: RuleId; cap: boolean; index: number };  // index among marks
interface ParsedSentence { tokens: Token[]; marks: Extract<Token, {kind:'mark'}>[] }
parse(markup: string): ParsedSentence;           // throws with a clear message on bad markup
render(p: ParsedSentence, flipped?: Set<number>): string;   // plain sentence, some marks flipped
```
- Tests: round trip (`render(parse(x))` == markup with braces removed); groups; apostrophes; nested/unbalanced braces throw; `{word|…}` whose word isn't capitalized throws; `[Word|…]` capitalized throws; unknown rule ids are checked in the build (S3.3), not here.

**S3.3 Content build** (`scripts/build-content.ts`, `npm run content:build`)
- Reads `content/buyuk-harf/rules.json`, `units.json`, `sentences.csv` (UTF-8 with BOM, comma, the RFC 4180 parser ported from the reference's `scripts/lib/csv.ts`).
- `sentences.csv` columns: `id, kural, cumle` (`cumle` in markup). `kural` = the rule the sentence was written for (a sentence may contain marks of other rules too). The user's decisions don't live here: they go in the review sheets (`content/<topic>/review/*.csv`, written by `content:review`), and Claude applies them to the sources (changed 2026-12-09: one source of truth, no half-applied rows).
- Validates: markup parses; every rule id in a mark exists; every sentence has ≥ 1 mark; every rule has ≥ its target count (temel 8, ileri 3; warning, not an error, until the full set is in); ids are unique; no duplicate sentences.
- Writes `src/data/buyuk-harf.json` (`{ rules, units, sentences: [{ id, rule, markup }] }`) and prints a summary: sentences per rule, marks per rule, `{}` vs `[]` per rule.

**S3.4 Exercise generators** (`src/services/exercises.ts`)

One function per type, each `(topic, input, rng) → Question`. `rng` is injectable so tests are deterministic.

```ts
type Question =
  | { type: 'TRUE_FALSE';   sentence: Sentence; flipped: number | null; rule: RuleId }          // E2
  | { type: 'FIND_ERROR';   sentence: Sentence; flipped: number; rule: RuleId }                  // E3
  | { type: 'WHY_CAPITAL';  sentence: Sentence; mark: number; options: RuleId[]; answer: RuleId } // E4
  | { type: 'UPPER_LOWER';  sentence: Sentence; mark: number; answer: 'upper' | 'lower' }        // E5
  | { type: 'LGS';          variant: 'yanlis' | 'dogru'; items: { sentence: Sentence; flipped: number | null }[]; answer: number } // E6
  | { type: 'MATCH';        pairs: { sentence: Sentence; mark: number; rule: RuleId }[] };       // E7
```
(E1, the rule card, isn't a question; sessions hold `{ type: 'LEARN', rule }` steps.)

Generator rules:
- **E2 Doğru mu, yanlış mı:** 50/50 original or one mark flipped. The mark is preferably of the target rule.
- **E3 Hatayı bul:** one mark flipped; the student taps a word; any word is tappable (tapping a plain word is a wrong answer, not ignored).
- **E4 Neden büyük:** only `{}` marks. Options: the answer + the rule's `confusers` first, then same-unit rules, then any; 4 distinct, shuffled. Never two options that both truly explain the word (a mark has exactly one rule, so this holds by construction).
- **E5 Büyük mü, küçük mü:** any mark; shows the sentence with that word replaced by a slot and two buttons with both spellings (*Ankara'da / ankara'da*); answer is the correct one.
- **E6 LGS sorusu:** 4 sentences from 4 different rules where possible. `yanlis` (the common LGS form, "hangisinde … yanlışlık yapılmıştır?"): exactly one flipped. `dogru` ("… yapılmamıştır?"): three flipped. 70/30 `yanlis`/`dogru`.
- **E7 Eşleştir:** 4 `{}` marks from 4 different rules; board = words (shown in their sentence fragment) ↔ rule `short`s. First-pairing scoring as in the reference's MatchBoard.

Tests (`exercises.test.ts`): for every sentence in the real content, each generator that can apply produces a valid question; a flipped render differs from the original in exactly one word; E4 options are 4 and unique and contain the answer; E6 has exactly 1 (or 3) flipped items and 4 distinct sentences; E7 has 4 distinct rules. Seeded rng: same seed → same question.

**S3.5 Session builder** (`src/services/sessions.ts`)
- `unitSession(topic, unit, progress, rng)`: `LEARN` steps for the unit's rules the student hasn't seen (all of them the first time, ileri ones last), then 12 questions: ~70% the unit's rules, ~30% earlier units' weakest rules (none in unit 1). Type mix per session: E2 ×2, E3 ×3, E4 ×2, E5 ×2, E6 ×2, E7 ×1 (the board last). Never the same sentence twice in a session. ileri rules get at most 2 questions.
- `mixedReview(topic, progress, rng)`: 12 questions from the 5 weakest rules (by accuracy, min. 1 answer; unseen rules excluded).
- `lgsTest(topic, rng)`: 10 E6 questions over all units.
- `mistakesSession(topic, progress, rng)`: one question per sentence in Hatalarım (up to 12), E3 or E2.
- Empty pool → `null`; the caller shows a notice (the reference's "never a silent fallback").
- Tests: counts, no repeats, unit rule share, empty cases.

---

## Milestone 4: Sentences (content)

**S4.1 Pilot** ⏸
- Claude writes 12 sentences each for **C14** (yer adının türü, *Konya ili*), **C21** (eser adları, *ve/ile*, *Milliyet gazetesi*) and **Ç** (ay ve gün adları): 36 sentences in `content/buyuk-harf/sentences.csv`.
- Sentence guidelines (also recorded at the top of the CSV's companion `content/buyuk-harf/WRITING.md`):
  - 8–20 words, school-age topics (okul, aile, gezi, kitap, spor, tarih dersi), Turkish an 8th grader reads easily.
  - At least one mark of the target rule; at least a third of each rule's sentences carry a `[]` trap when the rule has one.
  - 1–3 marks per sentence; other rules' marks are welcome (they give E6 and E7 variety) but must be marked too: **every** word in the sentence whose capitalization a rule governs is marked, except the sentence's first word when it's not under study. (An unmarked proper noun would never be flipped, which is safe, but marking it gives more exercise variety.)
  - Real places, works, institutions and dates are checked to exist and be spelled as their official names (*Türk Dil Kurumu*, *Çalıkuşu*). No real living private persons; historical figures and authors are fine.
  - No sentence whose correctness depends on a rule TDK leaves ambiguous.
- `npm run content:review -- sentences` writes `review/sentences_review.csv` with an extra readonly column showing the rule's title and the marks in plain words, so the user doesn't read raw markup.
- The user reviews all 36. Claude adjusts the guidelines from what the review turned up.

**S4.2 Full set** ⏸
- The remaining rules, unit by unit (units 1–7), ≈ 320 sentences in total (plan §3.2). Each unit's batch goes to the user for review as it's ready, so review and writing overlap; the app is playable with whatever units are approved.
- Done: `content:build` reports no warnings; every rule meets its target.

---

## Milestone 5: UI

Port the reference session screen's structure (`components/GameView.tsx`): top bar (close, progress bar, n/N), the question area, the "Kontrol et" button, and the feedback sheet. Each exercise type is its own small component under `src/components/exercises/`, all sharing the same check/feedback flow.

**S5.1 `SessionView` + E1, E2, E3**
- `LearnCard` (E1): rule `title`, `explanation`, examples with marks highlighted (capital letter in green ink), the pitfall in an orange box. Buttons: "Anladım".
- `TrueFalse` (E2): the sentence large; two buttons "Doğru" / "Yanlış".
- `FindError` (E3): the sentence as tappable word chips (punctuation attached, not tappable); one selection; "Kontrol et".
- Feedback sheet for all types: Doğru!/Bu sefer olmadı; the correct sentence with the relevant word highlighted; the rule's `title`; for a trap (`[]`), the pitfall text.

**S5.2 E4, E5, E6**
- `WhyCapital` (E4): the sentence with the word highlighted; 4 rule `short`s as options; feedback shows the right rule and, if wrong, the picked rule's `title` (the "ikisini ayıralım" pattern).
- `UpperLower` (E5): the sentence with a slot; two big buttons with both spellings.
- `LgsQuestion` (E6): the LGS stem, A–D options with letters (port the lettered option style from the reference); feedback names each flipped word and its rule.

**S5.3 E7 board**
- Port and simplify `components/MatchBoard.tsx`: left column words (with a short fragment of context), right column rule `short`s.

**S5.4 Screens**
- `HomeView`: title, today's streak, topic cards (active one with overall progress, `soon` ones greyed with "Yakında").
- `TopicView`: the unit path (7 nodes in a vertical path; each: title, state *yeni / devam / tamam*, accuracy ring), then a row of practice tiles: Karma tekrar, LGS denemesi, Hatalarım (count), Kurallar, İlerleme. Units never hard-lock: the next unit is highlighted, the rest are openable.
- `RulesView` / `RuleView`: the list grouped by unit (ileri tagged); the rule page with examples, pitfall, accuracy, and "Bu kuralı çalış" (a 8-question session on that rule).
- `ResultView`: score, rules that went well / need work, "Hatalarımı tekrar et" if any, "Devam".
- `ProgressView`: per-rule accuracy bars, grouped by unit.

Done for M5: every exercise type playable with the pilot content; no console errors.

---

## Milestone 6: Progress

**S6.1 `src/services/progress.ts`** (pure, tested; App holds state and saves)

```ts
interface ProgressState {
  version: 1;
  topics: Record<string, {
    rules: Record<RuleId, { recent: boolean[]; attempts: number; correct: number; last: number }>;  // recent: last 10
    seenRules: Record<RuleId, number>;          // LEARN card shown (epoch ms)
    mistakes: Record<string, number>;           // sentence id → when it was missed
    units: Record<number, { done: number }>;    // completed once (epoch ms)
  }>;
  days: Record<string, { answers: number; correct: number }>;   // local YYYY-MM-DD
}
```
- `localStorage` key `dilbilgisi_progress_v1`; unreadable → empty state, never throws (as the reference's `loadProgress`).
- `recordAnswer(state, topicId, ruleIds, sentenceId, correct, now)`: one answer can touch several rules (E6, E7). The rule credited is the flipped/asked word's rule; in E6 every flipped item's rule; a wrong E6 answer debits the rule of the flipped item the student missed.
- Wrong → sentence into `mistakes`; right on that sentence → out.
- Mastery: `accuracy(recent)`; *öğrenildi* when `recent.length ≥ 5` and ≥ 80% right; *zayıf* when < 60%.
- `dayStreak` ported from the reference.
- Tests for all of the above.

**S6.2 Wire up**
- SessionView reports each answer; unit completion on finishing a unit session; TopicView/ProgressView/HomeView read the state.
- Settings: only a "İlerlemeyi sıfırla" button (with confirm) on ProgressView.

---

## Milestone 7: Play-through and fixes

- `npm test`, `tsc --noEmit`, `npm run build` + `npm run preview`.
- Play every session kind to its result screen in a browser (the `run` skill or a small headless-Chrome script in the scratchpad), on a phone-sized viewport too.
- The user plays it; fixes from their notes.
- Update this file's "Current state" and `CLAUDE.md`.

---

## Order and parallelism

```
S1.1 → S1.2 → S1.3
            ↘ S2.1 → S2.2 → S2.3 ⏸ (user)
            ↘ S3.1 → S3.2 → S3.3 → S3.4 → S3.5
                         ↘ S4.1 ⏸ (user) → S4.2 ⏸ (user, per unit)
S3.5 + S4.1 → S5.1 → S5.2 → S5.3 → S5.4 → S6.1 → S6.2 → M7
```

⏸ = waits on the user's review. While a review is pending, work continues on the engine and UI against the pilot content, so the user's review time is never on the critical path.

## Risks

| Risk | Mitigation |
|---|---|
| A sentence is wrong and teaches the wrong rule | Every sentence is user-reviewed; real names checked; TDK page re-read when writing each rule |
| A flipped word is accidentally still correct (e.g. *Dünya / dünya* both valid in context) | Only marked words flip; marks on ambiguous words are not allowed (guideline); the review CSV shows each mark in words so the reviewer sees it |
| An unmarked proper noun makes a "doğru" sentence look odd | It's correct as written, so no false answer is possible; the guideline asks for full marking anyway |
| Generators produce dull repeats on small rules | Per-rule targets in the build; no repeats in a session; E6/E7 combine rules |
| Scope creep (E8, E9, dark mode, topic 2) | Out of sprint 1 unless M7 is done early (plan §9, D3) |
