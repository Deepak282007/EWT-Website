# Epiphany Vol. 8.1 image bank

85 real 2026-27 WebP images, extracted from `EWT_Epiphany_8.1_web.pdf`, total about 4.6 MB (all at most 1400px, quality 80). This is the primary image source for the website, ahead of Instagram thumbnails and `EWT-Activities-1..9.webp`. Machine-readable list: `IMAGE-MANIFEST.json` (`file`, `xref`, `width`, `height`, `pages`, `section`, `approx_kb`).

## Section breakdown & website use

| Section | Count | Website use |
| --- | ---: | --- |
| `cover-toc` | 3 | `/epiphany` cover card |
| `about` | 4 | `/about` and `/` |
| `administration` | 1 | `/about` administration message |
| `articles` | 24 | `/epiphany` article cards |
| `president` | 2 | `/about` President's Desk quote text |
| `events-intro` | 7 | `/stories` Volume 2026-27 opener |
| `events` | 31 | `/stories/:slug` and `/calendar` |
| `managers-pov` | 3 | `/team`, `/about` |
| `team` | 6 | `/team` portraits |
| `acknowledgement`, `contact` | 4 | `/about` partners, `/contact` |

## Event page → image prefix map

`p31` Karnival (3 Jul) · `p32` Trishool 3.0 (17-18 Jul) · `p33` Membership Drive (13-15 Jul) · `p34` Orientation (24 Jul) · `p35` School Visits (Vidya Vikas, Matrubhumi) · `p36` Pen & Pixel (7 Aug) · `p37` Rakhi Stall (21 Aug, Seva Vivek) · `p38` Swachhata Pakhwada (Matrubhumi) · `p39` Save Art Foundation · `p40` TSDW Anti-Ragging and Tiranga Rally · `p41` Bhajan Sandhya plus EWT training.

## Rules before any image goes live

1. Consent gate. Visual audit found minors in `p28_x2806.webp` (p.28), `p35_x2858.webp`, `p35_x2859.webp`, and `p39_x2888.webp`. Do not publish those frames until written school consent is recorded and the paths are added to the static `VERIFIED_SAFE_IMAGES` whitelist. Pages `30-34`, `36-37`, `40-41`, `45-46` show volunteers and are lower risk, but still tag `event`, `date`, `source = "Epiphany Vol. 8.1 p.N"` and obtain sign-off.
2. No captions under images. Show an inline `[p.35]` source marker or a field-log strip; the photo itself stays clean.
3. Child dignity over pity. Prefer wide field shots, hands, chalkboards, group activity. No close-up faces of children without written consent.
4. Alt text. Describe the action and transcribe any handwritten text visible in posters or articles. Never leave alt empty.
5. Never use the p.2 TOC image (contains "EDITABLE PHOTO PLACEHOLDER").

## Visual audit exclusions

- `p03_x2708.webp` and the old `hero.webp` are blank paper textures
- `epiphany_cover.png` and `ewt_assets/epiphany/epiphany_8_1_cover.png` were nearly blank exports with a smudge; re-render from PDF p.1
- `p31_x2821`, `p32_x2839`, `p35_x2854`, `p37_x2871`, `p38_x2875`, `p39_x2882`, `p39_x2884`, `p39_x2886` are clipart or paper scraps, not event photographs. Use `p37_x2873.webp` for the Rakhi Stall
- `p34_x2851.webp` visually confirms the affiliation slide "UNIVERSITY OF MUMBAI / DEPT. OF LIFELONG LEARNING & EXTENSION / EWT A PART OF TCET"

## Cleared editorial candidates and size caps

- `p30_x2814.webp` (1092x615) and `p30_x2815.webp` (1210x908) for cropped hero and `/stories` opener
- `p33_x2848.webp` (615x1092) portrait card
- `p34_x2850.webp` (826x347) wide orientation strip, avoid upscaling
- `p34_x2851.webp` (768x1024) University of Mumbai DLLE evidence slide
- `p37_x2873.webp` (486x425) Rakhi Stall, cap width at 480px
- `p40_x2892.webp` (415x381) TSDW Anti-Ragging Week skit, cap width at 420px
- `p41_x2896.webp` (591x368) Bhajan Sandhya at Gateway of India, cap width at 600px
- `p46_x2911.webp`, `p46_x2913.webp`, `p46_x2914.webp` (602x720), crop black borders and white Polaroid bottom strips before pairing confirmed names
