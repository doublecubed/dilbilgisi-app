/** Minimal RFC 4180 CSV, ported from the deyimler app's scripts/lib/csv.ts. UTF-8 with BOM, comma. */
export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [], field = '', q = false;
  text = text.replace(/^﻿/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') q = false;
      else field += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field); rows.push(row); row = []; field = '';
    } else field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  const [head, ...body] = rows.filter(r => r.some(f => f !== ''));
  if (!head) return [];
  return body.map(r => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])));
}

const cell = (v: string) => (/[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

/** CSV text with a BOM, so Excel reads it as UTF-8. */
export function toCsv(header: string[], rows: Record<string, string>[]): string {
  return '﻿' + [header.map(cell).join(','), ...rows.map(r => header.map(h => cell(r[h] ?? '')).join(','))].join('\r\n') + '\r\n';
}
