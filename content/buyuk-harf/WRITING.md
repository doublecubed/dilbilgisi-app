# Writing practice sentences (Büyük harfler)

How the sentences in `sentences.csv` are written. The user reviews every sentence; when a review changes the guidelines, update this file.

## Format

`sentences.csv` (UTF-8 with BOM, comma): `id, kural, cumle`.
- `id`: `<rule>-<nn>` in lowercase (`c14-03`, `ç-07`). Never reuse a deleted id.
- `kural`: the rule the sentence was written for.
- `cumle`: the correct sentence in markup:
  - `{Word|C13}`: a capital this rule requires.
  - `[word|C14]`: a correct lowercase that students tend to capitalize (a trap) under this rule.
  - `{Suç ve Ceza|C21}`: a group. Every word gets the rule; lowercase words (*ve*) become traps.
  - Suffixes after an apostrophe go outside: `{Ankara|C13}'da`.

The app writes one marked word the wrong way to make an error, so **only marked words are ever flipped**, and a marked word must be unambiguous: flipping it must be wrong in that sentence, with no reading in which it's right.

## Guidelines

- 8–20 words, topics from a student's life (okul, aile, gezi, kitap, spor, tarih dersi), easy Turkish.
- At least one mark of the sentence's own rule. When the rule has a TDK *Uyarı*, about a third of its sentences carry a trap.
- Mark every word whose capital letter a rule explains, including other rules' (they give the LGS questions and the board variety). The sentence's first word is marked only when it's what's being practised (A1), or when it's a proper noun anyway (then with that noun's rule).
- In a place name, the first part takes C13 and the kind word C14: `{Van|C13} {Gölü|C14}`. Use a group only when the rule covers every word (C8, C16, C18, C19, C21, C22, C23, C24).
- Real places, works, people and dates must be real and spelled as their official names; facts stated must be true (*Ağrı Dağı, ülkemizin en yüksek dağıdır*). No living private persons.
- Avoid anything TDK leaves unclear.
