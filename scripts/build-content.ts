/**
 * Validates content/<topic>/ and writes src/data/<topic>.json (never edit that by hand).
 * Run: npm run content:build
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { parse } from '../src/lib/markup.ts';
import { ROOT, TOPICS, readSources } from './lib/content.ts';

/** Sentences each rule should have once the full set is written (a warning below it). */
const TARGET = { temel: 8, ileri: 3 } as const;

let failed = false;
const error = (msg: string) => { failed = true; console.error(`  ✗ ${msg}`); };
const warn = (msg: string) => console.warn(`  ! ${msg}`);

for (const topic of TOPICS) {
  console.log(`\n${topic}`);
  const { rules, units, sentences } = readSources(topic);
  const ruleIds = new Set(rules.map(r => r.id));
  const unitNs = new Set(units.map(u => u.n));

  // Rules
  const seenRule = new Set<string>();
  for (const r of rules) {
    if (seenRule.has(r.id)) error(`rule ${r.id}: duplicate id`);
    seenRule.add(r.id);
    if (!unitNs.has(r.unit)) error(`rule ${r.id}: unknown unit ${r.unit}`);
    for (const c of r.confusers) if (!ruleIds.has(c) || c === r.id) error(`rule ${r.id}: bad confuser ${c}`);
    for (const o of r.overlaps ?? []) {
      if (!ruleIds.has(o) || o === r.id) error(`rule ${r.id}: bad overlap ${o}`);
      if (r.confusers.includes(o)) error(`rule ${r.id}: ${o} is both a confuser and an overlap`);
    }
    for (const ex of [...r.examples, ...(r.pitfall?.examples ?? [])]) {
      try {
        for (const m of parse(ex).marks) if (!ruleIds.has(m.rule)) error(`rule ${r.id} example: unknown rule ${m.rule} in "${ex}"`);
      } catch (e) { error(`rule ${r.id} example: ${(e as Error).message}`); }
    }
  }

  // Sentences
  const ids = new Set<string>();
  const texts = new Set<string>();
  const perRule = new Map<string, { sentences: number; caps: number; traps: number }>(rules.map(r => [r.id, { sentences: 0, caps: 0, traps: 0 }]));
  for (const s of sentences) {
    if (!s.id) { error(`a sentence without an id: "${s.markup}"`); continue; }
    if (ids.has(s.id)) error(`${s.id}: duplicate id`);
    ids.add(s.id);
    if (!ruleIds.has(s.rule)) error(`${s.id}: unknown rule ${s.rule}`);
    let marks;
    try { marks = parse(s.markup).marks; } catch (e) { error(`${s.id}: ${(e as Error).message}`); continue; }
    if (marks.length === 0) error(`${s.id}: no marks`);
    if (!marks.some(m => m.rule === s.rule)) error(`${s.id}: no mark of its own rule ${s.rule}`);
    for (const m of marks) {
      const stat = perRule.get(m.rule);
      if (!stat) { error(`${s.id}: unknown rule ${m.rule} on "${m.text}"`); continue; }
      if (m.cap) stat.caps++; else stat.traps++;
    }
    perRule.get(s.rule) && perRule.get(s.rule)!.sentences++;
    const key = parse(s.markup).tokens.map(t => t.text).join('');
    if (texts.has(key)) error(`${s.id}: duplicate sentence`);
    texts.add(key);
  }

  console.log(`  ${rules.length} rules, ${units.length} units, ${sentences.length} sentences`);
  const rows = rules.filter(r => !r.cardOnly).map(r => {
    const st = perRule.get(r.id)!;
    if (st.sentences < TARGET[r.level]) warn(`${r.id}: ${st.sentences} sentences (target ${TARGET[r.level]})`);
    return `${r.id.padEnd(4)} ${String(st.sentences).padStart(3)} sentences  ${String(st.caps).padStart(3)} capitals  ${String(st.traps).padStart(3)} traps`;
  });
  if (sentences.length) console.log(rows.map(r => `    ${r}`).join('\n'));

  if (failed) { console.error('\nNot written: fix the errors above.'); process.exit(1); }
  const out = path.join(ROOT, 'src', 'data', `${topic}.json`);
  mkdirSync(path.dirname(out), { recursive: true });
  writeFileSync(out, JSON.stringify({ rules, units, sentences }, null, 1) + '\n');
  console.log(`  → ${path.relative(ROOT, out)}`);
}
