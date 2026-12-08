/**
 * Downloads TDK's Yazım Kılavuzu (https://yazim.tdk.gov.tr) into sources/tdk-yazim-kilavuzu/:
 * the site as served (html/, for opening in a browser) and a plain-text copy of each section
 * (text/, for reading and searching). sources/ is git-ignored: the guide is TDK's text and the
 * repo is public, so only this script is committed. Run: npm run sources:tdk
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const BASE = 'https://yazim.tdk.gov.tr/';
const OUT = path.resolve(import.meta.dirname, '..', 'sources', 'tdk-yazim-kilavuzu');

const seen = new Set<string>();
const queue: string[] = ['index.html'];
const pages: string[] = [];

/** Site-relative links to the guide's own files (pages, scripts, styles, images). */
const linksIn = (text: string, from: string): string[] => {
  const dir = from.includes('/') ? from.slice(0, from.lastIndexOf('/') + 1) : '';
  const out: string[] = [];
  for (const m of text.matchAll(/(?:href|src)\s*=\s*["']([^"'#?]+)(?:\?[^"']*)?["']|["']((?:content|assets)\/[^"'?#\s]+)["']/g)) {
    const raw = m[1] ?? m[2];
    // Skip other sites, and fragments of JS string concatenation ("...html\\" before an escaped quote).
    if (!raw || /^(https?:|mailto:|javascript:|data:)/.test(raw) || /['\\]/.test(raw)) continue;
    const resolved = path.posix.normalize(raw.startsWith('content/') || raw.startsWith('assets/') ? raw : dir + raw);
    if (!resolved.startsWith('..')) out.push(resolved);
  }
  return out;
};

const toText = (html: string) =>
  html
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<br\s*\/?>|<\/(p|li|h\d|div|tr|table)>/gi, '\n')
    .replace(/<\/t[dh]>/gi, '\t')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/­/g, '') // soft hyphens
    .replace(/[ \t]+\n/g, '\n').replace(/[ \t]{2,}/g, ' ').replace(/\n{3,}/g, '\n\n')
    .trim() + '\n';

while (queue.length) {
  const rel = queue.shift()!;
  if (seen.has(rel)) continue;
  seen.add(rel);
  const res = await fetch(BASE + rel);
  // The server answers unknown paths with the home page; don't store those as if they were files.
  if (rel !== 'index.html' && res.headers.get('content-type')?.includes('text/html') && !rel.endsWith('.html')) { console.warn(`  ! ${rel}: not a file`); continue; }
  if (!res.ok) { console.warn(`  ! ${rel}: HTTP ${res.status}`); continue; }
  const buf = Buffer.from(await res.arrayBuffer());
  const file = path.join(OUT, 'html', rel);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, buf);
  if (/\.(html|js|css)$/.test(rel)) {
    const text = buf.toString('utf8');
    for (const link of linksIn(text, rel)) if (!seen.has(link)) queue.push(link);
    if (rel.startsWith('content/') && rel.endsWith('.html')) pages.push(rel);
  }
  console.log(`  ${rel} (${buf.length} B)`);
}

mkdirSync(path.join(OUT, 'text'), { recursive: true });
for (const rel of pages.sort()) {
  const html = readFileSync(path.join(OUT, 'html', rel), 'utf8');
  writeFileSync(path.join(OUT, 'text', path.basename(rel, '.html') + '.txt'), toText(html));
}
writeFileSync(path.join(OUT, 'README.md'), `# TDK Yazım Kılavuzu (local copy)

Downloaded ${new Date().toISOString().slice(0, 10)} from ${BASE} by \`npm run sources:tdk\`. Not in git: TDK's text.
- \`html/\`: the site as served; open \`html/index.html\` in a browser.
- \`text/\`: one plain-text file per section (${pages.length} pages).
`);
console.log(`\n${seen.size} files, ${pages.length} content pages → ${path.relative(process.cwd(), OUT)}`);
