# Dilbilgisi Akademisi

A React 19 + Vite + TypeScript web app where 8th graders in Turkey practise LGS dilbilgisi topics with short Duolingo-style exercises. For internal use: no accounts, no backend, progress in `localStorage`. Sprint 1 covers one topic, *Büyük harflerin kullanıldığı yerler*.

## Read first

- `docs/plan.md`: what we're building and why, the content model, the exercise types, the user's decisions (§9).
- `docs/implementation_plan.md`: the steps, and its **Current state** section (keep it true when you change the project).

## Where things live

| What | Where |
|---|---|
| Content sources (hand-written, user-reviewed) | `content/<topic>/`: `rules.json`, `units.json`, `sentences.csv` |
| Generated app data: **never edit by hand**, run `npm run content:build` | `src/data/*.json` |
| Turkish casing helpers, sentence markup parser | `src/lib/` |
| Exercise generators, sessions, progress (pure functions, with tests) | `src/services/` |
| Topic list | `src/topics/registry.ts` |
| Screens | `src/components/` |
| TDK Yazım Kılavuzu, local copy (git-ignored; `npm run sources:tdk`) | `sources/tdk-yazim-kilavuzu/`: `text/05-…` is the büyük harf section |
| Design mockups (from the deyimler app, the look we follow) | `docs/design-reference/*.dc.html` |

## Constraints

- **Content correctness comes first.** Students learn from it. Every rule follows TDK's *Büyük Harflerin Kullanıldığı Yerler* page; every sentence is reviewed by the user before it counts as done. Don't edit approved sentences without telling the user. In `rules.json`, `confusers` are the preferred wrong options for "Neden büyük?"; `overlaps` are rules also true of the rule's words, never offered as wrong options.
- **Turkish casing** always goes through `src/lib/turkish.ts` (`tr-TR`: i↔İ, ı↔I). Never a bare `toUpperCase()`/`toLowerCase()` on Turkish text.
- **The reference app** `C:\Workshop\apps\deyimler-atasozleri-app` is **read-only**: read and port from it, never write there.
- **The user makes design decisions together with the agent.** Present options with a recommendation and ask; don't settle open questions alone and write them up as decided.
- The user knows Turkish grammar well; trust their corrections.
- Commit after each completed milestone (the user's instruction, 2026-12-09).
- On Windows, run `vite build` from `C:\…`, not `c:\…` (a path-casing quirk can break Vite's HTML step).

## Deployment

GitHub Pages, from `.github/workflows/deploy.yml` on every push to `main` (repo Settings → Pages → Source: GitHub Actions): tests, a build with `BASE_PATH=/<repo>/`, and `404.html` = `index.html` so deep links work. Site: https://doublecubed.github.io/dilbilgisi-app/. All in-app links must go through the router (it carries the base path); never hard-code `/…` URLs in `href`s. Testing a `BASE_PATH` build from Git Bash needs `MSYS_NO_PATHCONV=1`, or Git Bash rewrites the path.

## Commands

```
npm run dev            # http://localhost:3000
npm test               # Vitest
npm run typecheck
npm run build          # into dist/; npm run preview serves it
npm run content:build  # validate content/ and write src/data/
npm run content:review # write review CSVs for the user
npm run sources:tdk    # download TDK's Yazım Kılavuzu into sources/ (git-ignored)
```
