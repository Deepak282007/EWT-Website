# Library and component sweep

Sweep of live free registries for the EWT site. Every listed item is MIT, OFL, or an equivalent free licence. Paid tiers, 21st.dev unlocks, and Tailwind Plus are excluded.

## Catalogs checked live

| Registry | Items | Result |
| --- | ---: | --- |
| `@kokonutui` | 148 | Wired: `page-flip`, `boarding-pass`, `contact-sheet`, `lightbox-grid`, `card-flip`, `hold-button`, `signature-pad` |
| `@magicui` | 298 | Wired: `bento-grid`, `number-ticker`, `scroll-progress`. Rejected `marquee`, `text-reveal`, and `text-3d-flip` to keep one authored motion moment |
| `@kibo-ui` | 41 | Wired: `qr-code`, `contribution-graph`, `calendar`. Rejected `mini-calendar` as redundant |
| `@coss` | 608 | Wired: `frame`. Rejected `p-calendar-*`, `p-progress-*`, and `p-scroll-area-*` because those decorative presets fight sharp print geometry |
| `@0nlytype` | 848 | Generated book and library typographic signs. Removed from visible UI after visual review found the "read" sign looked like a broken wireframe stamp |
| `cult-ui` | 307 | Rejected `text-animate`, `typewriter`, `halo-progress`, and `animated-progress` as motion gimmicks and decorative progress rings |
| `shadcnblocks` | 7,041 | Rejected marketing page blocks because prepackaged hero and card scaffolds create the template look |
| `originui`, shadcn official `new-york-v4` | catalog + 627 B index | Base primitives installed: `button`, `dialog`, `drawer`, `tabs`, `table`, `progress`, `separator`, `skeleton`, `command`, `popover` |

Total inspected is 9,193 registry entries plus the earlier 713-registry pass.

## New adoption: `@kokonutui/signature-pad`

Source is `https://kokonutui.com/r/signature-pad.json`, installed at `src/components/kokonutui/signature-pad.tsx` (17.6 KB, MIT, zero npm dependencies). It gives the Volunteer Passport and Margin Wall a spring-smoothed ink pen gesture suited to a student club book. Strokes stay local on the device. Signing requires no name or contact field.

## Free libraries used

- `motion` (MIT) drives the 750 ms cover turn and hover underline draws
- `gsap` and `@gsap/react` (Standard No Charge) load lazily for at most one ScrollTrigger
- `lucide-react` (ISC) renders the monochrome book-spine mark and small controls
- `html-to-image` (MIT) exports the 9:16 Chapter Card PNG
- `zod` (MIT) validates Join and RSVP inputs at boundaries
- `@fontsource/spectral`, `@fontsource-variable/public-sans`, `@fontsource/chivo-mono`, and `@fontsource/noto-sans-devanagari` (SIL OFL 1.1) self-host type
- `sharp` (Apache 2.0) generates editorial hero and portrait crops
- `pymupdf` compresses the PDF, fixes page 2, and renders 50 reader pages
- Cloudflare Pages handles static hosting; browser localStorage and IndexedDB handle all live edits

## Skipped

- WebGL/Three.js, shader hero scenes, `lottie-react`, `turn.js`, carousels, `lenis` smooth-scroll, Recharts, MapLibre, and cobe
- Registry components with hardcoded demo copy, Unsplash people photos, gradients, rounded-xl cards, or dev jargon in the UI
- Paid, Pro, or unlocked components
