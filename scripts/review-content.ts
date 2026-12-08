/**
 * Writes review sheets for the user (content/<topic>/review/), with markup spelled out in words.
 * The user fills karar (empty = ok, sil, düzelt), duzeltme and yorum; Claude applies them to the
 * sources. Run: npm run content:review -- rules|sentences [rule ids...]
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { parse, render } from '../src/lib/markup.ts';
import type { Rule } from '../src/types.ts';
import { toCsv } from './lib/csv.ts';
import { TOPICS, readSources } from './lib/content.ts';

const [what = 'sentences', ...only] = process.argv.slice(2);

/** "Ankara → büyük (C13 Yer adı) · ekim → küçük (Ç Belirli tarihteki ay, gün)" */
const describeMarks = (markup: string, byId: Map<string, Rule>) =>
  parse(markup).marks
    .map(m => `${m.text} → ${m.cap ? 'büyük' : 'küçük'} (${m.rule} ${byId.get(m.rule)?.short ?? '?'})`)
    .join(' · ');

for (const topic of TOPICS) {
  const { dir, rules, units, sentences } = readSources(topic);
  const byId = new Map(rules.map(r => [r.id, r]));
  const outDir = path.join(dir, 'review');
  mkdirSync(outDir, { recursive: true });
  const unitTitle = new Map(units.map(u => [u.n, u.title]));

  if (what === 'rules') {
    const header = ['id', 'unite', 'duzey', 'kisa_ad', 'kural', 'aciklama', 'ornekler', 'uyari', 'uyari_ornekleri', 'karistirilan', 'ortusen', 'karar', 'duzeltme', 'yorum'];
    const rows = rules.map(r => ({
      id: r.id,
      unite: `${r.unit}. ${unitTitle.get(r.unit)}`,
      duzey: r.level + (r.cardOnly ? ' (yalnız kart)' : ''),
      kisa_ad: r.short,
      kural: r.title,
      aciklama: r.explanation,
      ornekler: r.examples.map(e => `${render(parse(e))}   [${describeMarks(e, byId)}]`).join('\n'),
      uyari: r.pitfall?.text ?? '',
      uyari_ornekleri: (r.pitfall?.examples ?? []).map(e => `${render(parse(e))}   [${describeMarks(e, byId)}]`).join('\n'),
      karistirilan: r.confusers.map(c => `${c} ${byId.get(c)?.short}`).join('; '),
      ortusen: (r.overlaps ?? []).map(c => `${c} ${byId.get(c)?.short}`).join('; '),
    }));
    const out = path.join(outDir, 'rules_review.csv');
    writeFileSync(out, toCsv(header, rows));
    console.log(`${rows.length} rules → ${out}`);
  } else {
    const header = ['id', 'kural', 'kural_adi', 'cumle', 'isaretler', 'karar', 'duzeltme', 'yorum'];
    const rows = sentences
      .filter(s => only.length === 0 || only.includes(s.rule))
      .map(s => ({
        id: s.id,
        kural: s.rule,
        kural_adi: byId.get(s.rule)?.short ?? '?',
        cumle: render(parse(s.markup)),
        isaretler: describeMarks(s.markup, byId),
      }));
    const out = path.join(outDir, `sentences_review${only.length ? '_' + only.join('-') : ''}.csv`);
    writeFileSync(out, toCsv(header, rows));
    console.log(`${rows.length} sentences → ${out}`);
  }
}
