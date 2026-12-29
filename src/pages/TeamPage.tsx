import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Plus } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useSiteContent } from '@/lib/cms-store';
import {
  WORKING_COMMITTEE_CONTRIBUTORS,
  type CoreManagerProfile,
  type WorkingContributor,
} from '@/data/teamMedia';
import { usePageMeta } from '@/hooks/usePageMeta';
import { DomainDeck } from '@/components/DomainDeck';
import { useSnapshot } from '@/hooks/useSnapshot';
import { SourceChip } from '@/components/SourceChip';
import { cn } from '@/lib/utils';

gsap.registerPlugin(ScrollTrigger);

const MANAGER_CARD_TONES: Record<
  CoreManagerProfile['tone'],
  { card: string; slot: string; muted: string; igClass: string }
> = {
  orange: {
    card: 'bg-[#FF4D1F] text-[#141414]',
    slot: 'bg-[#141414]/12',
    muted: 'text-[#141414]/85',
    igClass: 'border-[#141414]/35 bg-[#141414]/10 text-[#141414] hover:bg-[#141414] hover:text-[#ECE6D8]',
  },
  black: {
    card: 'bg-[#141414] text-[#ECE6D8]',
    slot: 'bg-[#262624]',
    muted: 'text-[#A7A194]',
    igClass: 'border-[#ECE6D8]/30 bg-[#ECE6D8]/10 text-[#ECE6D8] hover:bg-[#FF4D1F] hover:border-[#FF4D1F] hover:text-[#141414]',
  },
  cream: {
    card: 'bg-[#ECE6D8] text-[#141414]',
    slot: 'bg-[#141414]/8',
    muted: 'text-[#5C5A55]',
    igClass: 'border-[#141414]/25 bg-white/60 text-[#141414] hover:bg-[#141414] hover:text-[#ECE6D8]',
  },
};


const MEMBER_SLOT_BG: Record<string, string> = {
  charcoal: 'bg-[#242422]',
  slate: 'bg-[#2E3438]',
  cream: 'bg-[#ECE6D8]',
  orange: 'bg-[#FF4D1F]',
};

function splitMemberRoleTitle(role: string): { kicker: string; main: string; isDeputy: boolean } {
  const clean = role.trim();
  const deputyMatch = clean.match(/^Deputy\s+(.+?)\s+Head$/i);
  if (deputyMatch) {
    return { kicker: 'DEPUTY HEAD', main: deputyMatch[1].trim(), isDeputy: true };
  }
  const headMatch = clean.match(/^(.+?)\s+Head$/i);
  if (headMatch) {
    return { kicker: 'HEAD', main: headMatch[1].trim(), isDeputy: false };
  }
  return { kicker: 'CORE MEMBER', main: clean, isDeputy: false };
}

const tiltRafMap = new WeakMap<HTMLElement, number>();

const applyTilt3D = (e: MouseEvent<HTMLElement>, maxDeg = 8, liftPx = 10) => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const el = e.currentTarget;
  const clientX = e.clientX;
  const clientY = e.clientY;
  const prev = tiltRafMap.get(el);
  if (prev) cancelAnimationFrame(prev);
  tiltRafMap.set(
    el,
    requestAnimationFrame(() => {
      tiltRafMap.delete(el);
      const r = el.getBoundingClientRect();
      const px = (clientX - r.left) / r.width - 0.5;
      const py = (clientY - r.top) / r.height - 0.5;
      el.style.transform = `perspective(900px) rotateY(${(px * maxDeg * 2).toFixed(2)}deg) rotateX(${(-py * maxDeg * 2).toFixed(2)}deg) translateZ(${liftPx}px)`;
    }),
  );
};

const resetTilt3D = (e: MouseEvent<HTMLElement>) => {
  const el = e.currentTarget;
  const prev = tiltRafMap.get(el);
  if (prev) {
    cancelAnimationFrame(prev);
    tiltRafMap.delete(el);
  }
  el.style.transform = '';
};

export default function TeamPage() {
  const snapshot = useSnapshot();
  const cms = useSiteContent();
  const teamData = cms.team;
  const CORE_MANAGERS = teamData.managers;
  const CORE_MEMBERS = teamData.members;
  const FACULTY_PROFILES = teamData.faculty;
  const WORKING_COMMITTEE_EDITORS = teamData.editors;
  const WORKING_COMMITTEE_TRACKS = teamData.tracks;
  const CHAPTER_PROMISES = teamData.promises;
  const VOLUNTEER_FAQS = teamData.faqs;
  const MARQUEE_VOICES = [
    ...CORE_MANAGERS.map((m) => ({
      quote: m.povQuote,
      who: m.name,
      role: `${m.role} · Epiphany p.${m.povPage}`,
    })),
    ...FACULTY_PROFILES.slice(0, 3).map((f) => ({
      quote: f.quote,
      who: f.fullName,
      role: `Faculty Mentor · Epiphany p.${f.epiphanyPage}`,
    })),
  ];
  const rootRef = useRef<HTMLDivElement>(null);
  const weekWrapRef = useRef<HTMLElement>(null);
  const weekTrackRef = useRef<HTMLDivElement>(null);
  const memberScrollRef = useRef<HTMLDivElement>(null);
  const memberBarRef = useRef<HTMLSpanElement>(null);
  const [expandedSlug, setExpandedSlug] = useState<string | null>(null);
  const [contribFilter, setContribFilter] = useState<'All' | WorkingContributor['kind']>('All');

  const handleDomainDossierChange = useCallback(() => {
    window.setTimeout(() => {
      ScrollTrigger.refresh();
    }, 380);
  }, []);

  usePageMeta(
    'Core team 2026-27',
    'Six managers, ten core members, five faculty mentors, the Epiphany editorial team, and the TCET-EWT working committee.',
  );

  const editorialCredits = [
    { name: 'Bhumi Sodagara', role: 'Magazine Head · Gamification in Education' },
    { name: 'Rishita Upadhyay', role: 'What if Talent Had No Address?' },
    { name: 'Sakshi Vishwakarma', role: 'Odyssey of Digital Learning' },
  ];
  const essayCredits = [
    { name: 'Tanishka Rai', role: 'One Chance to Learn, A Lifetime to Grow' },
    { name: 'Zoya Khan', role: 'Policy & Practice in Indian Education' },
    { name: 'Anushka Gawate', role: 'AI in Education: Boon or Challenge' },
    { name: 'Kirti Yadav', role: 'Khuli Kitabein, Khulte Darwaze' },
  ];
  const featureCredits = [
    { name: 'Mrs. Ritika Tiwari', role: 'Faculty · Education for All' },
    { name: 'Mr. Mahesh Biradar', role: 'Faculty · Bridging the Gap' },
    { name: 'Rudra Patel', role: 'Poster · Hidden Cost of Addiction' },
    { name: 'Simran Chauhan', role: 'Poster · Where Curiosity Leads' },
  ];
  const contributorColumns = [
    {
      id: 'editorial',
      eyebrow: 'Editorial team',
      count: String(editorialCredits.length).padStart(2, '0'),
      unit: 'editors',
      tone: 'orange' as const,
      items: editorialCredits,
    },
    {
      id: 'articles',
      eyebrow: 'Selected essays',
      count: String(essayCredits.length).padStart(2, '0'),
      unit: 'essays',
      tone: 'black' as const,
      items: essayCredits,
    },
    {
      id: 'features',
      eyebrow: 'Posters & faculty',
      count: String(featureCredits.length).padStart(2, '0'),
      unit: 'features',
      tone: 'cream' as const,
      items: featureCredits,
    },
  ];
  const workingCommitteeGallery = cms.pageImages.teamGallery;

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !rootRef.current) return;

    const ctx = gsap.context(() => {
      // 1. Opening statement rise + panoramic huddle shutter reveal
      gsap.from('.kf-open-rise', {
        y: 26,
        opacity: 0,
        duration: 0.72,
        stagger: 0.08,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
      });

      gsap.fromTo(
        '.kf-huddle-frame',
        { clipPath: 'inset(18% 0% 0% 0% round 18px)' },
        {
          clipPath: 'inset(0% 0% 0% 0% round 18px)',
          duration: 0.65,
          delay: 0.04,
          ease: 'power3.inOut',
          clearProps: 'clipPath',
        },
      );

      gsap.to('.kf-huddle-img', {
        scale: 1.07,
        y: -20,
        ease: 'none',
        scrollTrigger: {
          trigger: '#team-opening',
          start: 'top top',
          end: 'bottom top',
          scrub: 0.7,
        },
      });

      // Shared pinned horizontal rail for 10 Core Members (desktop AND mobile!)
      // with real 3D cylindrical ribbon + clipped outline parallax matching Even Sem Storyline.
      const wrap = weekWrapRef.current;
      const track = weekTrackRef.current;
      if (wrap && track) {
        const isDesktopView = window.innerWidth >= 1024;
        const cards = gsap.utils.toArray<HTMLElement>('.kf-member-card', track);
        const labels = cards.map((card) =>
          card.querySelector<HTMLElement>('.kf-member-outline'),
        );
        let cachedCenters: number[] = [];
        let cachedHalf = window.innerWidth / 2;
        let cachedTrackLeft = 0;
        let cachedDistance = 0;

        const measureCards = () => {
          cachedHalf = window.innerWidth / 2;
          const tr = track.getBoundingClientRect();
          const currentX = Number(gsap.getProperty(track, 'x')) || 0;
          cachedTrackLeft = tr.left - currentX;
          cachedCenters = cards.map((card) => card.offsetLeft + card.offsetWidth / 2);
          cachedDistance = Math.max(0, track.scrollWidth - window.innerWidth + (isDesktopView ? 88 : 48));
        };

        const drift3D = (progress: number) => {
          const currentX = -progress * cachedDistance;
          const baseLeft = cachedTrackLeft + currentX;
          for (let i = 0; i < cards.length; i += 1) {
            const card = cards[i];
            const center = baseLeft + (cachedCenters[i] ?? 0);
            const norm = Math.max(-1.4, Math.min(1.4, (center - cachedHalf) / cachedHalf));
            const abs = Math.abs(norm);

            if (isDesktopView) {
              const scale = 1 + 0.065 * Math.max(0, 1 - abs * 1.1);
              const ry = -norm * 14;
              const rx = -abs * 2.5;
              const rz = norm * 2.2;
              const z = -abs * abs * 64 + 34;
              const y = abs * abs * 14;
              card.style.transform = `translate3d(0,${y.toFixed(1)}px,${z.toFixed(1)}px) rotateY(${ry.toFixed(1)}deg) rotateX(${rx.toFixed(1)}deg) rotateZ(${rz.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
              const nextZ = String(Math.round(100 - abs * 40));
              if (card.style.zIndex !== nextZ) card.style.zIndex = nextZ;
            } else {
              // Lightweight 60fps GPU-only transform on mobile phones (zero perspective/blur churn!)
              const scale = 1 + 0.04 * Math.max(0, 1 - abs);
              const ry = -norm * 9;
              const y = abs * abs * 8;
              card.style.transform = `translate3d(0,${y.toFixed(1)}px,0) rotateY(${ry.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
            }

            const label = labels[i];
            if (label) {
              label.style.transform = `translate3d(${(norm * -7).toFixed(1)}px,0,0)`;
            }
          }
        };

        measureCards();
        gsap.to(track, {
          x: () => -cachedDistance,
          ease: 'none',
          force3D: true,
          scrollTrigger: {
            trigger: wrap,
            start: 'top top',
            end: () => `+=${Math.max(isDesktopView ? 1200 : 1400, cachedDistance)}`,
            scrub: isDesktopView ? 0.65 : 0.25,
            pin: true,
            anticipatePin: 1,
            refreshPriority: 10,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              drift3D(self.progress);
              if (memberBarRef.current) {
                memberBarRef.current.style.transform = `scaleX(${Math.max(0.06, self.progress).toFixed(3)})`;
              }
            },
            onRefresh: (self) => {
              measureCards();
              drift3D(self.progress);
            },
          },
        });
        drift3D(0);
      }

      // Desktop scroll scenes
      const mm = gsap.matchMedia();
      mm.add('(min-width: 1024px)', () => {
        // 2. Core Leaders dealing deck
        const leaderCards = gsap.utils.toArray<HTMLElement>('.kf-leader-card');
        const deckX = [160, 0, -160, 160, 0, -160];
        const deckRot = [-7, 4, 6, -5, -3, 7];
        leaderCards.forEach((card, i) => {
          gsap.fromTo(
            card,
            {
              x: deckX[i % deckX.length],
              y: 36 + (i % 3) * 14,
              rotate: deckRot[i % deckRot.length],
              scale: 0.92,
            },
            {
              x: 0,
              y: 0,
              rotate: 0,
              scale: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: '#leaders',
                start: 'top 86%',
                end: 'center 52%',
                scrub: 0.7,
              },
            },
          );
        });

        // 4. Faculty split outward-to-home names + 3D perspective portrait turn (zero overlap ever!)
        gsap.utils.toArray<HTMLElement>('.kf-coach-row').forEach((row, i) => {
          const first = row.querySelector('.kf-coach-first');
          const last = row.querySelector('.kf-coach-last');
          const photo = row.querySelector('.kf-coach-photo');
          const turnDir = i % 2 === 0 ? -24 : 24;

          if (first) {
            gsap.fromTo(
              first,
              { x: -64, opacity: 0.35 },
              {
                x: 0,
                opacity: 1,
                ease: 'none',
                scrollTrigger: { trigger: row, start: 'top 95%', end: 'center 58%', scrub: 0.7 },
              },
            );
          }
          if (last) {
            gsap.fromTo(
              last,
              { x: 64, opacity: 0.35 },
              {
                x: 0,
                opacity: 1,
                ease: 'none',
                scrollTrigger: { trigger: row, start: 'top 95%', end: 'center 58%', scrub: 0.7 },
              },
            );
          }
          if (photo) {
            gsap.fromTo(
              photo,
              {
                rotateY: turnDir,
                z: -56,
                scale: 0.9,
                clipPath: 'inset(0% 24% 0% 24% round 18px)',
              },
              {
                rotateY: 0,
                z: 0,
                scale: 1,
                clipPath: 'inset(0% 0% 0% 0% round 18px)',
                ease: 'none',
                scrollTrigger: { trigger: row, start: 'top 95%', end: 'center 58%', scrub: 0.7 },
              },
            );
          }
        });
      });

      // Mobile & tablet scroll choreography: dealing deck leaders + faculty shutter unclips
      mm.add('(max-width: 1023px)', () => {
        gsap.utils.toArray<HTMLElement>('.kf-leader-card').forEach((card, i) => {
          const fromX = i % 2 === 0 ? -24 : 24;
          const fromRot = i % 2 === 0 ? -3.4 : 3.4;
          gsap.fromTo(
            card,
            { x: fromX, y: 28, rotate: fromRot, scale: 0.94 },
            {
              x: 0,
              y: 0,
              rotate: 0,
              scale: 1,
              ease: 'none',
              scrollTrigger: { trigger: card, start: 'top 94%', end: 'top 54%', scrub: 0.6 },
            },
          );
        });

        gsap.utils.toArray<HTMLElement>('.kf-coach-row').forEach((row) => {
          const photo = row.querySelector('.kf-coach-photo');
          const heading = row.querySelector('h3');
          if (heading) {
            gsap.fromTo(
              heading,
              { x: -24, opacity: 0.5 },
              {
                x: 0,
                opacity: 1,
                ease: 'none',
                scrollTrigger: { trigger: row, start: 'top 92%', end: 'top 56%', scrub: 0.6 },
              },
            );
          }
          if (photo) {
            gsap.fromTo(
              photo,
              { clipPath: 'inset(0% 42% 0% 42% round 14px)', scale: 0.92 },
              {
                clipPath: 'inset(0% 0% 0% 0% round 14px)',
                scale: 1,
                ease: 'none',
                scrollTrigger: { trigger: row, start: 'top 92%', end: 'top 54%', scrub: 0.6 },
              },
            );
          }
        });
      });

      // Gentle entrance on Working Committee & Promises items
      gsap.from('.kf-wc-item', {
        y: 22,
        opacity: 0,
        duration: 0.55,
        stagger: 0.06,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
        scrollTrigger: { trigger: '#working-committee', start: 'top 84%', once: true },
      });

      // Kilnfield monumental 3-column spread ("WHAT IT COSTS" layout) fanning smoothly inward on scroll
      const contribCards = gsap.utils.toArray<HTMLElement>('.kf-contrib-col');
      if (contribCards.length === 3) {
        const mmContrib = gsap.matchMedia();
        mmContrib.add('(min-width: 1024px)', () => {
          gsap.fromTo(
            contribCards[0],
            { x: -72, y: 48, rotate: -3.2, rotateY: 12 },
            {
              x: 0,
              y: 0,
              rotate: 0,
              rotateY: 0,
              ease: 'none',
              scrollTrigger: { trigger: '#contributors', start: 'top 86%', end: 'center 52%', scrub: 0.65 },
            },
          );
          gsap.fromTo(
            contribCards[1],
            { y: 60, scale: 0.96 },
            {
              y: 0,
              scale: 1,
              ease: 'none',
              scrollTrigger: { trigger: '#contributors', start: 'top 86%', end: 'center 52%', scrub: 0.65 },
            },
          );
          gsap.fromTo(
            contribCards[2],
            { x: 72, y: 48, rotate: 3.2, rotateY: -12 },
            {
              x: 0,
              y: 0,
              rotate: 0,
              rotateY: 0,
              ease: 'none',
              scrollTrigger: { trigger: '#contributors', start: 'top 86%', end: 'center 52%', scrub: 0.65 },
            },
          );
        });
        mmContrib.add('(max-width: 1023px)', () => {
          contribCards.forEach((card, i) => {
            gsap.fromTo(
              card,
              { y: 36, x: i % 2 === 0 ? -16 : 16, opacity: 0.45 },
              {
                y: 0,
                x: 0,
                opacity: 1,
                ease: 'none',
                scrollTrigger: { trigger: card, start: 'top 92%', end: 'top 56%', scrub: 0.6 },
              },
            );
          });
        });
      }

      // Kilnfield electric-orange black wipe reveal across every promise headline (alternating L->R / R->L)
      gsap.utils.toArray<HTMLElement>('.kf-promise-row').forEach((row, i) => {
        const wipe = row.querySelector<HTMLElement>('.kf-promise-wipe');
        if (!wipe) return;
        const fromRight = i % 2 === 1;
        gsap.fromTo(
          wipe,
          {
            clipPath: fromRight
              ? 'inset(0% 0% 0% 100% round 4px)'
              : 'inset(0% 100% 0% 0% round 4px)',
          },
          {
            clipPath: 'inset(0% 0% 0% 0% round 4px)',
            ease: 'none',
            scrollTrigger: {
              trigger: row,
              start: 'top 86%',
              end: 'center 46%',
              scrub: 0.45,
            },
          },
        );
      });
    }, rootRef);

    ScrollTrigger.sort();
    ScrollTrigger.refresh();

    return () => ctx.revert();
  }, []);

  const contributorFilters: Array<'All' | WorkingContributor['kind']> = [
    'All',
    'Editorial',
    'Article',
    'Poster',
    'Faculty Article',
  ];
  const allContributors =
    teamData.contributors.length > 0 ? teamData.contributors : WORKING_COMMITTEE_CONTRIBUTORS;
  const filteredContributors =
    contribFilter === 'All'
      ? allContributors
      : allContributors.filter((c) => c.kind === contribFilter);
  const teamJumpLinks = [
    { href: '#leaders', label: 'Leaders' },
    { href: '#core-members', label: 'Core' },
    { href: '#domains', label: 'Domains' },
    { href: '#faculty', label: 'Faculty' },
    { href: '#working-committee', label: 'Committee' },
    { href: '#contributors', label: 'Contributors' },
  ];

  return (
    <div ref={rootRef} className="kf-surface overflow-x-clip bg-[#141414] text-[#ECE6D8]">
      {/* 1. KILNFIELD OPENING + FLOATING PILL CLEARANCE + PANORAMIC FULL-TEAM HUDDLE */}
      <section
        id="team-opening"
        className="w-full bg-[#141414] pb-12 pt-[100px] text-[#ECE6D8] sm:pt-[116px] lg:pb-16 lg:pt-[134px]"
      >
        <div className="spread">
          <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
            <div className="kf-open-rise min-w-0 lg:col-span-3 lg:pt-2">
              <p className="text-[13px] leading-snug text-[#A7A194]">
                {teamData.heroEyebrow}
              </p>
            </div>

            <div className="min-w-0 lg:col-span-9">
              <h1 className="kf-open-rise max-w-[23ch] font-kf-sentence text-[clamp(1.85rem,4.8vw,3.35rem)] leading-[1.03] text-[#ECE6D8]">
                {teamData.heroLead} {teamData.heroHighlight} {teamData.heroTrailing}
              </h1>
              <div className="kf-open-rise mt-7 flex flex-wrap items-center gap-6 sm:mt-9">
                <a href="#leaders" className="kf-cta-btn kf-cta-orange">
                  <span className="kf-cta-label">
                    <span>Meet the 6 leaders</span>
                    <span aria-hidden="true">Meet the 6 leaders</span>
                  </span>
                  <span className="kf-cta-circle" aria-hidden="true">
                    <ArrowUpRight className="kf-cta-arrow kf-cta-arrow-out" strokeWidth={2.2} />
                    <ArrowUpRight className="kf-cta-arrow kf-cta-arrow-in" strokeWidth={2.2} />
                  </span>
                </a>
                <a
                  href="#commitments"
                  className="inline-flex min-h-[44px] items-center text-[15px] font-medium text-[#ECE6D8] underline decoration-[#ECE6D8]/75 underline-offset-[6px] transition-colors hover:text-[#FF4D1F] hover:decoration-[#FF4D1F]"
                >
                  Read our four promises
                </a>
              </div>

              <nav
                aria-label="Jump to team section"
                className="kf-open-rise no-scrollbar mt-6 flex items-center gap-2 overflow-x-auto pb-1"
              >
                {teamJumpLinks.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    className="inline-flex min-h-[36px] shrink-0 items-center rounded-full border border-[#ECE6D8]/20 bg-[#1B1B19] px-3.5 font-mono-label text-[12px] text-[#ECE6D8]/85 transition-colors hover:border-[#FF4D1F] hover:bg-[#FF4D1F] hover:text-[#141414]"
                  >
                    {item.label}
                  </a>
                ))}
              </nav>
            </div>
          </div>

          <figure className="mt-7 sm:mt-8 lg:mt-10">
            <div className="kf-huddle-frame aspect-[16/10] w-full overflow-hidden rounded-[18px] bg-[#242422] sm:aspect-[16/9] lg:aspect-auto lg:h-[clamp(290px,48svh,470px)]">
              <img
                src={teamData.huddleImage}
                alt={teamData.huddleAlt}
                width={1200}
                height={520}
                decoding="async"
                fetchPriority="high"
                className="kf-huddle-img h-full w-full object-cover object-[50%_52%] will-change-transform"
              />
            </div>
            <figcaption className="mt-4 flex flex-wrap items-center justify-between gap-2 font-mono-label text-[13px] text-[#A7A194]">
              <span>Full orientation cohort · 24 Jul 2026 · TCET Auditorium</span>
              <SourceChip
                tone="dark"
                source="Epiphany 8.1 p.34"
                label="[p.34]"
                epiphanyPage={34}
                note="Group photograph of the 2026-27 cohort with Dr. Ela Agarkar, Dr. Nidhi Tiwari, and Mr. Mahesh Biradar."
              />
            </figcaption>
          </figure>
        </div>
      </section>

      {/* 2. SIX LEADERS IN THE CORE — ALTERNATING ORANGE / BLACK / CREAM CARDS WITH DIRECT INSTAGRAM LINKS */}
      <section
        id="leaders"
        aria-labelledby="leaders-heading"
        className="scroll-mt-24 w-full bg-[#F6F3EC] py-12 text-[#141414] sm:py-16 lg:py-28"
      >
        <div className="spread">
          <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <h2
                id="leaders-heading"
                className="font-kf text-[clamp(2.6rem,6vw,5rem)] leading-[0.9] text-[#141414]"
              >
                Core leaders
              </h2>
            </div>
            <p className="max-w-[38ch] text-[16px] leading-relaxed text-[#5C5A55] lg:col-span-5 lg:justify-self-end">
              Six managers running strategy, campus events, technical systems, socials, and Epiphany Vol. 8.1. Tap any portrait to read their POV, or tap IG to open their Instagram post.
            </p>
          </div>

          <div className="mt-8 grid gap-4 sm:mt-12 sm:grid-cols-2 sm:gap-5 lg:mt-14 lg:grid-cols-3">
            {CORE_MANAGERS.map((person) => {
              const style = MANAGER_CARD_TONES[person.tone];
              const isOpen = expandedSlug === person.slug;
              return (
                <article
                  key={person.slug}
                  className={cn(
                    'kf-leader-card touch-card-spring flex flex-col gap-3 rounded-[18px] p-5 pb-6 will-change-transform',
                    style.card,
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={cn('text-[14px] font-medium', style.muted)}>
                      {person.role} · {person.number}
                    </span>
                    <a
                      href={person.instagramUrl}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`Open ${person.name}'s core reveal post on Instagram`}
                      className={cn(
                        'inline-flex min-h-[34px] items-center gap-1 rounded-full border px-3 font-mono-label text-[12px] font-medium transition-colors',
                        style.igClass,
                      )}
                    >
                      <span>IG</span>
                      <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2} />
                    </a>
                  </div>

                  <h3 className="font-kf text-[clamp(1.6rem,2.3vw,2.05rem)] leading-[0.96] sm:min-h-[2.02em]">
                    {person.name}
                  </h3>

                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setExpandedSlug(isOpen ? null : person.slug)}
                    className={cn(
                      'group relative mt-1 aspect-[4/5] w-full overflow-hidden rounded-[12px] text-left focus-visible:outline-2 focus-visible:outline-offset-2',
                      style.slot,
                    )}
                  >
                    {isOpen ? (
                      <div className="flex h-full flex-col justify-between p-5">
                        <span className="font-mono-label text-[13px] opacity-80">
                          Manager&apos;s POV · {person.povSource}
                        </span>
                        <blockquote className="font-display text-[19px] leading-[1.35]">
                          &ldquo;{person.povQuote}&rdquo;
                        </blockquote>
                        <span className="font-mono-label text-[13px] underline underline-offset-[4px]">
                          Show portrait
                        </span>
                      </div>
                    ) : (
                      <>
                        <img
                          src={person.image}
                          alt={`${person.name}, ${person.role}`}
                          width={512}
                          height={640}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-[#141414]/92 px-3 py-1 font-mono-label text-[11.5px] font-medium text-[#ECE6D8] ring-1 ring-[#ECE6D8]/22 transition-colors group-hover:bg-[#FF4D1F] group-hover:text-[#141414] group-hover:ring-[#FF4D1F]"
                        >
                          Read POV
                        </span>
                        <span className="sr-only">Read {person.name}&apos;s quote from Epiphany</span>
                      </>
                    )}
                  </button>

                  <p className={cn('pt-1 font-mono-label text-[13px]', style.muted)}>
                    {person.scheduleMeta}
                  </p>
                  <p className="text-[15px] leading-snug">{person.summary}</p>

                  <div className="mt-auto flex flex-wrap gap-1.5 pt-2">
                    {person.tags.map((tag) => (
                      <span key={tag} className="kf-tag opacity-85">
                        {tag}
                      </span>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 2B. CORE MEMBERS — 3D PERSPECTIVE PINNED HORIZONTAL SCROLL (DESKTOP & MOBILE) */}
      <section
        id="core-members"
        ref={weekWrapRef}
        aria-labelledby="members-heading"
        className="scroll-mt-24 flex min-h-svh w-full flex-col justify-center overflow-hidden bg-[#141414] pb-4 pt-[72px] text-[#ECE6D8] lg:pb-8 lg:pt-[82px]"
      >
        <div className="spread">
          <div className="grid gap-2 lg:grid-cols-12 lg:items-end lg:gap-6">
            <div className="lg:col-span-7">
              <h2
                id="members-heading"
                className="font-kf text-[clamp(2rem,5.6vw,4.6rem)] leading-[0.9] text-[#ECE6D8]"
              >
                Core
                <br />
                members
              </h2>
            </div>
            <p className="max-w-[38ch] text-[13.5px] leading-snug text-[#A7A194] lg:col-span-5 lg:justify-self-end lg:text-[16px] lg:leading-relaxed">
              Deputy heads and portfolio leads running records, visuals, partnerships, tech, culture, and logistics. Scroll to glide across the roster.
            </p>
          </div>
        </div>

        <div
          ref={memberScrollRef}
          className="kf-stage-3d rail-3d no-scrollbar mt-2 overflow-visible px-5 pb-3 pt-1 lg:mt-5 lg:px-11 lg:pb-6 lg:pt-2"
        >
          <div
            ref={weekTrackRef}
            className="kf-preserve-3d rail-3d-track flex w-max gap-6 pr-16 lg:gap-14 lg:pr-28 will-change-transform"
          >
            {CORE_MEMBERS.map((member, idx) => {
              const isEven = idx % 2 === 1;
              const titleParts = splitMemberRoleTitle(member.role);
              const mainLen = titleParts.main.length;
              return (
                <article
                  key={member.slug}
                  className="kf-member-card kf-preserve-3d relative grid w-[240px] shrink-0 snap-center content-start gap-1.5 sm:w-[276px] lg:w-[290px] lg:gap-2 will-change-transform"
                >
                  <div className="relative flex min-h-[60px] w-full flex-col items-center justify-end gap-1 overflow-x-clip px-2 pb-0.5 pt-1 sm:min-h-[66px] lg:min-h-[68px]">
                    <span
                      aria-hidden="true"
                      className={cn(
                        'block select-none font-mono-label text-[11px] font-semibold uppercase leading-[1.2] tracking-[0.2em]',
                        titleParts.isDeputy ? 'text-[#FF4D1F]' : 'text-[#A7A194]',
                      )}
                    >
                      {titleParts.kicker}
                    </span>
                    <span
                      aria-hidden="true"
                      className={cn(
                        'kf-member-outline kf-outline-card pointer-events-none block select-none text-center leading-[1.1] will-change-transform',
                        mainLen >= 14
                          ? 'text-[18.5px] sm:text-[20px] lg:text-[20.5px]'
                          : mainLen >= 12
                            ? 'text-[20.5px] sm:text-[22.5px] lg:text-[23px]'
                            : mainLen >= 9
                              ? 'text-[24px] sm:text-[26px] lg:text-[27px]'
                              : 'text-[27px] sm:text-[31px] lg:text-[33px]',
                      )}
                    >
                      {titleParts.main}
                    </span>
                  </div>

                  <div
                    onMouseMove={(e) => applyTilt3D(e, 7, 14)}
                    onMouseLeave={resetTilt3D}
                    className={cn(
                      'kf-tilt-3d relative z-10 w-full overflow-hidden rounded-[18px] shadow-[0_28px_60px_rgba(0,0,0,0.52)] hover:shadow-[0_38px_72px_rgba(0,0,0,0.65)]',
                      isEven ? 'aspect-square' : 'aspect-[4/5]',
                      MEMBER_SLOT_BG[member.photoTone] ?? 'bg-[#242422]',
                    )}
                  >
                    <img
                      src={member.image}
                      alt={`${member.name}, ${member.role}`}
                      width={512}
                      height={640}
                      loading="lazy"
                      decoding="async"
                      className={cn(
                        'h-full w-full object-cover transition-transform duration-500 hover:scale-[1.03]',
                        isEven ? 'object-[50%_22%]' : 'object-top',
                      )}
                    />
                  </div>

                  <div className="relative z-10 mt-1 flex items-center justify-between gap-2">
                    <span className="font-mono-label text-[13px] font-medium text-[#FF4D1F]">
                      {member.number} · {member.deskLabel}
                    </span>
                    <a
                      href={member.instagramUrl}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`Open ${member.name}'s core reveal post on Instagram`}
                      className="inline-flex min-h-[34px] items-center gap-0.5 rounded-full border border-[#ECE6D8]/25 bg-[#ECE6D8]/10 px-2.5 font-mono-label text-[12px] text-[#ECE6D8] transition-colors hover:border-[#FF4D1F] hover:bg-[#FF4D1F] hover:text-[#141414]"
                    >
                      <span>IG</span>
                      <ArrowUpRight aria-hidden="true" className="h-3 w-3" strokeWidth={2} />
                    </a>
                  </div>
                  <h3 className="relative z-10 font-kf text-[22px] leading-[0.98] text-[#ECE6D8]">
                    {member.name}
                  </h3>
                  <p className="relative z-10 text-[14px] font-medium text-[#ECE6D8]/85">
                    {member.role}
                  </p>
                  <p className="relative z-10 max-w-[30ch] text-[14px] leading-snug text-[#A7A194]">
                    {member.summary}
                  </p>
                </article>
              );
            })}
          </div>
        </div>

        {/* Hairline scroll progress bar matching Even Sem Storyline */}
        <div className="spread mt-2 flex items-center gap-3">
          <span className="shrink-0 font-mono-label text-[11px] uppercase tracking-[0.08em] text-[#A7A194]">
            01 - {String(CORE_MEMBERS.length).padStart(2, '0')}
          </span>
          <div className="relative h-[2px] flex-1 overflow-hidden rounded-full bg-[#ECE6D8]/16">
            <span
              ref={memberBarRef}
              className="block h-full w-full origin-left bg-[#FF4D1F]"
              style={{ transform: 'scaleX(0.06)' }}
            />
          </div>
          <span className="shrink-0 font-mono-label text-[11px] uppercase tracking-[0.08em] text-[#FF4D1F]">
            Scroll →
          </span>
        </div>

      </section>
      {/* 3. DOMAIN-SCROLLABLE 3D DECK — CLICK FRONT CARD TO REVEAL HEAD, DEPUTY, TEAM PHOTO & DESCRIPTION */}
      <DomainDeck onDossierChange={handleDomainDossierChange} />

      {/* 4. TEACHERS & FACULTY — STAGGERED LEFT/RIGHT SPLIT NAMES + CENTER PORTRAIT UNCLIP */}
      <section
        id="faculty"
        aria-labelledby="faculty-heading"
        className="scroll-mt-24 w-full border-t border-[#A7A194]/25 bg-[#141414] py-20 text-[#ECE6D8] lg:py-28"
      >
        <div className="spread">
          <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <h2
                id="faculty-heading"
                className="font-kf text-[clamp(2.5rem,5.6vw,4.6rem)] leading-[0.9] text-[#ECE6D8]"
              >
                Faculty &amp;
                <br />
                mentors
              </h2>
            </div>
            <p className="max-w-[38ch] text-[16px] leading-relaxed text-[#A7A194] lg:col-span-5 lg:justify-self-end">
              The teachers, programme officers, and institutional leaders guiding TCET-EWT across Epiphany Vol. 8.1 pages 5 to 7, 34, and 48.
            </p>
          </div>

          <div className="mt-16 border-t border-[#A7A194]/30">
            {FACULTY_PROFILES.map((teacher) => (
              <article
                key={teacher.slug}
                className="kf-coach-row flex flex-col gap-6 border-b border-[#A7A194]/30 py-10 lg:py-14"
              >
                {/* Unified asymmetric lockup so names and portrait NEVER collide at any width */}
                <div
                  className={cn(
                    'kf-stage-3d flex items-center justify-between gap-4 lg:justify-center lg:gap-10 xl:gap-12',
                    teacher.offsetClass,
                  )}
                >
                  <span className="kf-coach-first hidden whitespace-nowrap font-kf text-[clamp(1.85rem,3.6vw,3.75rem)] leading-[0.92] text-[#ECE6D8] will-change-transform lg:inline-block">
                    {teacher.firstName}
                  </span>

                  <h3 className="font-kf text-[clamp(1.75rem,7vw,2.6rem)] leading-[0.94] text-[#ECE6D8] lg:hidden">
                    {teacher.firstName}
                    <br />
                    {teacher.lastName}
                  </h3>

                  <div className="kf-coach-photo shrink-0 will-change-transform">
                    <div
                      onMouseMove={(e) => applyTilt3D(e, 9, 18)}
                      onMouseLeave={resetTilt3D}
                      className="kf-tilt-3d aspect-[4/5] w-[104px] overflow-hidden rounded-[14px] bg-[#242422] shadow-[0_24px_48px_rgba(0,0,0,0.45)] lg:w-[196px] lg:rounded-[18px]"
                    >
                      {teacher.image ? (
                        <img
                          src={teacher.image}
                          alt={`${teacher.fullName}, ${teacher.role}`}
                          width={196}
                          height={245}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover object-[50%_18%]"
                        />
                      ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center bg-[#232321] text-[#ECE6D8]">
                          <span className="font-kf text-[34px] text-[#FF4D1F] lg:text-[52px]">
                            {teacher.monogram}
                          </span>
                          <span className="mt-2 font-mono-label text-[13px] text-[#A7A194]">
                            p.{teacher.epiphanyPage}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  <span className="kf-coach-last hidden whitespace-nowrap font-kf text-[clamp(1.85rem,3.6vw,3.75rem)] leading-[0.92] text-[#ECE6D8] will-change-transform lg:inline-block">
                    {teacher.lastName}
                  </span>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-8">
                  <p className="text-[14px] leading-relaxed text-[#A7A194] sm:max-w-[44ch]">
                    <span className="font-medium text-[#ECE6D8]">{teacher.fullName}</span> · {teacher.role}{' '}
                    <SourceChip
                      tone="dark"
                      source={teacher.source}
                      label={`[p.${teacher.epiphanyPage}]`}
                      epiphanyPage={teacher.epiphanyPage}
                    />
                  </p>

                  <blockquote className="text-[15px] leading-relaxed text-[#ECE6D8] sm:max-w-[40ch] sm:text-right">
                    &ldquo;{teacher.quote}&rdquo;
                  </blockquote>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 5. WORKING COMMITTEE — ELECTRIC ORANGE BAND + FULL CONTRIBUTORS DIRECTORY */}
      <section
        id="working-committee"
        aria-labelledby="wc-heading"
        className="scroll-mt-24 w-full bg-[#FF4D1F] py-20 text-[#141414] lg:py-28"
      >
        <div className="spread">
          <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <p className="font-mono-label text-[13px] font-semibold text-[#141414]/85">
                Behind every drive &amp; issue
              </p>
              <h2
                id="wc-heading"
                className="mt-3 font-kf text-[clamp(2.5rem,5.6vw,4.6rem)] leading-[0.9] text-[#141414]"
              >
                Working
                <br />
                committee
              </h2>
            </div>
            <p className="max-w-[42ch] text-[16px] leading-relaxed text-[#141414]/90 lg:col-span-5 lg:justify-self-end">
              Beyond the 16 core roles, a full working committee of student writers, designers, school volunteers, street-play actors, and Bhajan Sandhya singers powers every TCET-EWT drive.
            </p>
          </div>

          <div className="mt-14 grid gap-10 lg:grid-cols-12 lg:items-start">
            {/* Editorial team portraits + cohort card */}
            <div className="lg:col-span-7">
              <p className="font-mono-label text-[13px] font-semibold text-[#141414]/85">
                Editorial team · Led by Magazine Head Bhumi Sodagara (Core leader above) · Epiphany p.46
              </p>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                {WORKING_COMMITTEE_EDITORS.map((editor) => (
                  <figure
                    key={editor.name}
                    className="kf-wc-item touch-card-spring flex flex-col overflow-hidden rounded-[18px] bg-[#141414] p-3 text-[#ECE6D8]"
                  >
                    <div className="aspect-[4/5] w-full overflow-hidden rounded-[12px] bg-[#242422]">
                      <img
                        src={editor.image}
                        alt={editor.alt}
                        width={320}
                        height={400}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover object-top"
                      />
                    </div>
                    <figcaption className="mt-3 px-1 pb-1">
                      <p className="font-kf text-[17px] leading-tight text-[#ECE6D8]">
                        {editor.name}
                      </p>
                      <p className="mt-1 text-[13px] text-[#A7A194]">{editor.role}</p>
                    </figcaption>
                  </figure>
                ))}
              </div>

              {/* Cohort card representing all working-committee volunteers photographed on p.34 */}
              <Link
                to="/epiphany?page=34"
                className="kf-wc-item group mt-5 grid overflow-hidden rounded-[18px] bg-[#141414] text-[#ECE6D8] sm:grid-cols-12"
              >
                <div className="aspect-[16/9] overflow-hidden bg-[#242422] sm:col-span-5 sm:aspect-auto">
                  <img
                    src={cms.pageImages.teamWorkingCommitteeCohort}
                    alt="Working committee volunteers of TCET-EWT photographed together on the TCET staircase"
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover object-[50%_24%] transition-transform duration-500 group-hover:scale-[1.04]"
                  />
                </div>
                <div className="flex flex-col justify-center p-5 sm:col-span-7">
                  <span className="font-mono-label text-[13px] text-[#FF4D1F]">
                    Full cohort · Epiphany p.34 &amp; p.41
                  </span>
                  <p className="mt-2 font-kf text-[20px] leading-tight text-[#ECE6D8]">
                    Every Saturday volunteer &amp; eight singers
                  </p>
                  <p className="mt-2 text-[14px] leading-snug text-[#A7A194]">
                    See the entire orientation room on p.34 and our Gateway of India Bhajan Sandhya group on p.41.
                  </p>
                </div>
              </Link>

              {/* Additional real working committee photographs across drives */}
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {workingCommitteeGallery.map((shot) => (
                  <figure
                    key={shot.src}
                    className="kf-wc-item overflow-hidden rounded-[14px] bg-[#141414] p-2 text-[#ECE6D8]"
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden rounded-[9px] bg-[#242422]">
                      <img
                        src={shot.src}
                        alt={shot.alt}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover object-top transition-transform duration-500 hover:scale-[1.04]"
                      />
                    </div>
                    <figcaption className="mt-2 px-1 pb-0.5 font-mono-label text-[12px] text-[#ECE6D8]/85">
                      {shot.label}
                    </figcaption>
                  </figure>
                ))}
              </div>
            </div>

            {/* 4 Working Committee volunteer crews */}
            <div className="lg:col-span-5">
              <p className="font-mono-label text-[13px] font-semibold text-[#141414]/85">
                Four open volunteer crews
              </p>
              <ol className="mt-5 divide-y divide-[#141414]/25 border-y border-[#141414]/25">
                {WORKING_COMMITTEE_TRACKS.map((track) => (
                  <li key={track.code} className="kf-wc-item flex items-start gap-4 py-4">
                    <span className="mt-0.5 font-mono-label text-[13px] font-semibold text-[#141414]">
                      {track.code}
                    </span>
                    <div>
                      <h3 className="font-kf text-[19px] leading-tight text-[#141414]">
                        {track.title}
                      </h3>
                      <p className="mt-1 text-[14px] leading-snug text-[#141414]/85">
                        {track.detail}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>

              <div className="mt-7">
                <a
                  href="#join-team"
                  className="kf-pill bg-[#141414] text-[#ECE6D8] hover:bg-[#2A2A28]"
                >
                  Join the working committee →
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5B. KILNFIELD MONUMENTAL 3-COLUMN "PRINTED CREDITS" BAND (ORANGE / BLACK / CREAM) */}
      <section
        id="contributors"
        aria-labelledby="contributors-heading"
        className="w-full overflow-x-clip bg-[#141414] pb-0 pt-20 text-[#ECE6D8] lg:pt-28"
      >
        <div className="spread pb-14 lg:pb-16">
          <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
            <h2
              id="contributors-heading"
              className="font-kf text-[clamp(2.5rem,5.8vw,4.9rem)] leading-[0.88] text-[#ECE6D8] lg:col-span-7"
            >
              Printed
              <br />
              credits
            </h2>
            <p className="max-w-[38ch] text-[16px] leading-relaxed text-[#A7A194] lg:col-span-5 lg:justify-self-end">
              Selected editors, student essayists, poster makers, and faculty authors published in Epiphany Vol. 8.1.
            </p>
          </div>
        </div>

        <div className="kf-stage-3d grid w-full grid-cols-1 gap-4 px-5 pb-16 sm:px-8 lg:grid-cols-3 lg:gap-0 lg:px-0 lg:pb-0">
          {contributorColumns.map((col) => {
            const isOrange = col.tone === 'orange';
            const isCream = col.tone === 'cream';
            const bgClass = isOrange
              ? 'bg-[#FF4D1F] text-[#141414]'
              : isCream
                ? 'bg-[#ECE6D8] text-[#141414]'
                : 'bg-[#141414] text-[#ECE6D8] border border-[#ECE6D8]/12 lg:border-y lg:border-x-0';
            const eyebrowClass = isOrange
              ? 'text-[#141414]/85'
              : isCream
                ? 'text-[#5C5A55]'
                : 'text-[#ECE6D8]/80';
            const ruleClass = isOrange
              ? 'border-[#141414]/35'
              : isCream
                ? 'border-[#141414]/25'
                : 'border-[#ECE6D8]/22';
            const subClass = isOrange
              ? 'text-[#141414]/80'
              : isCream
                ? 'text-[#5C5A55]'
                : 'text-[#A7A194]';

            return (
              <article
                key={col.id}
                className={cn(
                  'kf-contrib-col flex flex-col justify-start rounded-[6px] px-6 py-8 sm:px-8 sm:py-10 lg:min-h-[540px] lg:rounded-none lg:px-10 lg:py-12 will-change-transform',
                  bgClass,
                )}
              >
                <div>
                  <p className={cn('text-[14px] font-semibold tracking-[-0.01em]', eyebrowClass)}>
                    {col.eyebrow}
                  </p>
                </div>

                <div className="mt-10 lg:mt-24">
                  <div className="flex items-baseline gap-3 pb-6">
                    <span className="font-kf text-[clamp(3.6rem,6.2vw,5.4rem)] leading-[0.86] tabular-nums">
                      {col.count}
                    </span>
                    <span className={cn('text-[15px] font-medium', eyebrowClass)}>
                      {col.unit}
                    </span>
                  </div>

                  <ul className={cn('divide-y border-t', ruleClass, isOrange ? 'divide-[#141414]/35' : isCream ? 'divide-[#141414]/25' : 'divide-[#ECE6D8]/22')}>
                    {col.items.map((person) => (
                      <li key={person.name} className="py-3.5">
                        <p className="text-[15.5px] font-semibold leading-tight">
                          {person.name}
                        </p>
                        <p className={cn('mt-1 text-[13.5px] leading-snug', subClass)}>
                          {person.role}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            );
          })}
        </div>

        {/* Full filterable Epiphany Vol. 8.1 contributor index (WORKING_COMMITTEE_CONTRIBUTORS) */}
        <div className="spread py-16 lg:py-20">
          <div className="flex flex-col justify-between gap-6 border-b border-[#ECE6D8]/20 pb-8 lg:flex-row lg:items-end">
            <div className="min-w-0">
              <p className="font-mono-label text-[12.5px] font-medium text-[#FF4D1F]">
                Epiphany Vol. 8.1 · Full index
              </p>
              <h3 className="mt-2 font-kf text-[clamp(1.75rem,3.4vw,2.75rem)] leading-[0.94] text-[#ECE6D8]">
                Contributor directory
              </h3>
            </div>

            <div
              role="tablist"
              aria-label="Filter contributors by kind"
              className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0"
            >
              {contributorFilters.map((filter) => {
                const active = contribFilter === filter;
                const count =
                  filter === 'All'
                    ? allContributors.length
                    : allContributors.filter((c) => c.kind === filter).length;
                return (
                  <button
                    key={filter}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setContribFilter(filter)}
                    className={cn(
                      'inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full border px-3.5 font-mono-label text-[12px] font-medium transition-colors',
                      active
                        ? 'border-[#FF4D1F] bg-[#FF4D1F] text-[#141414]'
                        : 'border-[#ECE6D8]/22 bg-[#1B1B19] text-[#ECE6D8]/85 hover:border-[#ECE6D8]/55',
                    )}
                  >
                    <span>{filter}</span>
                    <span className={cn('text-[11px]', active ? 'text-[#141414]/75' : 'text-[#A7A194]')}>
                      {String(count).padStart(2, '0')}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <ul className="divide-y divide-[#ECE6D8]/15 border-b border-[#ECE6D8]/15">
            {filteredContributors.map((item) => (
              <li
                key={`${item.name}-${item.page}`}
                className="grid gap-2 py-4 transition-colors hover:bg-[#ECE6D8]/[0.03] sm:grid-cols-12 sm:items-center sm:gap-4 sm:px-2"
              >
                <div className="sm:col-span-3">
                  <p className="text-[15px] font-semibold text-[#ECE6D8]">{item.name}</p>
                  <p className="font-mono-label text-[12px] text-[#A7A194]">{item.division}</p>
                </div>

                <p className="text-[14.5px] leading-snug text-[#ECE6D8]/85 sm:col-span-5">
                  {item.work}
                </p>

                <div className="flex items-center justify-between gap-3 sm:col-span-4 sm:justify-end">
                  <span className="inline-flex items-center rounded-full border border-[#ECE6D8]/22 px-2.5 py-0.5 font-mono-label text-[11.5px] text-[#ECE6D8]/80">
                    {item.kind}
                  </span>
                  <Link
                    to={`/epiphany?page=${item.page}`}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[#FF4D1F]/50 px-3 font-mono-label text-[12px] font-medium text-[#FF4D1F] transition-colors hover:bg-[#FF4D1F] hover:text-[#141414]"
                  >
                    <span>p.{item.page}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 6. KILNFIELD "FROM THE TOUCHLINE" INFINITE MARQUEE OF VERBATIM VOICES */}
      <section
        id="voices"
        aria-labelledby="voices-heading"
        className="w-full overflow-hidden bg-[#F6F3EC] py-20 text-[#141414] lg:py-24"
      >
        <div className="spread">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2
              id="voices-heading"
              className="font-kf text-[clamp(2.4rem,5.4vw,4.4rem)] leading-[0.9] text-[#141414]"
            >
              Voices from
              <br />
              the chapter
            </h2>
            <p className="max-w-[36ch] text-[15px] leading-relaxed text-[#5C5A55]">
              Verbatim reflections from all six managers and three faculty mentors printed in Epiphany Vol. 8.1. Hover or focus to pause.
            </p>
          </div>
        </div>

        <div className="kf-marquee-wrap mt-12 overflow-hidden">
          <ul className="kf-marquee-track gap-5 pr-5">
            {[...MARQUEE_VOICES, ...MARQUEE_VOICES].map((v, idx) => (
              <li
                key={`${v.who}-${idx}`}
                aria-hidden={idx >= MARQUEE_VOICES.length}
                className="flex w-[310px] shrink-0 flex-col justify-between rounded-[18px] bg-[#141414] p-6 text-[#ECE6D8] sm:w-[370px]"
              >
                <blockquote className="font-display text-[19px] leading-[1.35]">
                  &ldquo;{v.quote}&rdquo;
                </blockquote>
                <div className="mt-6 border-t border-[#ECE6D8]/15 pt-4">
                  <p className="font-kf text-[16px] text-[#ECE6D8]">{v.who}</p>
                  <p className="mt-0.5 font-mono-label text-[12px] text-[#FF4D1F]">{v.role}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 7. KILNFIELD ELECTRIC-ORANGE "FOUR PROMISES" — FULL EDGE-TO-EDGE BLACK SCROLL-WIPE */}
      <section
        id="commitments"
        aria-labelledby="commitments-heading"
        className="w-full overflow-x-clip bg-[#FF4D1F] py-20 text-[#141414] lg:py-28"
      >
        <div className="w-full px-4 sm:px-8 lg:px-10">
          <div className="grid gap-6 pb-10 lg:grid-cols-12 lg:items-end lg:pb-14">
            <h2
              id="commitments-heading"
              className="font-kf text-[clamp(2.4rem,5.4vw,4.4rem)] leading-[0.9] text-[#141414] lg:col-span-7"
            >
              Four
              <br />
              promises
            </h2>
            <p className="max-w-[38ch] text-[16px] leading-relaxed text-[#141414]/90 lg:col-span-5 lg:justify-self-end">
              How TCET-EWT runs every odd and even semester under the UGC Lifelong Learning &amp; Extension mandate.
            </p>
          </div>

          <ol className="divide-y divide-[#141414] border-y border-[#141414]">
            {CHAPTER_PROMISES.map((item) => (
              <li
                key={item.headline}
                className="kf-promise-row py-8 sm:py-10 lg:py-12"
              >
                <div className="relative inline-block max-w-full align-top">
                  {/* Base layer: giant edge-to-edge black headline directly on orange */}
                  <p className="font-kf px-2 py-2 text-[clamp(1.85rem,5.4vw,5.4rem)] leading-[0.86] tracking-[-0.045em] text-[#141414] sm:whitespace-nowrap sm:px-3.5 sm:py-2.5">
                    {item.headline}
                  </p>
                  {/* Scroll-wiped overlay: solid black band inverting letters to cream */}
                  <p
                    aria-hidden="true"
                    className="kf-promise-wipe pointer-events-none absolute inset-0 rounded-[4px] bg-[#141414] px-2 py-2 font-kf text-[clamp(1.85rem,5.4vw,5.4rem)] leading-[0.86] tracking-[-0.045em] text-[#ECE6D8] sm:whitespace-nowrap sm:px-3.5 sm:py-2.5"
                  >
                    {item.headline}
                  </p>
                </div>

                <p className="mt-5 max-w-[36ch] text-[15px] leading-snug text-[#141414]/90 sm:ml-auto lg:mr-[14%]">
                  {item.detail}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 8. "VOLUNTEERS ASK" FAQ ACCORDION */}
      <section
        id="faq"
        aria-labelledby="faq-heading"
        className="w-full bg-[#ECE6D8] py-20 text-[#141414] lg:py-28"
      >
        <div className="spread grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-12">
          <div className="min-w-0 lg:col-span-5">
            <h2
              id="faq-heading"
              className="font-kf text-[clamp(1.9rem,3.1vw,2.85rem)] leading-[0.96] break-words text-[#141414]"
            >
              Volunteers
              <br />
              ask
            </h2>
            <p className="mt-4 max-w-[34ch] text-[16px] leading-relaxed text-[#5C5A55]">
              Straight answers on joining the working committee, Saturday timings, credits, and writing for Epiphany.
            </p>
          </div>

          <div className="min-w-0 divide-y divide-[#141414]/20 border-y border-[#141414]/20 lg:col-span-7">
            {VOLUNTEER_FAQS.map((item) => (
              <details key={item.q} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-left text-[18px] font-medium leading-snug text-[#141414] marker:hidden">
                  <span>{item.q}</span>
                  <span
                    aria-hidden="true"
                    className="faq-plus flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#141414]/25 transition-transform duration-200"
                  >
                    <Plus className="h-4 w-4" strokeWidth={2} />
                  </span>
                </summary>
                <p className="mt-3 max-w-[60ch] pr-10 text-[15.5px] leading-relaxed text-[#5C5A55]">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* 9. KILNFIELD GIANT 3-ROW KINETIC MARQUEE CTA + QUICK 5-FIELD JOIN */}
      <section
        id="join-team"
        aria-labelledby="join-team-heading"
        className="w-full overflow-hidden bg-[#141414] pb-20 pt-16 text-[#ECE6D8] lg:pb-28 lg:pt-24"
      >
        <h2 id="join-team-heading" className="sr-only">
          Join TCET-EWT Students&apos; Chapter
        </h2>

        <div aria-hidden="true" className="select-none space-y-1 overflow-hidden border-b border-[#A7A194]/20 pb-12 lg:pb-16">
          <div className="kf-cta-marquee kf-cta-row-a font-kf text-[clamp(2.8rem,7.8vw,6.8rem)] leading-[0.9] text-[#ECE6D8]">
            {Array.from({ length: 6 }).map((_, i) => (
              <span key={i} className="pr-10">Show up Saturday.</span>
            ))}
          </div>
          <div className="kf-cta-marquee kf-cta-row-b font-kf text-[clamp(2.8rem,7.8vw,6.8rem)] leading-[0.9] text-[#FF4D1F]">
            {Array.from({ length: 6 }).map((_, i) => (
              <span key={i} className="pr-10">Write for Epiphany.</span>
            ))}
          </div>
          <div className="kf-cta-marquee kf-cta-row-c font-kf text-[clamp(2.8rem,7.8vw,6.8rem)] leading-[0.9] text-[#ECE6D8]">
            {Array.from({ length: 6 }).map((_, i) => (
              <span key={i} className="pr-10">Own the journey.</span>
            ))}
          </div>
        </div>

        <div className="spread mt-12 grid gap-6 border-t border-[#ECE6D8]/12 pt-10 md:grid-cols-3 md:items-start">
          <div>
            <p className="font-mono-label text-[13px] text-[#FF4D1F]">The campus desk</p>
            <p className="mt-2 text-[15.5px] leading-relaxed text-[#ECE6D8]">
              A Block, Thakur Educational Campus, Kandivali East, Mumbai 400101
            </p>
          </div>
          <div>
            <p className="font-mono-label text-[13px] text-[#FF4D1F]">Active cycle</p>
            <p className="mt-2 text-[15.5px] leading-relaxed text-[#A7A194]">
              Odd &amp; Even Semesters · {snapshot.site.volume}
            </p>
          </div>
          <div className="md:justify-self-end">
            <a
              href="#contact"
              className="kf-pill bg-[#FF4D1F] text-[#141414] hover:bg-[#E63E12]"
            >
              Join in five fields ↓
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
