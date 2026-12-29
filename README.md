# The Open Book

This repo builds the public website for the TCET-EWT Students' Chapter, A.Y. 2026-27. The site is a yearbook, drive calendar, magazine reader, and volunteer passport. It builds static and deploys to Cloudflare Pages with no backend required. Admin and member edits persist in browser storage.

## What is in the repo

| File or folder | Contents |
| --- | --- |
| `src/` | React 19 app with Vite, TypeScript strict, Tailwind v4, and React Router |
| `src/lib/local-sync.ts`, `src/lib/local-media.ts` | Browser-only cross-tab sync and IndexedDB media uploads |
| `public/data/snapshot.json` | Committed public content baked into the static site |
| `ewt_assets/epiphany/` | 50-page Epiphany Vol. 8.1 PDF, 85 extracted WebP images, image manifest, page index |
| `ewt_assets/instagram/` | 35 images from `@tcet_ewt`: avatar, 10 highlight covers, 24 posts |
| `scripts/` | `qa-smoke.mjs`, `link-check.mjs`, `audit.mjs` |
| `tests/` | 6 vitest tests |

## Build and run

Install dependencies:
```
npm install
```

Start the dev server:
```
npm run dev
```
The site runs on `http://localhost:5173`.

Build for production:
```
npm run build
```
This runs `tsc -b` then `vite build` and writes `dist/`.

Run the test suite:
```
npm test
```
6 tests pass.

Run all QA gates:
```
node scripts/qa-smoke.mjs
```
The script runs the production build, the link check, the style audit, and checks `dist/index.html` and `public/data/snapshot.json`. All 5 gates pass on `main`.

## Deploy

Deploy to Cloudflare Pages:
```
npx wrangler pages deploy dist --project-name ewt-open-book
```
Or connect the GitHub repo in the Cloudflare Pages dashboard: build command `npm run build`, output directory `dist`.

## Docs

- `ARCHITECTURE.md` routes, data model, and build pipeline
- `PRODUCT.md` what the product is and who it serves
- `PRD.md` requirements and acceptance gates
- `DEPLOY.md` how to deploy the static site
- `DESIGN.md` design system tokens and rules
- `COPY-AUDIT.md`, `QA-REPORT.md`, `DESIGN-REVIEW.md`, `LIBRARY-SWEEP.md`, `FINAL-VISUAL-VERDICT.md`, `VISUAL-DIAGNOSIS.md`, `EWT-WEBSITE-PLAN.md` project records

## Real counts at this commit

- 85 epiphany WebP images, about 4.6 MB: `find ewt_assets/epiphany/images -name '*.webp' | wc -l`
- 35 Instagram images: `find ewt_assets/instagram -name '*.jpg' | wc -l`
- 50 reader pages under `public/epiphany/pages/`
- 12 dated drives and 16 tentative calendar rows: `src/data/snapshot.ts`
- 16 confirmed core roles and 5 faculty: `src/data/snapshot.ts`
