# Product requirements document, A.Y. 2026-27

This document defines what gets built for the 2026-27 EWT website, with which libraries, and how we verify it works. Research and reasoning live in `EWT-WEBSITE-PLAN.md`.

## Goal

Win Best Club Website 2026-27 by beating `rc.tcetmumbai.in`, winner of Best Club Website in Rotaract District 3141 for 2025-26. A visitor understands what EWT does in 5 seconds, sees sourced proof, and joins or registers in under a minute on a phone.

## Core idea

The site is a book EWT is still writing. Each academic year is a volume, each drive is a chapter, every claim cites a source, and the last page stays blank for the next chapter.

## Out of scope

The proof story rests on the magazine, sourced figures, dated drives, and the volunteer passport. Out of scope: WebGL scenes, 3D product renders, stock photos of people, attendance or fine endpoints, paid tiers, Pro component licences, and rebuilding last year's Express/MySQL portal.

## 1. Who uses it

| Persona | Entry | Lands on | Success |
| --- | --- | --- | --- |
| Student | Home or IG bio `?path=student` | `/join` | Submits 5 fields, sees orientation date and where to show up |
| One-Saturday volunteer | `?path=volunteer` | `/calendar` | Picks a dated drive, RSVPs, downloads `.ics`, earns a passport stamp |
| Reader or partner | `?path=partner` | `/epiphany` | Opens Vol. 8.1 and reaches the right desk via `/contact` |
| School, NGO, or faculty | `?path=partner` | `/contact` | Reaches the right person with a real message |
| Judge or curious visitor | Home | `/`, `/epiphany`, `/stories` | Sees real photos, sourced figures, dated drives, and zero broken links |

The Persona Router is a 4-tile bento on the first spread. It uses real `<a>` links and `?path=` query params, stores the choice in `localStorage` inside `try/catch`, works with JavaScript off, and highlights the recommended next step without hiding any page.

## 2. Award criteria acceptance matrix

| Criterion | Acceptance condition |
| --- | --- |
| Awwwards Design 40% | Clothbound paper identity, one display serif, one body sans, one mono, 1px ruled margins, one brass accent, equal edges, one section per screen, flat surfaces with no purple, gradients, glass, or tilt |
| Awwwards Usability 30% | Initial JS <=180 KB gzip, HTML <=60 KB per route, LCP <2s on 4G, Lighthouse >=95 accessibility and >=90 performance, 5-field Join, populated calendar, 0 dead links |
| Awwwards Creativity 20% | One cover turn with skip option, 12px cloth binding seam, Blank Last Page on every route, in-character 404 page |
| Awwwards Content 10% | Real UGC mandate, 16 named core roles, 50-page Epiphany Vol. 8.1, 12 dated events, verbatim quotes, `[p.xx]` source markers |
| Webby 7 criteria | Participant loop (stamps, margin notes, share card), Article-to-Drive index, static snapshot fallback, sourced figures only |
| Anthem 5 criteria | Defined need (UGC Lifelong Learning and Extension), measurable outcomes with sources, dignity-first consent gate, admin CMS for durability |
| CSSDA UI/UX/Innovation | Tactile stationery kit, pixel polish constants, working routes and forms, zero placeholder content |

## 3. Content and asset inventory

### 3.1 Primary image source: Epiphany Vol. 8.1

`ewt_assets/epiphany/images/` holds 85 WebP images totaling about 4.6 MB, extracted from the 50-page `EWT_Epiphany 8.1.pdf` (author Bhumi Sodagra). Machine manifest is `IMAGE-MANIFEST.json`; human guide is `IMAGE-MANIFEST.md`.

| Section | Count | Website use |
| --- | ---: | --- |
| `cover-toc` | 3 | `/epiphany` cover card |
| `about` | 4 | `/about` and `/` |
| `administration` | 1 | `/about` administration |
| `articles` | 24 | `/epiphany` article cards |
| `president` | 2 | `/about` President's Desk quote text |
| `events-intro` | 7 | `/stories` opener |
| `events` | 31 | `/stories/:slug` and `/calendar` |
| `managers-pov` | 3 | `/team`, `/about` |
| `team` | 6 | `/team` portraits |
| `acknowledgement`, `contact` | 4 | `/about` partners, `/contact` |

Consent rule. Files `p35`, `p38`, and `p39` show children at schools. They stay hidden by the static `VERIFIED_SAFE_IMAGES` whitelist enforced in `getSafePublicImage`. Prefer wide field shots, hands, chalkboards, and group activity.

### 3.2 Secondary image source: `@tcet_ewt` Instagram

`ewt_assets/instagram/` holds 35 real images (avatar, 10 highlight covers, 24 Core Team reveal posts and reel poster). Full captions and shortcodes live in `INSTAGRAM-AUDIT.md`.

### 3.3 Verified facts

Official identity. TCET-EWT Students' Chapter, `@tcet_ewt`, 811 followers. Bio reads "Empowering the youth, uplifting communities. One mission. One movement, Endless Impact". Email is `tcetewt@gmail.com` (Epiphany p.49). Address is A Block, Thakur Educational Campus, Thakur Village, Kandivali East, Mumbai 400101. Tagline is "Issues, Innovation, Impact".

People (Epiphany p.34, p.48; IG 25 Sep 2026). Programme officers are Dr. Nidhi Tiwari and Mr. Mahesh Biradar. Former mentor and PO is Dr. Ela Agarkar. Dean SSW is Dr. Lochan Jolly. Principal is Dr. B. K. Mishra.

Core 2026-27 has 16 captioned IG cards, cross-checked with Epiphany p.45: Soumili Das (President), Harsh Singh (Vice President), Vaishnavi Pathak (Event Head), Aryan Gupta (Deputy Event Head), Daksh Jain (Technical Head), Shubham Tivarekar (Deputy Technical Head), Sneha Chaudhary (Sponsorship & PR Head), Ansh Nakade (Deputy Sponsorship Head), Shruti Nale (Cultural Head), Diya Dinesh (Deputy Cultural Head), Rudra Mishra (Social Media Head), Simran Chauhan (Creative Head), Naveen Suthar (Deputy Creative Head), Kirti Yadav (Documentation Head), Pragya Tripathi (Deputy Documentation Head), and Bhumi Sodagara (Magazine Head). The five other grid tiles spell E W T / CORE REVEAL and are teaser banners, not roles.

Verbatim quotes for `/about`:
- Soumili Das (p.28): "Sometimes, the most meaningful journeys begin with a simple decision to serve."
- Harsh Singh (p.42): "Not credits, but a change in how we see things. You start with what's in it for me? and slowly it turns into who needs us?"

Twelve dated 2026-27 events (Epiphany p.31-41):

| Date | Event | Detail or partner | Route |
| --- | --- | --- | --- |
| 3 Jul | Karnival | Games, karaoke, stand-up | `/stories/karnival` |
| 13-15 Jul | Membership Drive | Recruitment | `/join` |
| 17-18 Jul | Trishool 3.0 | BGMI, Chess, Free Fire, Scribble | `/stories/trishool-3` |
| 24 Jul | Orientation | Dr. Ela Agarkar chief guest; Nidhi Tiwari, Mahesh Biradar | `/stories/orientation` |
| Weekends | School Visits | Vidya Vikas School, Matrubhumi School | `/programmes`, `/stories/school-visits` |
| 7 Aug | Pen & Pixel | Article Writing, Digital Poster Making | `/stories/pen-and-pixel` |
| 14 Aug | TSDW Tiranga Rally and Anti-Ragging Week | Campus-wide, EWT role play | `/stories/awareness` |
| 21 Aug | Rakhi Stall | TCET Lobby, with Seva Vivek, tribal women's rakhis | `/stories/rakhi-stall` |
| Sep | Swachhata Pakhwada | Matrubhumi School, Clean Classroom | `/stories/swachhata-pakhwada` |
| Sep | Save Art Foundation visit | Vidya Vikas School, Ganesha sketching | `/stories/save-art-foundation` |
| 1 Oct | Bhajan Sandhya | Gateway of India, 8 singers, Mumbai University event | `/stories/bhajan-sandhya` |
| Unspecified | EWT Community training | St. Francis Institute of Management & Research, Borivali | `/about` |

Sixteen tentative odd-semester calendar rows from the TCET EWT page (always labelled tentative): Karnival 03 Jul, Orientation 10 Jul, Committee Training 24 Jul, Essay / Educational Workshop 07 Aug, Independence Day 14 Aug, Group Discussion / EFA 04 Sep, Guest Session 11 Sep, Extension Activity 25 Sep, Swachhata Pakhwada 01-15 Sep, First Term Training (TBD), Debate 02 Oct, Street Children Literacy 09 Oct, Cultural Creativity 23 Oct, plus 3 recurring programmes (Vidya Vikas Education, Ashram Visit, Awareness outreach, 11 Jul to 24/25 Oct).

Published claim with source. "50 to 100 underprivileged children each month" (Epiphany p.3). Display with `[p.3]` and the label "published in Epiphany Vol. 8.1" until an attendance log exists.

Future Scope 5 pillars (Epiphany p.47): Educational Outreach, Community & Environment, Leadership Development, Collaboration & Impact, Future Vision.

### 3.4 Hard red lines

- The Wada five municipal schools paper is not found publicly. Never conflate it with the DST-funded Katkari grant in Kambare, Wada, Palghar (PI Dr. Vinitkumar Dongre). Keep `/wada` unpublished until cited and consented.
- `100+ Events / 170+ Volunteers / 50+ Projects` are unverified student-repo numbers. Do not print them.
- Trishool 2.0 and Har Ghar Tiranga EWT attribution remain unproven. Trishool 3.0 is confirmed. Tiranga Rally is TSDW campus-wide (p.40).
- Affiliation wording confirmed visually from orientation slide `p34_x2851.webp` (University of Mumbai, Dept. of Lifelong Learning and Extension, EWT part of TCET). Note that `tcetuniversity.edu.in` is also live.
- Do not publish any child face without written consent.
- Do not publish unapproved margin notes.

### 3.5 Magazine asset

`EWT_Epiphany_8.1_web.pdf` is the compressed web master: 13.70 MB and 50 pages (from the 134.31 MB Canva export). It stays outside `public/` until written consent covers the spreads showing school-age children. `EPIPHANY-INDEX.md` maps actual PDF pages to articles and drives. The page 2 placeholder fix is recorded in `ewt_assets/epiphany/PDF-FIX.md`.

## 4. Information architecture

Top navigation has 6 items: Our work, Stories, Calendar, Epiphany, About, and Join. Join is the single primary CTA. Instagram and email live in the colophon. Mobile uses a sticky 4-item bottom bar (Work, Stories, Epiphany, Join) plus a menu drawer.

| Route | Content | Key components |
| --- | --- | --- |
| `/` | Cover turn, first spread, 12 dated drives, `[p.xx]` sources, Persona Router, impact strip, programme list, next drive, Blank Last Page, 5-field Join | `@kokonutui/page-flip`, `@magicui/bento-grid`, `@magicui/number-ticker` |
| `/programmes` | Tabs for Vidya Vikas, Ashram Visit, Awareness and cultural outreach; purpose, dates, Saturday precedent, consented contact sheet | shadcn `Tabs`, `@kokonutui/contact-sheet` |
| `/stories`, `/stories/:slug` | Volume index, then Problem, What we did, What changed; field-log strip, before/after only where honest, diary dialogs, Margin Wall, reading progress, Blank Last Page | `@coss/frame`, `@motion-primitives/image-comparison`, `morphing-dialog`, `scroll-progress`, `@kokonutui/card-flip` |
| `/calendar` | 12 dated Epiphany events, 16 tentative rows, filters, tentative badges, 3-field RSVP, `.ics` download | `@kibo-ui/calendar`, shadcn `Dialog` |
| `/epiphany` | In-site 50-page Vol. 8.1 reader, `EPIPHANY-INDEX.md` Article-to-Drive index, downloadable web PDF, optional Heyzine embed if later supplied; 2021 archive shelf below | Custom page reader, `EPIPHANY-INDEX.md` |
| `/wada` | Mumbai to Wada SVG route with 5 pins; unpublished until citation and consent are supplied | Custom SVG, `@kokonutui/contact-sheet` |
| `/passport` | Volunteer passport with local member login, contribution graph, calendar, signature pad, ink stamp per drive, downloadable record PNG | `@kibo-ui/contribution-graph`, `calendar`, `@kokonutui/signature-pad`, `html-to-image` |
| `/about`, `/team`, `/contact`, `/join` | UGC mandate, Future Scope 5 pillars, President's Desk and Manager's POV quotes, confirmed faculty, 16 confirmed core role cards, 4-audience contact routing, 5-field Join | shadcn `Form`, `@coss/frame` |
| `/admin` | CRUD events, chapters, moderation queue, photo consent flags; admin or faculty role plus RLS | shadcn `Table`, `Dialog`, `Drawer` |
| `404` | "This page has not been written yet. The next chapter needs you." plus Join link | Static |

Global participation loop. After checking in or finishing a chapter, the site offers My Chapter Card, a 9:16 library card in Cream Paper or Ink Night with first name or Anonymous, exported via Web Share API or Save PNG. Card copy reads "I read Page 04 of The Open Book. Batch #04." Build with `@kokonutui/boarding-pass`, `@kibo-ui/qr-code`, and `html-to-image`. Await `document.fonts.ready` and warm up `toPng()` on Mobile Safari. Inside Instagram's WebView, show an inline `` with "press and hold to save".

## 5. Design system

| Token | Value | Use |
| --- | --- | --- |
| `--cloth` | `#143225` | Hero cover field, footer colophon, mobile bar, 12px desktop binding seam |
| `--cloth-mid` | `#1E4635` | Primary button on paper, active row marker |
| `--paper` | `#F7F3EA` | Main reading spreads |
| `--newsprint` | `#EAE3D2` | Alternating full-width bands, Blank Last Page |
| `--ink` | `#161B17` | Headings, body, strong 1px rules |
| `--ink-2` | `#434D46` | Secondary text |
| `--rule` | `#C7BEAA` | Printed hairline |
| `--brass` | `#E5B53D` | Gilt foil accent, hero CTA on cloth, active margin bookmark |
| `--stamp-ink` | `#8E2C23` | Red stamp for Tentative status and consent-gated plates |

Type. Self-hosted SIL OFL fonts: `@fontsource/spectral` (display, 400 upright, italic 400 only for verbatim quotes), `@fontsource-variable/public-sans` (body and UI), `@fontsource/chivo-mono` (dates, page numbers, figures, and folio citations), and `@fontsource/noto-sans-devanagari` subset to used glyphs. Use `font-display: swap` and a 13px hard minimum. Avoid uppercase wide-tracked eyebrows.

Redesign authority. `DESIGN.md` and `VISUAL-DIAGNOSIS.md` replace the earlier cream-card direction. Use sharp 0px photo, table, and dialog geometry, 2px controls, full-width ground changes instead of card borders, inline `[p.xx]` marginalia instead of pill badges, one static 12px cloth seam, and flat color fields without `feTurbulence` grain.

Hero composition. Full-bleed consented Epiphany field photo fills the first screen beside the 12px cloth binding seam. Spectral sets "The Open Book" with one sourced line and two actions: "Give one Saturday" and "Read the book". Keep the second section out of the fold at 1440x900 and 390x844.

Polish constants. Press scale `0.98` at `120ms` (`150ms ease-out` where noted), disabled excluded. Hover lift `2px` and photo zoom `1.02-1.03` inside frame behind `@media (hover: hover)`. High-frequency feedback <=`150ms`, exits `150ms`, `cubic-bezier(0.2,0,0,1)`, `bounce: 0`, `overscroll-behavior: contain` in overlays, and named `transition-property` rather than `all`.

Motion physics. One authored signature moment: the cloth cover leaf turns off the left binding seam on first visit (`rotateY(-102deg)`, `750ms`, visible Skip control, `localStorage` memory). Use at most one lazy-loaded GSAP ScrollTrigger moment. `<MotionConfig reducedMotion="user">` and `@media (prefers-reduced-motion: reduce)` render the static first spread directly.

Anti-slop rules enforced in review:

- Copy uses sentence case headings, straight quotes, active voice, and one concrete fact, number, or instruction per sentence. Avoid em dashes, banned AI vocabulary, decorative emojis, bold inline-label lists, and vague attributions.
- Visual layout uses one section per screen, equal left and right content edges, sharp print geometry, zero horizontal scroll at 320px, and zero unconsented or placeholder media.

## 6. Tech stack and exact library picks

Selected from the 713-registry and 9,193-entry free sweeps (`LIBRARY-SWEEP.md`). Every pick is MIT, OFL, or a free tier.

| Job | Pick | Command or licence |
| --- | --- | --- |
| App | React 19, Vite, TypeScript strict, Tailwind v4, React Router | `npm create vite@latest . -- --template react-ts` |
| UI base | shadcn/ui `new-york-v4` (Radix, Base UI, Vaul, Embla, React Aria) | `npx shadcn@latest add button dialog drawer popover hover-card progress calendar tabs accordion sheet table input label form separator skeleton toast` (MIT) |
| Stationery kit | `@kokonutui`: `page-flip`, `boarding-pass`, `card-flip`, `contact-sheet`, `lightbox-grid`, `hold-button`, `signature-pad` | `npx shadcn@latest add @kokonutui/<name>` (MIT) |
| Disclosure and comparison | `@motion-primitives`: `morphing-dialog`, `image-comparison`, `animated-number`, `scroll-progress` | `npx shadcn@latest add https://motion-primitives.com/c/<name>.json` (MIT) |
| Layout helpers | `@coss/frame`, `@magicui`: `bento-grid`, `number-ticker`, `scroll-progress` | Registries (MIT) |
| Passport and QR | `@kibo-ui`: `contribution-graph`, `calendar`, `qr-code` | `npx kibo-ui add contribution-graph calendar qr-code` (MIT) |
| UI motion | `motion` LazyMotion, domAnimation, MotionConfig `reducedMotion="user"` | `npm i motion` (MIT) |
| Optional scroll moment | `gsap` v3.13+ ScrollTrigger | `npm i gsap @gsap/react` (Standard No Charge) |
| Share card | `html-to-image` and `@kibo-ui/qr-code` | `npm i html-to-image` (MIT) |
| Icons | `lucide-react` | `npm i lucide-react` (ISC) |
| Fonts | `@fontsource/spectral`, `@fontsource-variable/public-sans`, `@fontsource/chivo-mono`, `@fontsource/noto-sans-devanagari` | Self-hosted, SIL OFL 1.1 |
| Image build | `sharp` to AVIF/WebP and srcset | `npm i -D sharp` (Apache 2.0) |
| PDF processing | `pymupdf` `rewrite_images` and object-stream save | Local build script |
| Data & storage | Static `public/data/snapshot.json`, browser localStorage, IndexedDB media | built-in browser APIs |
| Hosting | Cloudflare Pages (unmetered static, 25 MiB/file cap) | `wrangler` |
| Optional services | Resend (3k emails/mo), Umami Cloud (100k events/mo), Sentry Developer (5k errors/mo), Heyzine free (optional secondary embed) | Free tiers |
| QA | Lighthouse, axe, Playwright, WebPageTest Starter | CI |

Skipped libraries include MUI, Chakra, Ant Design, Semi, Arco, DaisyUI, Flowbite, Preline, Kutty, `lottie-react`, `turn.js`, Recharts, MapLibre, cobe, Tailwind Plus, and Pro tiers because of bundle bloat, class clashes, aesthetic mismatch, or paid licences.

TypeScript discipline enforces strict mode, `unknown` at external boundaries, Zod runtime validation before data enters domain types, discriminated unions for event status and persona, `satisfies` over `as`, exhaustive switches, and zero `console.log` calls in shipped code.

## 7. Data model, privacy, and security

Tables: `profiles`, `events`, `registrations`, `chapters`, `artifacts`, `notes`, `stamps`, `photos`, `epiphany_issues`, `epiphany_articles`.

1. Public image reads require a path in the static `VERIFIED_SAFE_IMAGES` whitelist enforced in `getSafePublicImage`.
2. `profiles`, `registrations` contact fields, `notes` moderation queue, and all admin writes require `auth.role() IN ('admin','faculty')` plus JWT. Do not add attendance or fine endpoints.
3. `public/data/snapshot.json` commits public events, chapters, sourced figures, team roles, and the Epiphany index so every route renders instantly.
4. Forms validate with Zod on the client. Errors appear under their own fields, and confirmations show only after a real local write.

## 8. Performance, accessibility, SEO, and QA gates

- Hero WebP/AVIF <=150 KB, explicit width and height for 0 CLS, lazy below the fold, `fetchpriority="high"` on the cover photo, self-hosted fonts with `font-display: swap`.
- HTML <=60 KB per route, initial JS <=180 KB gzip. Lazy-load `page-flip`, GSAP, `html-to-image`, and `@kibo-ui`.
- LCP <2s on 4G. Lighthouse >=95 Accessibility, >=90 Performance, 100 Best Practices, 100 SEO.
- Skip-to-content link first in tab order with visible focus ring, `<main>`/`<nav>`/`<footer>` landmarks, 0 missing alt attributes (handwritten artifacts transcribed), visible field labels, >=44px tap targets, ordered headings, tabular numbers, and full reduced-motion support.
- `Organization` and `EducationalOrganization` JSON-LD plus per-chapter OG images.
- CI runs Playwright link checks (0 dead links), axe, Lighthouse, screenshots at 320, 390, 768, 1024, and 1440px, and manual smoke inside Instagram's in-app browser on iOS WebKit and Android WebView.

## 9. Build plan (13-17 dev-days)

Week 1 builds the foundation and usability: Vite scaffold, `components.json`, tokens and fonts, Sharp image pipeline over the 85 Epiphany WebPs and 35 IG JPGs, cover and first spread, Persona Router, `/team` with 16 confirmed role cards, 3 chapters from Epiphany, `/calendar` with 12 dated and 16 tentative rows plus RSVP and `.ics`, 5-field `/join`, `/contact`, and `snapshot.json`.

Week 2 adds proof and depth: local admin login and browser persistence, `/epiphany` in-site 50-page reader with `EPIPHANY-INDEX.md`, `/passport` chapter stamps, signature pad, and Chapter Card, and `/stories` longform chapters.

Week 3 finishes participation and polish: Margin Wall and moderation, 404 page, Behind the Book credit, Lighthouse, accessibility, and IG WebView passes, and the award submission kit.

Definition of done for each route: renders cleanly at 320-1440px, zero dead links, zero placeholders, reduced-motion fallback, real data from `snapshot.json` and browser storage, passes axe, and copy passes `$unslop`.

## 10. Launch gates and risks

### Blocking before publish

- Written consent record for all Epiphany event photos, especially `p35`, `p38`, `p39` (children) and IG `School Visit` and `Animal Care` highlights.
- Export original high-res media for the 9 non-Impact IG highlights and reel `DdvFQp7IKzp`.
- Read names and titles off the 5 uncaptioned IG Core Team cards.
- Confirm `50-100/month` attendance log if available and `tcetewt@gmail.com` inbox ownership. Affiliation is confirmed from `p34_x2851.webp`.
- Verify zero dead links, zero `0+` placeholders, zero unconsented child faces, and zero unlocked admin routes.

### Known risks

- The `50-100/month` figure is a published magazine claim, not an audited log. Label it with `[p.3]` as a magazine claim.
- Heyzine free allows 5 active books if a secondary external embed is later added. The in-site WebP reader removes any hard dependency.
- Instagram's logged-out web view exposes only 12 Impact frames and 35 thumbnails. Full highlight stories require the team's original export.
