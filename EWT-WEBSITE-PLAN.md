# Plan: EWT TCET, The Open Book

Plan for A.Y. 2026-27 by Harsh Singh, Vice President, TCET-EWT Students' Chapter.

The target is Best Club Website 2026-27. Our benchmark is `https://www.rc.tcetmumbai.in/`, which won Best Club Website in Rotaract District 3141 for 2025-26 at ELIXIR on 11 July 2026. The goal is plain. A visitor should understand what EWT does in five seconds, inspect a real source for every printed claim, read the current magazine inside the site, and sign up in under a minute on a phone.

The Open Book is the product frame. Each academic year is a volume. Each drive is a chapter. Every number carries an inline `[p.xx]` or `[IG]` citation. The final page stays blank so the next semester has room to write itself in.

## What is in the repo

We cleared last year's files from the working tree: `Frontend/` at 14 MB, `ewt-backend-main/` at 42 MB including 41 MB of uploads, and the old `EWT-FINAL-SPEC.md`. They remain in git history, and the new site starts clean.

Two real asset collections live on disk:

- `ewt_assets/instagram/` holds 35 images pulled from `@tcet_ewt` on 26 Dec 2026, covering the avatar, 10 highlight covers, and 24 Core Team reveal posts and reel poster, documented in `INSTAGRAM-AUDIT.md`.
- `ewt_assets/epiphany/` holds the finished 50-page `EWT_Epiphany 8.1.pdf` downloaded from `https://canva.link/61zam0hjcnq6upa`, its 13.70 MB web-compressed copy `EWT_Epiphany_8.1_web.pdf`, the extracted text in `EPIPHANY-TEXT.txt`, 85 WebP images at 4.45 MB in `images/`, `IMAGE-MANIFEST.md`, `EPIPHANY-INDEX.md`, and `EPIPHANY-AUDIT.md`.

## Competitor audit

We audited `rc.tcetmumbai.in` live on 26 Dec 2026 across routes and production bundles. NSS and NCC chapter websites at TCET were not part of that live crawl, so this table records verified findings from Rotaract TCET alone.

Stack and payload of `rc.tcetmumbai.in`: React, Rolldown/Vite, Tailwind v4, Motion, Firebase Auth and Firestore, Express on Render, Cloudinary, and six Heyzine flipbooks. Initial payload totals about 574 KB before images: `index.js` at 220 KB, `motion.js` at 121 KB, `firebase.js` at 108 KB, and `index.css` at 125 KB. Typography uses Montserrat and Poppins over a purple glow aesthetic with glass pill navigation and rounded cards.

What Rotaract TCET gets right:

- Twelve real routes, including `/`, `/about`, `/projects`, `/events`, `/achievement`, `/meet-the-team`, `/avenue`, `/feedback`, `/join`, `/login`, `/club-insight`, and a five-click Behind the Code easter egg.
- Six Heyzine magazines shown with cover art on the home page: Xymphony, Valerie, Ixlipse, F1 More than a Race, Valerie 6.2, and Anantya.
- Forty-eight named 2026-27 core members with roles and portraits, a nine-year president timeline with district rankings, and a detailed awards page.
- A sticky pill header that morphs on scroll and a five-step membership form.

Six gaps we can beat:

| Gap on `rc.tcetmumbai.in` | Verified detail | EWT response |
| --- | --- | --- |
| Empty upcoming events | `/events` renders "More events coming soon! Check back later" | Populated 12 dated drives and 16 tentative rows with RSVP and `.ics` export |
| Uncited impact bullets | "150+ participants, 50+ new memberships" and "40+ primary school students" sit as bare bullets | Inline `[p.xx]`, `[IG]`, `[PDF]`, `[TCET]`, and `[IDX]` markers link to exact sources |
| External magazine dead ends | Six outbound `heyzine.com` links disconnect reading from drives | In-site 50-page flip reader at `/epiphany` paired with an article-to-drive index |
| Passive reading flow | Visitors read, scroll, and fill a long form | Volunteer passport with 10 chapter stamps, local signature pad, Margin Wall, and 9:16 Chapter Card |
| Heavy bundle | About 574 KB of JS and CSS before photos | Initial JS entry measured at 127.36 kB gzip on 27 Dec 2026, clothbound press identity |
| Form friction | `/join` step one of five asks DOB, gender, blood group, and GSuite ID | Five-field join form with Zod validation and direct confirmation |

## Award criteria mapped to shipped work

Live rubrics were checked on 26 Dec 2026 for Awwwards, Webby, Anthem, and CSSDA. Every feature earns its place against a judging test or a real visitor task.

| Criterion | Weight or test | What EWT ships |
| --- | --- | --- |
| Awwwards design | 40%, visual quality and cohesion | Clothbound press palette with `#143225` cloth, `#F7F3EA` paper, `#EAE3D2` newsprint, `#161B17` ink, and `#E5B53D` brass. Spectral, Public Sans, and Chivo Mono. Sharp 0px media and tables, full-bleed ground changes. |
| Awwwards usability | 30%, speed, mobile, accessibility | 127.36 kB gzip entry bundle, six top nav links, populated calendar, skip link, 44px tap targets, five-field join form, `prefers-reduced-motion` support. |
| Awwwards creativity | 20%, original concept | One cover leaf turn on first load with Skip button, continuous 12px desktop cloth seam, inline `[p.xx]` marginalia, Blank Last Page, and in-character 404. |
| Awwwards content | 10%, real material and voice | UGC Lifelong Learning and Extension mandate, 16 confirmed 2026-27 core roles, 50-page Epiphany Vol. 8.1, 12 dated events, verbatim quotes, honest tentative labels. |
| Webby content and structure | Voice and mental model | Volumes, chapters, and footnotes across a six-item top nav and Persona Router using `?path=`. |
| Webby visual design and function | Inclusion and resilience | High-contrast ink on paper, semantic landmarks, static `snapshot.json` fallback so an idle database never blocks rendering. |
| Webby interactivity | Participation | Chapter stamp book, contribution graph, local signature pad, moderated Margin Wall, and downloadable Chapter Card PNG. |
| Anthem concept and impact | Defined need and proof | Structured learning for underprivileged students under UGC extension work, sourced `[p.xx]` citations, consent gate enforced by the static `VERIFIED_SAFE_IMAGES` whitelist. |
| Anthem capacity | Durability after handover | `/admin` console behind admin and faculty roles, static snapshot fallback, public repo credit. |
| CSSDA UI, UX, innovation | Pixel craft and flow | Archival register forms, in-site 50-page flip reader, clear active navigation states, zero dead links. |

Club-website judges score completeness, freshness, visual identity, working forms, mobile polish, and proof of activity. Real 2026-27 material harvested from `@tcet_ewt` and Epiphany Vol. 8.1 backs all six.

## Primary sources and verified facts

### Official Instagram `@tcet_ewt`

Audited live on 26 Dec 2026. Official name is TCET-EWT Students' Chapter, with 811 followers and 92 following. The current bio link points to a login-walled Google Form, which `/join` replaces.

Ten public highlights seed the chapter archive: Impact, TRISHOOL 3.0, KARNIVAL '26, Sojourn '26, Built-it ON, Animal Care, School Visit, TRISHOOL 2.0, Bhajan Sandhya, and Independence day.

Twenty-four recent posts from 25 Sep 2026 form the EWT Core Team 2026-27 reveal plus reel `DdvFQp7IKzp`. Sixteen captions confirm the full 2026-27 core leadership roster, cross-checked against surnames on the TCET page and Epiphany p.45-46:

| Role | Name | Role | Name |
| --- | --- | --- | --- |
| President | Soumili Das | Sponsorship & PR Head | Sneha Chaudhary |
| Vice President | Harsh Singh | Deputy Sponsorship Head | Ansh Nakade |
| Event Head | Vaishnavi Pathak | Cultural Head | Shruti Nale |
| Deputy Event Head | Aryan Gupta | Deputy Cultural Head | Diya Dinesh |
| Technical Head | Daksh Jain | Social Media Head | Rudra Mishra |
| Deputy Technical Head | Shubham Tivarekar | Creative Head | Simran Chauhan |
| Documentation Head | Kirti Yadav | Deputy Creative Head | Naveen Suthar |
| Deputy Documentation Head | Pragya Tripathi | Magazine Head | Bhumi Sodagara |

Five other images from that drop, `Ddu4QWXI3hk`, `Ddu39DnIBNr`, `Ddu3wc8IgLx`, `Ddu3gU4IHiu`, and `Ddu3PDRoYdg`, spell the grid banner `E W T / CORE REVEAL`. They hold letters, not missing team members, so `/team` lists the 16 confirmed roles plus faculty.

### TCET official EWT page

Checked live on 26 Dec 2026. The mandate is UGC Lifelong Learning and Extension, covering structured learning for underprivileged students, skill building, and awareness campaigns including street-children literacy.

Sixteen tentative odd-semester calendar rows appear on the TCET page and carry a Tentative stamp on `/calendar`: Karnival 03 Jul, Orientation 10 Jul, Committee Training or Volunteer Meet 24 Jul, Essay Competition or Educational Workshop 07 Aug, Independence Day 14 Aug, Group Discussion on Social Topics or EFA 04 Sep, Guest Session or Awareness Workshop 11 Sep, Extension Activity 25 Sep, Swachhata Pakhwada 01-15 Sep, First Term Training Programme TBD, Debate 02 Oct, Street Children Literacy or Adolescence Education 09 Oct, Cultural Creativity 23 Oct, plus three recurring programmes spanning 11 Jul to 24-25 Oct covering Vidya Vikas Education, Ashram Visit, and awareness outreach.

TCET hosts `ewt-logo.webp` and `EWT-Activities-1.webp` through `9.webp`, uncaptioned and without consent records; image 10 returns 404. TCET Capture Linktree lists EWT Karnival 03/07/26, EWT Photoshoot 22/09/2025, and EWT Core. An earlier Epiphany 2021 PDF sits at about 31.8 MB on `tcetmumbai.in`, and a 2023 pubhtml5 edition returns 403 on direct requests.

The 2025-26 precedent puts Vidya Vikas on Saturdays, Orphanage Visit on the third Saturday, Old Home Visit on the second Saturday, and campus events around 3:30 to 5:30 PM.

### Epiphany Vol. 8.1

Downloaded from `https://canva.link/61zam0hjcnq6upa` on 26 Dec 2026. Theme is Education Today, Empowerment Tomorrow. The 50-page PDF was edited by Bhumi Sodagara, compressed from 134.31 MB down to 13.70 MB with PyMuPDF for web reading inside the 25 MiB Cloudflare Pages cap.

Actual PDF page map in `EPIPHANY-INDEX.md`: About on p.3, Moments on p.4, administration messages on p.5-7 from Dr. Lochan Jolly, Dr. Nidhi Tiwari, and Mr. Mahesh Biradar, student articles on p.8-27, President's Desk by Soumili Das on p.28-29, events on p.31-41, Manager's POV including Harsh Singh on p.42-44, team pages on p.45-46, Future Scope five pillars on p.47, acknowledgements on p.48, and contact email `tcetewt@gmail.com` on p.49.

Printed TOC page numbers drift from actual PDF pages after p.26, so every citation and deep link uses actual PDF page numbers from `EPIPHANY-INDEX.md`. The page 2 placeholder was removed from the web PDF and replaced with a consent-safe volunteer photo, documented in `PDF-FIX.md`. Six spreads showing school-age children remain gated until written consent is recorded.

Twelve dated 2026-27 events documented in Epiphany p.31-41:

| Date | Event | Detail or partner | Route |
| --- | --- | --- | --- |
| 3 Jul | Karnival | Games, karaoke, stand-up comedy | `/stories/karnival` |
| 13-15 Jul | Membership Drive | Odd-semester recruitment | `/join` |
| 17-18 Jul | Trishool 3.0 | BGMI, Chess, Free Fire, Scribble | `/stories/trishool-3` |
| 24 Jul | Orientation | Dr. Ela Agarkar chief guest; Nidhi Tiwari, Mahesh Biradar | `/stories/orientation` |
| Weekends | School Visits | Vidya Vikas School and Matrubhumi School | `/programmes`, `/stories/school-visits` |
| 7 Aug | Pen & Pixel | Article writing and digital poster making | `/stories/pen-and-pixel` |
| 14 Aug | TSDW Tiranga Rally and Anti-Ragging Week | Campus-wide rally, EWT role play | `/stories/awareness` |
| 21 Aug | Rakhi Stall | TCET Lobby with Seva Vivek, tribal women's rakhis | `/stories/rakhi-stall` |
| Sep | Swachhata Pakhwada | Matrubhumi School, Clean Classroom | `/stories/swachhata-pakhwada` |
| Sep | Save Art Foundation visit | Vidya Vikas School, Ganesha sketching | `/stories/save-art-foundation` |
| 1 Oct | Bhajan Sandhya | Gateway of India, 8 singers, Mumbai University event | `/stories/bhajan-sandhya` |
| Unspecified | EWT community training | St. Francis Institute of Management & Research, Borivali | `/about` |

Confirmed leadership and contact facts from the PDF and orientation slide `p34_x2851.webp`:

- Programme officers are Dr. Nidhi Tiwari and Mr. Mahesh Biradar, with ex-mentor Dr. Ela Agarkar. Dean SSW is Dr. Lochan Jolly and Principal is Dr. B. K. Mishra.
- Affiliation printed on `p34_x2851.webp`: University of Mumbai, Dept. of Lifelong Learning & Extension, EWT a part of TCET.
- Contact details are `tcetewt@gmail.com`, `@tcet_ewt`, and A Block, Thakur Educational Campus, Thakur Village, Kandivali East, Mumbai 400101. The printed motto is Issues, Innovation, Impact.
- Future Scope pillars from p.47 cover educational outreach, community and environment, leadership development, collaboration and impact, and future vision.
- Published claim from p.3: "50 to 100 underprivileged children each month". Show it with `[p.3]` labelled as a magazine claim until an attendance log backs it.

### Publishing red lines

- The Wada five municipal schools from 2017-2020 lack a public paper. Never conflate them with the separate DST-funded Katkari grant in Kambare, Wada, Palghar under PI Dr. Vinitkumar Dongre. `/wada` stays unpublished until names, dates, citations, and written consent arrive.
- `100+ Events / 170+ Volunteers / 50+ Projects` came from an unverified student repo. Never publish them. Print verified counts only: 12 dated drives, 16 tentative calendar rows, 16 confirmed core roles, and 50 magazine pages.
- Trishool 3.0 is confirmed at p.32, while Trishool 2.0 remains unverified. The Tiranga Rally at p.40 belongs to TSDW campus-wide programming.
- Child photographs require written school consent and are excluded by the static `VERIFIED_SAFE_IMAGES` list.

## Product routes and features

The public site is static-first with browser-only admin and member writes. Top navigation carries six items: Our work, Stories, Calendar, Epiphany, About, and Join. Join is the primary button on desktop. Mobile uses a sticky four-item bottom bar with Work, Stories, Epiphany, and Join plus a full index drawer.

| Route | What it contains | Key components |
| --- | --- | --- |
| `/` | Dark cloth cover hero, 4-row audience directory using `?path=`, asymmetric sourced-figure spread (`50 to 100`, `12` / `16`, `16`, `50`), Bhajan Sandhya 7/5 feature, dark cloth programme index, single Blank Last Page with 5-field join register | `CoverPeel`, `PersonaRouter`, `SourceChip`, `JoinForm` |
| `/programmes` | Tabs for Vidya Vikas, Ashram Visit, and awareness outreach with schedules, Saturday precedent, and consent-cleared contact sheet | shadcn `Tabs`, `@kokonutui/contact-sheet` |
| `/stories` and `/stories/:slug` | Table-of-contents volume index covering 10 highlight chapters, then Problem, What we did, and What changed reading spreads with `[p.xx]` marginalia rail | `@coss` frame, `@motion-primitives/scroll-progress`, `@kokonutui/card-flip` |
| `/calendar` | 12 dated Epiphany drives and 16 tentative odd-semester rows, Agenda and Month grid views, text filters, 3-field RSVP dialog, `.ics` export with manual summary fallback | `@kibo-ui/calendar`, shadcn `Dialog` |
| `/epiphany` | Compact cloth opener, 50-page in-site WebP flip reader (`ArrowLeft` and `ArrowRight` support, chapter jump tabs, consent plates on pages 1, 28, 30, 35, 38, and 39), Article to drive index with sticky marginalia rail, selected writings list, 2021 archive link | `@kokonutui/page-flip`, `SourceChip` |
| `/passport` | 10-chapter stamp book, odd-semester contribution graph, boarding-pass preview, local signature pad (`SignaturePad`), moderated Margin Wall composer, and 9:16 Chapter Card PNG export | `@kibo-ui/contribution-graph`, `@kokonutui/boarding-pass`, `@kokonutui/signature-pad`, `html-to-image` |
| `/about`, `/team`, `/contact`, `/join` | UGC mandate, Future Scope five pillars, verbatim quotes from Soumili Das p.28 and Harsh Singh p.42, 5 faculty entries, 16 confirmed core roles split by group, 4-audience contact routing, 5-field join form saved locally with `mailto:tcetewt@gmail.com` handoff | `JoinForm`, `SourceChip` |
| `/wada` | Holding page explaining that verified school names, dates, and consent are required before publication | static |
| `/admin` | Protected console for events, chapters, moderation queue, and photo consent flags | local admin session |
| `404` | "This page hasn't been written yet. The next chapter needs you." with links to `/join` and `/` | static |

## Visual and copy system

The current design system lives in `DESIGN.md`. It replaces the first Fraunces, Plus Jakarta Sans, and IBM Plex Mono cream-card draft with archival campus press and clothbound register typography.

| Token | Value | Use |
| --- | --- | --- |
| `--cloth` | `#143225` | Hero cover field, colophon footer, mobile bottom bar, `12px` desktop cloth seam |
| `--cloth-mid` | `#1E4635` | Primary button on paper, hover accents, active row marks |
| `--paper` | `#F7F3EA` | Main reading spreads and tables |
| `--newsprint` | `#EAE3D2` | Alternating full-bleed bands, flip reader stage, Blank Last Page |
| `--ink` | `#161B17` | Headings, body copy, strong `1px` rules |
| `--ink-2` | `#434D46` | Secondary metadata and dates |
| `--rule` | `#C7BEAA` | Printed hairlines |
| `--brass` | `#E5B53D` | Gilt accent on cloth, active marginalia highlight, nav underline |
| `--stamp-ink` | `#8E2C23` | Tentative calendar stamps and consent-gated plates |

Type roles: `Spectral` 400 upright for display headings with italic `400` reserved for verbatim published quotes; `Public Sans` 400 and 500 for body and controls; `Chivo Mono` 400 and 500 with `tabular-nums` for dates, page numbers, figures, and citations; subsetted `Noto Sans Devanagari` where Devanagari appears. Minimum text size is 13px everywhere. Headings and labels use sentence case with straight quotes and omit trailing periods.

Geometry: `0px` radius on photos, tables, dialogs, and full-bleed bands; `2px` radius on buttons and inputs. A single fixed `12px` `#143225` seam runs from `y=0` to the bottom on desktop viewports.

Inline marginalia: `SourceChip` renders as `[p.xx]`, `[IG]`, `[PDF]`, `[TCET]`, or `[IDX]` with a dotted underline and a `44px` touch target. On desktop it opens a sharp bordered footnote slip; on mobile it opens a bottom drawer with a direct jump link to `/epiphany?page=N`.

Motion stays restrained. On first visit to `/`, the cloth cover leaf turns off the left binding seam (`rotateY(-102deg)`, `750ms`, `cubic-bezier(0.2,0,0,1)`), with a visible Skip button and full bypass under `prefers-reduced-motion: reduce`. Other transitions stay under `180ms` for link underlines, press feedback, and flat row tint shifts.

## Stack

All libraries are free MIT, ISC, OFL, or Standard No Charge licences, hosted on free tiers.

| Job | Choice |
| --- | --- |
| App and routing | React 19, Vite, TypeScript strict, Tailwind v4, React Router |
| UI primitives | shadcn/ui `new-york-v4` (`button`, `command`, `dialog`, `drawer`, `popover`, `progress`, `skeleton`, `table`, `tabs`, `separator`) |
| Book and passport UI | `@kokonutui` (`page-flip`, `boarding-pass`, `card-flip`, `contact-sheet`, `hold-button`, `lightbox-grid`, `signature-pad`) |
| Editorial helpers | `@kibo-ui` (`calendar`, `contribution-graph`, `qr-code`), `@motion-primitives` (`image-comparison`, `morphing-dialog`, `scroll-progress`), `@coss` (`frame`) |
| Fonts | `@fontsource/spectral`, `@fontsource-variable/public-sans`, `@fontsource/chivo-mono`, `@fontsource/noto-sans-devanagari` |
| Validation and export | Zod, `html-to-image`, `sharp`, PyMuPDF for PDF compression |
| Data and hosting | Committed `snapshot.json`, browser localStorage and IndexedDB, Cloudflare Pages |
| QA | `scripts/qa-smoke.mjs`, `scripts/link-check.mjs`, `scripts/audit.mjs`, unit tests, Lighthouse, axe, Instagram WebView checks |

## Data model and privacy

Browser storage keys: `ewt_site_content_published_v1`, `ewt_site_content_draft_v1`, `ewt_site_content_revisions_v1`, `ewt_admin_snapshot_v1`, `ewt_member_roster_v1`, `ewt_correction_requests_v1`, and `ewt_local_media` (IndexedDB).

1. Public reads on `photos`, `artifacts`, and `chapters` require `published = true AND consent_verified = true`, enforced in RLS and mirrored in the static `VERIFIED_SAFE_IMAGES` whitelist.
2. `profiles`, `registrations`, the `notes` moderation queue, and all admin writes require `auth.role() IN ('admin','faculty')` with a valid JWT.
3. `public/data/snapshot.json` commits public events, chapters, team roles, sourced figures, and the Epiphany index so every route renders without a backend.
4. Client forms validate with Zod and render errors directly beneath the matching field. In the static preview, Join responses, RSVPs, passport stamps, Margin Wall drafts, and signatures stay on the device until a live backend attaches.

## Quality status and launch gates

Current verification on 27 Dec 2026 from `QA-REPORT.md`: `node scripts/qa-smoke.mjs` passes 5 of 5 gates covering production build, link check, style audit, `dist/index.html`, and `public/data/snapshot.json`. The initial JS entry sits at 424.44 kB raw and 127.36 kB gzip. Unit tests pass 6 of 6. A browser sweep across 14 routes at 1280x800 and 320x700 logged 0 console errors, 0 broken images, and 0 horizontal overflow.

Remaining items before public launch:

- Fix page 2 of the Canva master to remove "EDITABLE PHOTO PLACEHOLDER" so future exports match the repaired web PDF.
- Re-render `epiphany_cover.png` from PDF page 1 and replace the broken blank export.
- Collect written school consent before releasing `p28_x2806.webp`, `p35_x2858.webp`, `p35_x2859.webp`, `p39_x2888.webp`, and uninspected `p35`, `p38`, and `p39` frames.
- Export original high-res media for the nine non-Impact Instagram highlights and reel `DdvFQp7IKzp`.
- Confirm ownership of `tcetewt@gmail.com` and obtain an attendance log if the team wants to upgrade the p.3 magazine claim beyond a cited editorial figure.
- Run Lighthouse, axe, and real-device smoke tests inside Instagram's in-app browser on iOS WebKit and Android WebView.
