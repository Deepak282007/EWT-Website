# Design review and acceptance checklist

Project: EWT TCET, The Open Book. Scope: current product as of 27 Dec 2026, combining the 26 Dec asset audit, the 27 Dec layout diagnosis, and verified fixes from the redesign. Sources checked: `PRD.md`, `DESIGN.md`, `COPY-AUDIT.md`, `QA-REPORT.md`, `ewt_assets/epiphany/IMAGE-MANIFEST.md`, `ewt_assets/instagram/INSTAGRAM-AUDIT.md`, and direct inspection of `public/images/` and `ewt_assets/instagram/`.

## 1. Asset and content blockers from the visual audit

Four blocking asset errors were discovered on disk during the 26 Dec review:

1. Blank hero texture. `public/images/p03_x2708.webp` and the first `public/images/hero.webp` were blank torn-edge paper textures on black cutouts, not field photos. Swap to a cropped editorial frame from `public/images/p30_x2815.webp` or `p30_x2814.webp` with clean headroom and zero bisected faces.
2. Broken magazine cover. `public/images/epiphany_cover.png` and `ewt_assets/epiphany/epiphany_8_1_cover.png` were 1.13 MB blank cream exports with a vertical grey-green smudge. Re-render page 1 directly from `EWT_Epiphany_8.1_web.pdf`.
3. Mislabelled photo of minors. `IMAGE-MANIFEST.md` listed `public/images/p28_x2806.webp` under President's Desk, but visual inspection shows school-age students drawing. Block it alongside `p35_x2858.webp`, `p35_x2859.webp`, and `p39_x2888.webp` until written school consent sets `consent_verified = true`.
4. Teaser grid tiles mistaken for missing team cards. `post_Ddu4QWXI3hk.jpg`, `post_Ddu39DnIBNr.jpg`, `post_Ddu3wc8IgLx.jpg`, `post_Ddu3gU4IHiu.jpg`, and `post_Ddu3PDRoYdg.jpg` spell `E`, `W`, `T`, `CORE`, and `REVEAL` on the Instagram grid. Remove any "5 to confirm" slots and scope `/team` to the 16 confirmed roles in `INSTAGRAM-AUDIT.md`.

One factual win surfaced inside `public/images/p34_x2851.webp`. The orientation slide prints "UNIVERSITY OF MUMBAI / DEPT. OF LIFELONG LEARNING & EXTENSION / EWT A PART OF TCET", resolving the earlier affiliation question.

## 2. Layout diagnostics resolved in the redesign

The first build read as a generic cream-and-green template. The redesign fixed these concrete visual defects:

- Triple navigation chrome and scrollbar bug. The first build stacked a fixed 48px `SpineRail` with a horizontal Windows scrollbar under item `11`, a second 12px green strip inside the hero, and a right-edge `ScrollIndex` rail that clipped the `#F3EEE3` band 72px short on the right. The redesign replaces all three with one continuous 12px `#143225` cloth binding seam from `y=0` to the bottom on desktop and a single 56px top masthead.
- Repeated 4-card icon grids. Section 2 and section 3 on `/` stacked identical bordered card grids back-to-back. They are now a 4-row ruled directory (`?path=`) followed by an asymmetric two-column sourced-figure spread (`50 to 100` left, stacked hairline rows right).
- Template font trio and sub-13px pills. `Fraunces`, `Plus Jakarta Sans`, and `IBM Plex Mono` paired with rounded 11px `SourceChip` pills gave way to `Spectral` 400, `Public Sans` 400 and 500, and `Chivo Mono` 400 and 500 at a hard 13px minimum floor, using inline `[p.xx]` marginalia.
- Duplicate closing section. `Layout.tsx` appended `BlankLastPage` underneath `/` even though the home page already ended with the join register. Passing `hideBlankPage` on `/` keeps one closing sheet per route.
- Raw ASCII arrows and missing active state. Directory links previously rendered literal `->` instead of `→`. Header navigation now marks the active route clearly with a brass bottom bar.
- Hero framing. The earlier split hero wrapped `The Open Book` onto three narrow single-word lines above bare drop ceiling. Target a balanced two-line lockup (`The` / `Open Book`) paired with a tightly cropped volunteer photograph free of sliced arms, bisected faces, or dead ceiling space.

## 3. Acceptance criteria across award rubrics

| Rubric | Gate condition |
| --- | --- |
| Awwwards design, 40% | Committed `#143225` cloth, `#F7F3EA` paper, `#EAE3D2` newsprint, `#161B17` ink, `#E5B53D` brass. Sharp 0px media and tables, 2px controls, flat solid surfaces, Polaroid borders cropped off `p46_x2911/2913/2914.webp`, and Canva clipart excluded |
| Awwwards usability, 30% | Initial JS entry <=180 KB gzip (currently 127.36 kB gzip), HTML <=60 KB per route, LCP under 2.0s on 4G, CLS 0 with explicit `width` and `height`, Lighthouse >=95 accessibility and >=90 performance, 0 dead links, 5-field `/join` form with Zod errors, working `.ics` export in `/calendar` |
| Awwwards creativity, 20% | One 750ms cloth cover leaf turn on first load with Skip button and `prefers-reduced-motion` bypass, inline `[p.xx]` marginalia linked to `/epiphany?page=N`, local signature pad on `/passport`, Blank Last Page on inner routes, and an in-character 404 |
| Awwwards content, 10% | Verbatim Epiphany quotes, 16 confirmed core roles, 12 dated drives, 16 tentative calendar rows, `50 to 100 underprivileged children each month` explicitly attributed `[p.3]` as a magazine claim, unverified `100+/170+/50+` stats absent |
| Webby 7 criteria | End-to-end participation loop via chapter stamps, contribution graph, local signature pad, moderated Margin Wall, and 9:16 Chapter Card PNG. Static `snapshot.json` fallback keeps routes populated without a live database |
| Anthem 5 criteria | Plain UGC Lifelong Learning and Extension mandate, page-cited outcomes, static image whitelist enforced in `getSafePublicImage`, browser-persisted admin CMS for durability |
| CSSDA UI, UX, innovation | Equal margins on a 4px spacing grid, high-contrast surfaces, primary tasks complete in three steps or fewer on mobile, zero placeholder copy |

## 4. Route-by-route design specs

All routes share the 56px top masthead, the continuous 12px desktop `#143225` cloth seam, full-bleed ground changes, left-aligned headings, sharp 0px photographs and tables, and a 13px minimum text size.

| Route | Layout and key checks | Typography and interaction |
| --- | --- | --- |
| `/` | Dark `#143225` cover spread, 4-row ruled audience directory, `#EAE3D2` sourced-figure band, 7/5 Bhajan Sandhya feature, dark cloth programme index, single Blank Last Page join register. Nothing from section 2 peeks above the fold at 1440x900 or 390x844 | Hero `h1` `Spectral` 400 `clamp(3.75rem, 8.2vw, 7.25rem)`, line-height `0.94`, tracking `-0.035em`. Balanced two-line wrap. Cover turn 750ms `cubic-bezier(0.2,0,0,1)` with Skip and reduced-motion bypass |
| `/epiphany` | Compact `#143225` opener, `#EAE3D2` 50-page in-site WebP flip reader with `ArrowLeft` and `ArrowRight` support, chapter jump tabs, consent plates on pages 1, 28, 30, 35, 38, and 39, Article-to-drive table cols 1-9 with sticky marginalia rail cols 10-12, selected writings list, 2021 archive link | `Chivo Mono` page markers jump the reader directly. Gated pages and the 13.70 MB master PDF publish after written school consent |
| `/calendar` | 12 dated Epiphany events plus 16 tentative odd-semester rows badged with a 1px `#8E2C23` rectangular `Tentative` stamp. Filter tabs (`All`, `Dated`, `Tentative`, `Recurring`), Agenda and Month grid toggle, 3-field RSVP dialog, `.ics` export with manual details fallback | Fixed-width `Chivo Mono` date column, 52px desktop row height, >=44px mobile tap targets. Dialog closes on `Escape` and restores focus |
| `/passport` | 10-chapter stamp book, odd-semester contribution graph, boarding-pass preview, local `SignaturePad` ("Sign your page"), moderated Margin Wall composer saved locally pending faculty review, and 9:16 Chapter Card PNG export | Honest local status stamps ("On this device", "After faculty review"). No fabricated community notes |
| `/stories` and `/stories/:slug` | Table-of-contents index across 10 highlight chapters instead of a uniform card grid. Detail pages use cols 1-8 reading width (Problem, What we did, What changed) and cols 9-12 marginalia rail linking back to `/epiphany?page=N` | `Spectral` 26px row titles on `/stories`, flat `#EAE3D2` row tint on hover. Consent-gated chapters show neutral archival plates instead of unverified minor photos |
| `/programmes` | Tabs for Vidya Vikas, Ashram Visit, and awareness outreach with Saturday precedent and consent-cleared `@kokonutui/contact-sheet` | Sharp frames, zero captions under photos, provenance inline via `[p.xx]` |
| `/team` | 16 confirmed core roles split into ruled Managers and Leads directory tables plus 5 confirmed faculty entries in typography only. Crop black Polaroid borders from `p46_x2911`, `p46_x2913`, and `p46_x2914` before pairing names | `Public Sans` 14px role column, `Spectral` 22px name, right-aligned `[IG]` source marker |
| `/join` and Blank Last Page | Five-field register form with bottom-border-only inputs: full name, email or phone, interest track, one-Saturday checkbox, optional note. Zod validation under each field, local save, `mailto:tcetewt@gmail.com` handoff | 44-48px input height, `font-size: 16px` minimum to prevent iOS auto-zoom. Confirmation renders only after valid submission |
| `/contact` and `/about` | UGC mandate, Future Scope five pillars from p.47, verbatim quotes from Soumili Das p.28 and Harsh Singh p.42, 4-audience contact routing using `tcetewt@gmail.com` and `@tcet_ewt` | `Spectral` italic 400 reserved strictly for verbatim published pull quotes |
| `/wada` | Holding notice stating that the chapter publishes only with verified school names, dates, and written consent | Plain body copy without self-referential policy jargon |
| `404` | "This page hasn't been written yet. The next chapter needs you." Primary link to `/join` and quiet text link to `/` | Typography-only layout inside `min-h-[70dvh]` |

## 5. Copy rules and verified edits

Interface copy follows plain active voice, sentence case, straight quotes, and specific facts. From `COPY-AUDIT.md` applied on 27 Dec 2026:

| Context | Rejected copy | Shipped copy |
| --- | --- | --- |
| `/epiphany` subtitle | "Compressed from 134.31 MB to 13.7 MB for fast web reading." | "A 50-page web edition of the 2026-27 issue." |
| `/epiphany` archive | Internal Cloudflare 25 MiB cap and pubhtml5 403 notes | "Epiphany 2021. The earlier issue lives on the TCET website." |
| `/join` opener | "Skip login-walled forms and 20-field surveys." | "Five fields. Tell us who you are, how to reach you, and whether you can give one Saturday this semester." |
| Closing sheet | Repeated paragraph plus three promo cards on every route | One quiet line and one link |
| `/programmes` consent | "Photos remain consent-gated until written permission is logged." | "School photographs wait for written consent." |
| Reach stat | "100+ Events, 170+ Volunteers, 50+ Projects" | "50 to 100 underprivileged children each month" with `[p.3]` magazine claim marker |
| Soumili Das quote, p.28 | Marketing blurb summarizing leadership | Verbatim quote from Epiphany 8.1 p.28 with page citation |
| Harsh Singh quote, p.42 | Generic impact tagline | Verbatim quote from Epiphany 8.1 p.42 with page citation |

Verbatim published quotes and the printed article title "Education for All: Not Just a Right, But a Lifeline" on p.24 remain intact because they are primary sources.

## 6. Image exclusions and cleared candidates

### Excluded for consent (`consent_verified = false`)

Keep these out of `snapshot.json`, `VERIFIED_SAFE_IMAGES`, and public bundles until written school consent is recorded:

- `public/images/p28_x2806.webp` (school-age students drawing; mislabelled as president in `IMAGE-MANIFEST.md`)
- `public/images/p35_x2858.webp` (school-age students holding notebooks)
- `public/images/p35_x2859.webp` (school-age students at classroom desks)
- `public/images/p39_x2888.webp` (group photo with school-age students holding Ganesha drawings)
- Remaining uninspected frames from PDF pages `p35`, `p38`, and `p39`

### Excluded for placeholders or broken exports

- PDF p.2 TOC image containing literal "EDITABLE PHOTO PLACEHOLDER" text
- `public/images/epiphany_cover.png` and `ewt_assets/epiphany/epiphany_8_1_cover.png` (blank smudge export)
- `public/images/p03_x2708.webp` and the first blank `public/images/hero.webp` cutout
- `public/images/p36_x2860.webp` (blank smudge artifact reused across p.36-39)

### Excluded Canva clipart and paper layers

- `p31_x2821.webp` (diagonal torn graph paper)
- `p32_x2839.webp` (cartoon boy playing video game)
- `p35_x2854.webp` (cartoon schoolgirl)
- `p37_x2871.webp` (cartoon rakhi; use `p37_x2873.webp` instead)
- `p38_x2875.webp` (off-white paper texture)
- `p39_x2882.webp` (torn peach grid paper)
- `p39_x2884.webp` (cartoon mouse carrying modak)
- `p39_x2886.webp` (cartoon Ganesha)

### Excluded seasonal or non-portrait Instagram files

- Seasonal Christmas avatar variant (replace with clean non-seasonal logo from Epiphany p.1)
- Grid banner tiles `post_Ddu4QWXI3hk.jpg`, `post_Ddu39DnIBNr.jpg`, `post_Ddu3wc8IgLx.jpg`, `post_Ddu3gU4IHiu.jpg`, and `post_Ddu3PDRoYdg.jpg`

### Cleared editorial candidates and size caps

- `p30_x2814.webp` (1092x615) and `p30_x2815.webp` (1210x908) for cropped hero and `/stories` opener
- `p33_x2848.webp` (615x1092) portrait card
- `p34_x2850.webp` (826x347) wide orientation strip, avoid upscaling
- `p34_x2851.webp` (768x1024) University of Mumbai DLLE evidence slide
- `p37_x2873.webp` (486x425) Rakhi Stall, cap width at 480px
- `p40_x2892.webp` (415x381) TSDW Anti-Ragging Week skit, cap width at 420px
- `p41_x2896.webp` (591x368) Bhajan Sandhya at Gateway of India, cap width at 600px
- `p46_x2911.webp`, `p46_x2913.webp`, `p46_x2914.webp` (602x720), crop black borders and white Polaroid bottom strips before pairing confirmed names

## 7. QA status and Instagram WebView checklist

Verified on 27 Dec 2026 in `QA-REPORT.md`:

- `node scripts/qa-smoke.mjs` passed 5 of 5 gates (build, link check, audit, `dist/index.html`, `snapshot.json`), clearing the earlier 26 Dec `repeating-linear-gradient` failure in `src/index.css`
- Initial JS entry measured 424.44 kB raw and 127.36 kB gzip
- Unit tests passed 6 of 6
- Browser sweep across 14 routes at 1280x800 and 320x700 logged 0 console errors, 0 broken images, and 0 horizontal overflow

Still pending on real hardware and CI:

- Lighthouse and axe. Confirm >=95 accessibility, >=90 performance, 100 best practices, and 100 SEO, plus per-route HTML <=60 KB
- Instagram bio target. Point `@tcet_ewt` bio directly to `/join`, replacing `forms.gle/1JvKWdQ3WQ8DFkB9A`
- Dynamic viewport height. Confirm `min-h-[100dvh]` keeps hero headline and CTAs clear of Instagram top and bottom chrome on iOS WebKit and Android WebView
- Safe-area padding. Verify the 4-item mobile bottom bar respects `env(safe-area-inset-bottom)`
- Storage safety. Confirm `localStorage` calls for cover turn, Persona Router, joins, RSVPs, stamps, and Margin Wall drafts sit inside `try/catch`
- Chapter Card export. Verify `await document.fonts.ready` runs before `toPng()` on Mobile Safari and show an inline `` fallback reading "Press and hold image to save" inside WebViews that block blob downloads
- Calendar `.ics` fallback. Provide an inline text summary with date, time, and TCET campus address where blob downloads fail
- Tap targets and input zoom. Verify every control meets 44x44px and every `<input>`, `<select>`, and `<textarea>` renders at 16px minimum
- Scroll containment. Confirm drawers, RSVP dialogs, and footnote sheets set `overscroll-behavior: contain` to avoid accidental pull-to-dismiss
- Self-hosted fonts and hero image. Verify `Spectral`, `Public Sans`, and `Chivo Mono` load with `font-display: swap` and the hero WebP stays <=150 KB with explicit dimensions
- Reader fallback. Confirm `/epiphany` points readers to the article-to-drive index if page images fail to load
- Reduced motion and skip intro. Verify the cover turn offers immediate Skip on frame 1 and stays static under `prefers-reduced-motion: reduce`
