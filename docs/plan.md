# Dilbilgisi Uygulaması: Plan

Status: approved direction, 2026-12-09. The decisions are in §9.

## 1. What we're building

A web app where 8th graders in Turkey practise the dilbilgisi topics of LGS Türkçe, one topic (konu) at a time, with short Duolingo-style exercises. It's for internal use: no app stores, no accounts, no backend. Quick and dirty is fine, but **the content must be correct**, because students learn from it.

**Sprint 1:** one topic, *Büyük harflerin kullanıldığı yerler*, played end to end. Its structure should take topic 2 (e.g. *Noktalama işaretleri*, *Fiilimsiler*) without a rewrite.

### Out of scope (for now)
Accounts, sync across devices, teacher dashboards, native apps, LLM calls at runtime, typed answers.

## 2. What we take from `deyimler-atasozleri-app` (read-only reference)

| Take | Leave |
|---|---|
| Stack: React 19, Vite, TypeScript, Tailwind v4 (npm), react-router, Vitest | Firebase/backend plans, the Phase roadmap |
| Visual language: palette, Plus Jakarta Sans, Material Symbols, session screen (progress bar, "Kontrol et", feedback sheet) | The 13k-entry dictionary pipeline, TDK dataset scripts |
| Patterns: pure-function `services/` + tests, `localStorage` progress, content as generated JSON, "empty selection → visible notice, never silent fallback" | Spaced-repetition per item (too heavy for a rule-based topic; see §6) |
| Exercise ideas: Öğren card, feedback that explains *both* the right and the picked answer, Eşleştirme board, Hız turu, Kartlar | Learning stages across 13k items, Defterim, themes |
| Working style: docs in `docs/`, a `CLAUDE.md` map, commit per working step | The heavier doc set (vision/migration docs) |

Code is ported by copying into this repo and simplifying. Nothing is written to the reference repo.

## 3. The content model (the core of the design)

Grammar topics don't come with a dataset, so we author one. Two kinds of content per topic:

### 3.1 Rules (kurallar)
One record per rule from the TDK Yazım Kılavuzu, *Büyük Harflerin Kullanıldığı Yerler*:

```ts
interface Rule {
  id: string;            // "yer-adlari"
  unit: number;          // which unit of the path it belongs to (§5)
  title: string;         // "Yer adları büyük harfle başlar."
  explanation: string;   // short, student-level
  examples: string[];    // 3–5, the capitals highlighted in the UI
  pitfalls?: string[];   // "Yön adı yer adının parçası değilse küçük: kuzeyden esen rüzgâr"
}
```

The rule list follows TDK's page *Büyük Harflerin Kullanıldığı Yerler* (https://tdk.gov.tr/icerik/yazim-kurallari/buyuk-harflerin-kullanildigi-yerler/, read 2026-12-09), keeping TDK's own numbering (A–F, C1–C26) so every rule in the app can be traced back. Explanations are written in our own words at student level; TDK's text isn't copied into the app. ⚠ = a trap (an exception TDK states with "Uyarı"), which becomes `[]` words in the sentences. *ileri* = tagged advanced, practised less.

**A. Cümle başları**
- A1 Cümle büyük harfle başlar.
- A2 Tırnak veya yay ayraç içindeki cümleler büyük harfle başlar.
- A3 İki noktadan sonra gelen cümle büyük harfle başlar. ⚠ Cümle ya da özel ad olmayan bir sıralama gelirse küçük.
- A4 *ileri* ⚠ İki çizgi arasındaki açıklama cümlesi küçük başlar.
- A5 *ileri* ⚠ Rakamla başlayan cümlede rakamdan sonraki kelime (özel ad değilse) küçük: *2007 yılında…*
- A6 *ileri* Örnek kelimelerle başlayan cümlenin ilk harfi büyük.

**B. Dizeler**
- B1 Dizeler büyük harfle başlar.

**C. Özel adlar**
- C1 Kişi adları, soyadları ve takma adlar.
- C2 Kişi adından önce/sonra gelen unvan, saygı sözü, rütbe, lakap (*Kaymakam Erol Bey, Mimar Sinan, Deli Petro*); lakap olarak kullanılan akrabalık adı (*Dayı Kemal, Gül Baba*). ⚠ Akrabalık adları küçük: *Ayşe teyzem, Tülay ablam*.
- C3 Cümle içinde özel adın yerine kullanılan makam/unvan: *Heyeti Vali dün kabul etti.*
- C4 Saygı sözünden sonra gelen makam sözleri (*Sayın Bakan*), mektup ve resmî yazı hitapları (*Sevgili Kardeşim,*).
- C5 Hayvanlara verilen özel adlar.
- C6 Millet, boy, oymak adları.
- C7 Dil ve lehçe adları.
- C8 Devlet adları.
- C9 Din ve mezhep adları, mensupları.
- C10 Din ve mitolojiyle ilgili özel adlar. ⚠ *tanrı, allah, ilah* özel ad değilse küçük: *Eski Yunan tanrıları*.
- C11 Gezegen ve yıldız adları. ⚠ *dünya, güneş, ay* gök cismi anlamı dışında küçük.
- C12 *Doğu / Batı* düşünce, yaşam tarzı, siyaset anlamında büyük (*Batı medeniyeti*). ⚠ Yön bildirince küçük: *Bursa'nın doğusu*.
- C13 Yer adları (kıta, bölge, il, ilçe, köy, semt).
- C14 Yer adında tür bildiren ikinci isim (*Van Gölü, Ağrı Dağı, Çanakkale Boğazı*). ⚠ Özel adın parçası olmayan *il, ilçe, köy…* küçük: *Konya ili, Taflan köyü*.
- C15 Mahalle, meydan, bulvar, cadde, sokak adlarındaki bu kelimeler (*Nene Hatun Caddesi*).
- C16 Yapı adlarının bütün kelimeleri (*Dolmabahçe Sarayı, Galata Köprüsü*).
- C17 *ileri* Kısaltmalı söyleyişte yer adı (*Boğaz'dan, Köşk'e*).
- C18 Kurum, kuruluş, kurul adlarının her kelimesi.
- C19 Kanun, tüzük, yönetmelik, yönerge, genelge adlarının her kelimesi.
- C20 *ileri* Kurum/belge sözleri tek başına, asıl kurum/belge kastedildiğinde büyük (*…sayılı Kanun*).
- C21 Kitap, dergi, gazete, sanat eseri adlarının her kelimesi. ⚠ Ada dahil olmayan *gazete, dergi, tablo* küçük (*Milliyet gazetesi*). ⚠ *ve, ile, ya, veya, yahut, ki, da/de, mı/mi* küçük (*Suç ve Ceza*).
- C22 Bayram, anma ve kutlama günleri.
- C23 *ileri* Kurultay, şölen, çalıştay vb. toplantı adlarının her kelimesi.
- C24 Tarihî olay, çağ, dönem adları.
- C25 Özel adlardan türeyen kelimeler (*Türkçülük, Avrupalı, Konyalı*). ⚠ Yeni anlam kazanan özel adlar (*acem, hicaz, amper*), para birimleri (*lira, dolar, avro*), müzik makam/tür adları küçük; özel adın yerine kullanılan *o* zamiri büyük yazılmaz.
- C26 Özel adla kurulan birleşik kelimelerde yalnızca özel ad büyük (*Antep fıstığı, Van kedisi, İngiliz anahtarı*).

**Ç. Tarihler:** belirli bir tarih bildiren ay ve gün adları büyük (*29 Mayıs 1453 Salı*). ⚠ Belirli tarih bildirmiyorsa küçük (*eylülün ikinci haftası, perşembe günleri*).

**D–F (*ileri*, rule cards and a few E2/E4 items only):** D tabela ve levha yazıları (*Giriş, Vezne*); E başlıklar (ana başlık tamamı, alt başlık ilk harfleri); F resim/tablo altı açıklamaları.

Not on this page: **kısaltmalar** (TDK covers them in a separate section; they come later with *Yazım kuralları* or are left out). My earlier draft had two mistakes that this page corrects: akrabalık adları stay lowercase (*Ayşe teyze*), and the unit after a nation's name in a currency stays lowercase (*Türk lirası*, rule C25/C26).

That makes 37 rules: 28 core and 9 *ileri* (A4, A5, A6, C17, C20, C23, D, E, F).

### 3.2 Annotated sentences: one source, every exercise

Each sentence is written once in its **correct** form, with markup that says *why* each capital is there and *which lowercase words are traps*:

```
{Cumhuriyet|cumle-basi}, 29 {Ekim|tarih} 1923'te {Ankara|yer-adlari}'da ilan edildi.
Her yıl [ekim|tarih] ayında [güneş|gok-cisimleri] erken batar.
```

- `{Word|rule}`: capitalized because of `rule`.
- `[word|rule]`: correctly lowercase, but students are likely to capitalize it; `rule` explains why not.

All exercises are generated from these, so writing correct sentences is the only real authoring work:

- **An error version** = flip the case of one `{}` or `[]` word (Turkish-aware: i↔İ, ı↔I; only the first letter, so *Ankara'da → ankara'da*).
- **The explanation** = the flipped word's rule.
- Since only annotated words are flipped, every distractor is a *plausible* mistake, never a random one.

Format on disk: one `sentences.csv` per topic (columns `id, sentence, note`) so the user can review it in a spreadsheet, plus `rules.json`. A small build script validates them (every rule id exists, braces balanced, each rule has ≥ N sentences, every `{}` word really starts with a capital) and emits the app's JSON. Size target for sprint 1: **~12 sentences per core rule, ~4 per *ileri* rule ≈ 320 sentences**, weighted toward the trap-rich rules (C2, C10, C11, C12, C14, C21, C25, C26, Ç).

### 3.3 Who writes the content (§9, D2)
Claude drafts the sentences in-session from the TDK rule text, the build script checks the format, and **the user reviews every sentence** in the CSV (`karar` column: empty = ok, `sil`, `düzelt`), as in the reference project's pilot reviews. Using real LGS / textbook questions as seeds is a bonus if the user has them.

## 4. Exercise types

No typed answers: everything is tap/choose, which works on phones and keeps checking unambiguous.

| # | Name (UI) | What the student does | Built from |
|---|---|---|---|
| E1 | **Kural kartı** (Öğren) | Reads a rule with highlighted examples, then "Anladım" | Rule |
| E2 | **Doğru mu, yanlış mı?** | One sentence: is the capitalization right? | Sentence, flipped or not |
| E3 | **Hatayı bul** | Taps the wrongly written word in a sentence | Sentence with one flip |
| E4 | **Neden büyük?** | A highlighted capital word; picks its rule from 4 | `{}` word, rule + 3 confusable rules |
| E5 | **Büyük mü, küçük mü?** | A word shown in a neutral slot within the sentence; picks Büyük / küçük | `{}` or `[]` word |
| E6 | **LGS sorusu** | "Aşağıdaki cümlelerin hangisinde büyük harflerin kullanımıyla ilgili bir yanlışlık yapılmıştır?" A–D; also the "yapılmamıştır" form | 4 sentences, 1 (or 3) flipped |
| E7 | **Eşleştir** | Match 4 example words to 4 rules | `{}` words of 4 different rules |
| E8 | **Hız turu** | 60 s of E5, as many as possible (like the reference's speed round) | Same as E5 |
| E9 | **Kartlar** | Flashcards: example on the front, rule on the back; "biliyordum / bilmiyordum" | Rule + sentences |

Feedback after every answer shows the correct sentence and the rule (and for E4/E7, the rule the student picked, so they see the difference: the reference app's best feature).

Sprint 1 scope (§9, D3): E1–E7 in the regular sessions; E8 and E9 only if time allows (they reuse the same generators, so they're cheap).

## 5. Screens and flow

```
Ana sayfa (konular)
 └─ Konu: Büyük Harfler
     ├─ Yol (path): Ünite 1 … Ünite 7, then "Karma tekrar" and "LGS denemesi"
     │    each unit = Kural kartları (new rules) → ~10 mixed questions → sonuç
     ├─ Kurallar   (list of rules; the rule reader: arrows/swipe on top to read on, "Bu kuralı çalış" at the bottom to practise that rule)
     ├─ Pratik     (Hatalarım · Zayıf kurallar · Hız turu · Kartlar · LGS denemesi)
     └─ İlerleme   (per-rule accuracy)
```

Suggested units (3–6 rules each; *ileri* rules sit at the end of their unit):
1. **Cümle ve dize başı:** A1–A6, B1, C4 (hitaplar)
2. **Kişiler:** C1, C2, C3, C5
3. **Millet, dil, devlet, din:** C6, C7, C8, C9, C10
4. **Yerler ve gök cisimleri:** C11, C12, C13, C14, C15, C16, C17
5. **Kurumlar, belgeler, eserler:** C18, C19, C20, C21, C23
6. **Zaman:** C22, C24, Ç
7. **Türemiş ve birleşik kelimeler, yazı düzeni:** C25, C26, D, E, F

The home screen lists all LGS dilbilgisi topics, with only sprint 1's topic active and the rest marked "yakında". Navigation is the unit path above (§9, D4).

## 6. Progress (kept simple)

`localStorage`, one key per app version, per topic:
- **Per rule:** attempts, correct, a recent-answer window → accuracy and a mastery level (e.g. "öğrenildi" after 80% of the last 10 with at least 5 answers).
- **Per sentence:** last answer wrong → it's in "Hatalarım" until answered right.
- **Units:** done when every question was answered once; unlocking is sequential but never hard-blocks (a student can open any unit).
- Daily activity count for a simple streak.

No per-item spaced repetition: there are 37 rules, not 13k items, and "weakest rules first" does the job. Mixed sessions draw ~70% from the unit's rules, ~30% from earlier weak rules.

## 7. Technical shape

```
dilbilgisi-app/
  CLAUDE.md                 map + constraints
  docs/plan.md, docs/implementation_plan.md
  content/buyuk-harf/       rules.json, sentences.csv   (sources, hand-reviewed)
  scripts/build-content.ts  validate + emit src/data/*.json
  src/
    data/                   generated, never hand-edited
    lib/turkish.ts          tr-TR case helpers, tokenizer (apostrophes, punctuation)
    lib/markup.ts           parse {Word|rule} / [word|rule]
    services/exercises.ts   one generator per exercise type (pure, tested)
    services/sessions.ts    builds a unit session / LGS test / speed deck
    services/progress.ts    per-rule + per-sentence progress (pure, tested)
    topics/registry.ts      topic list: id, name, status, its rules/sentences
    components/             Home, Topic, Session, exercise views, Result…
```

Testing: Vitest on `turkish.ts`, `markup.ts`, the generators (a flipped sentence always differs from the original in exactly one word; options are unique; the right answer is always among them) and `progress.ts`, plus a content check run by the build script. Manual browser play-through at the end of the sprint.

## 8. Sprint 1 milestones (detailed in the implementation plan, next)

1. **Scaffold:** Vite app, Tailwind theme ported, routing, git init, `CLAUDE.md`.
2. **Rules:** `rules.json` written from the TDK list in §3.1; user approves the wording, the *ileri* tags and the units.
3. **Engine:** Turkish case helpers, markup parser, content build script, exercise generators with tests.
4. **Sentences:** pilot of ~3 rules × 12 sentences → user review → adjust → the full set → user review.
5. **UI:** home, topic page, session screen with all sprint exercise types, results, rules list.
6. **Progress:** per-rule stats, Hatalarım, unit completion.
7. **Play-through and fixes.**

Steps 3 and 4 can run in parallel: the engine can be built against the pilot sentences.

## 9. Decisions (user, 2026-12-09)

- **D1, rule scope:** all TDK rules, the marginal ones tagged *ileri*; practice is weighted toward the common, trap-rich rules. The list in §3.1 now follows TDK's page (2026-12-09); its *ileri* tags and the units are approved in milestone 2.
- **D2, content:** Claude drafts the sentences from TDK's rule text; the user reviews **every** sentence in the CSV. A pilot (~3 rules × 12) comes first.
- **D3, exercises:** E1–E7 are sprint 1 scope; E8 (Hız turu) and E9 (Kartlar) only if time allows.
- **D4, navigation:** a Duolingo-style path of units plus the free practice modes (§5).
- **D5, look:** the reference app's look (green/gold palette, Plus Jakarta Sans, the same session screen).
