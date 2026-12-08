import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { parseCsv } from './csv.ts';
import type { Rule, Sentence, Unit } from '../../src/types.ts';

export const ROOT = path.resolve(import.meta.dirname, '..', '..');
export const TOPICS = ['buyuk-harf'];

/** A topic's hand-written sources (content/<topic>/). sentences.csv: id, kural, cumle (markup). */
export const readSources = (topic: string) => {
  const dir = path.join(ROOT, 'content', topic);
  const rules = JSON.parse(readFileSync(path.join(dir, 'rules.json'), 'utf8')) as Rule[];
  const units = JSON.parse(readFileSync(path.join(dir, 'units.json'), 'utf8')) as Unit[];
  const csvPath = path.join(dir, 'sentences.csv');
  const sentences: Sentence[] = existsSync(csvPath)
    ? parseCsv(readFileSync(csvPath, 'utf8')).map(r => ({ id: r.id.trim(), rule: r.kural.trim(), markup: r.cumle.trim() }))
    : [];
  return { dir, rules, units, sentences };
};
