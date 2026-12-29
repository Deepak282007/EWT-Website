import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useSiteContent } from '@/lib/cms-store';
import { usePageMeta } from '@/hooks/usePageMeta';
import { SourceChip } from '@/components/SourceChip';
import type { StoryChapter } from '@/types/snapshot';
import { cn, getSafePublicImage } from '@/lib/utils';

gsap.registerPlugin(ScrollTrigger);

const CATEGORIES: Array<'All' | StoryChapter['category']> = [
  'All',
  'Campus',
  'Outreach',
  'Awareness',
  'Creative',
  'Community',
];

const BADGE_COLORS = [
  'bg-espresso text-cream',
  'bg-mustard text-espresso',
  'bg-coral text-espresso',
  'bg-sky-chip text-espresso',
  'bg-sage-chip text-espresso',
] as const;

const CARD_TITLE_FONT = 'font-poster uppercase text-[32px] leading-[0.92] tracking-[-0.015em]';

const TILTS = [
  'md:-rotate-[1.2deg]',
  'md:rotate-[1.1deg]',
  'md:-rotate-[0.8deg]',
  'md:rotate-[1.3deg]',
  'md:-rotate-[1.1deg]',
] as const;

export default function StoriesPage() {
  const cms = useSiteContent();
  const [filter, setFilter] = useState<'All' | StoryChapter['category']>('All');
  const rootRef = useRef<HTMLDivElement>(null);

  usePageMeta(
    'Stories',
    'Ten 2026-27 chapters from Epiphany Vol. 8.1 styled as a cut-paper zine lookbook.',
  );

  const visible =
    filter === 'All'
      ? cms.storyChapters
      : cms.storyChapters.filter((chapter) => chapter.category === filter);

  const leadChapter = visible[0] ?? null;
  const restChapters = visible.slice(1);
  const leadHero =
    leadChapter && leadChapter.consentVerified ? getSafePublicImage(leadChapter.heroImage) : null;

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !rootRef.current) return;
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add('(min-width: 768px)', () => {
        const cards = gsap.utils.toArray<HTMLElement>('.zine-card');
        const fromRot = [-14, 12, -10, 14, -12];
        cards.forEach((card, i) => {
          gsap.fromTo(
            card,
            { y: 50, rotation: fromRot[i % fromRot.length], opacity: 0.35 },
            {
              y: 0,
              rotation: i % 2 === 0 ? -1.1 : 1.1,
              opacity: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: card,
                start: 'top 95%',
                end: 'top 52%',
                scrub: 0.6,
              },
            },
          );
        });
      });

      mm.add('(max-width: 767px)', () => {
        const cards = gsap.utils.toArray<HTMLElement>('.zine-card');
        const fromRot = [-6, 5.5, -5, 6, -5.5];
        cards.forEach((card, i) => {
          gsap.fromTo(
            card,
            { y: 34, rotation: fromRot[i % fromRot.length], scale: 0.94, opacity: 0.55 },
            {
              y: 0,
              rotation: i % 2 === 0 ? -1 : 1,
              scale: 1,
              opacity: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: card,
                start: 'top 95%',
                end: 'top 60%',
                scrub: 0.55,
              },
            },
          );
        });
      });
    }, rootRef);
    return () => ctx.revert();
  }, [filter]);

  return (
    <div ref={rootRef} className="overflow-x-clip bg-cream text-espresso">
      {/* SCRAWL-inspired bold zine opener with warm graph-paper backdrop */}
      <section className="graph-paper relative border-b border-rule py-12 lg:py-16">
        <div className="spread relative z-10 grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <span className="inline-flex items-center gap-2 rounded-full bg-mustard px-4 py-1.5 font-mono-label text-[13px] font-medium text-espresso">
              {cms.storyChapters.length} chapters · Jul to Oct 2026
            </span>
            <h1 className="mt-5 font-poster text-[clamp(3.3rem,7.2vw,5.6rem)] font-black uppercase leading-[0.88] tracking-[-0.015em] text-espresso">
              Stories from{' '}
              <span className="font-brush font-normal normal-case tracking-[0.01em] text-coral">
                the field
              </span>
            </h1>
            <p className="mt-5 max-w-[50ch] text-[17px] leading-relaxed text-ink-2">
              Every chapter records the problem, what we did, and what changed, drawn straight from Epiphany Vol. 8.1{' '}
              <SourceChip
                source="Epiphany 8.1 p.30-41"
                label="[p.30-41]"
                epiphanyPage={30}
                note="Opener photo and event spreads from pages 30 to 41."
              />
            </p>
            <div className="mt-7 flex flex-wrap gap-1.5" role="group" aria-label="Filter stories by category">
              {CATEGORIES.map((category) => (
                <button
                  key={category}
                  type="button"
                  aria-pressed={filter === category}
                  onClick={() => setFilter(category)}
                  className={cn(
                    'min-h-[40px] rounded-full px-3.5 text-[13.5px] font-medium transition-colors duration-150',
                    filter === category
                      ? 'bg-espresso text-cream'
                      : 'bg-oat text-espresso hover:bg-coral/25',
                  )}
                >
                  {category}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="paper-cut relative rounded-[28px] p-3 md:rotate-[1.2deg] transition-transform duration-300 hover:rotate-0">
              <div className="aspect-[16/10] overflow-hidden rounded-[16px] bg-oat">
                <img
                  src="/images/hero-editorial.webp"
                  alt="Thirteen TCET-EWT volunteers standing behind illuminated white EWT stage letters"
                  width={1200}
                  height={750}
                  className="h-full w-full object-cover object-center" decoding="async"
                />
              </div>
              <div className="mt-3 flex items-center justify-between px-2 pb-1 text-[13px]">
                <span className="font-medium text-espresso">2026-27 crew · Karnival &amp; orientation</span>
                <span className="font-mono-label text-ink-2">p.30</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured chapter spotlight */}
      {leadChapter && (
        <section className="spread pt-14 lg:pt-20">
          <Link
            to={`/stories/${leadChapter.slug}`}
            className="group grid items-center gap-8 rounded-[36px] bg-oat p-5 transition-colors duration-150 hover:bg-[#E4D9C6] sm:p-8 lg:grid-cols-12"
          >
            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-[24px] bg-cream p-2">
                {leadHero ? (
                  <div className="aspect-[16/10] overflow-hidden rounded-[18px] bg-oat">
                    <img
                      src={leadHero}
                      alt={leadChapter.heroAlt}
                      width={1092}
                      height={615}
                      className="h-full w-full object-cover object-[50%_18%] transition-transform duration-300 group-hover:scale-[1.02]" decoding="async"
                    />
                  </div>
                ) : (
                  <div className="flex aspect-[16/10] items-center justify-center rounded-[18px] bg-oat p-6 font-display text-[24px] text-espresso">
                    {leadChapter.title}
                  </div>
                )}
              </div>
            </div>
            <div className="lg:col-span-6 lg:px-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-coral font-mono-label text-[14px] font-medium text-espresso">
                  01
                </span>
                <span className="font-mono-label text-[13px] text-ink-2">
                  {leadChapter.date} · {leadChapter.category}
                </span>
              </div>
              <h2 className="mt-4 font-poster uppercase text-[clamp(2.6rem,4.6vw,3.9rem)] font-black leading-[0.88] tracking-[-0.015em] text-espresso group-hover:text-brass-ink">
                {leadChapter.title}
              </h2>
              <p className="mt-3 max-w-[46ch] text-[15px] leading-relaxed text-ink-2">
                {leadChapter.action}
              </p>
              <span className="btn-arch-dark mt-6 inline-flex">
                Read chapter →
              </span>
            </div>
          </Link>
        </section>
      )}

      {/* SCRAWL cut-paper collage grid */}
      <section className="zine-grid spread py-16 lg:py-24">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
          {restChapters.map((chapter, idx) => {
            const thumb = chapter.consentVerified ? getSafePublicImage(chapter.heroImage) : null;
            const num = idx + 2;
            const badge = BADGE_COLORS[idx % BADGE_COLORS.length];
            const tilt = TILTS[idx % TILTS.length];
            return (
              <Link
                key={chapter.slug}
                to={`/stories/${chapter.slug}`}
                className={cn(
                  'zine-card group flex flex-col transition-transform duration-300 hover:rotate-0 hover:-translate-y-1',
                  tilt,
                )}
              >
                <div className="mb-3 flex items-center justify-between gap-2">
                  <span className={cn('flex h-11 w-11 items-center justify-center rounded-full font-mono-label text-[14px] font-medium', badge)}>
                    {String(num).padStart(2, '0')}
                  </span>
                  <span className="rounded-full bg-oat px-3 py-1 font-mono-label text-[13px] text-ink-2">
                    {chapter.date}
                  </span>
                </div>
                <div className="paper-cut flex flex-1 flex-col rounded-[26px] p-3">
                  {thumb ? (
                    <div className="aspect-[4/3] overflow-hidden rounded-[14px] bg-oat">
                      <img
                        src={thumb}
                        alt={chapter.heroAlt}
                        loading="lazy"
                        className="h-full w-full object-cover object-[50%_18%] transition-transform duration-300 group-hover:scale-[1.02]" decoding="async"
                      />
                    </div>
                  ) : (
                    <div className="flex aspect-[4/3] items-center justify-center rounded-[14px] bg-oat p-4 font-display text-[22px] text-espresso">
                      {chapter.title}
                    </div>
                  )}
                  <div className="flex flex-1 flex-col justify-between px-2 pb-2 pt-4">
                    <div>
                      <p className="font-mono-label text-[13px] text-brass-ink">
                        {chapter.category} · {chapter.partner}
                      </p>
                      <h3
                        className={cn(
                          'mt-1.5 text-espresso group-hover:text-brass-ink',
                          CARD_TITLE_FONT,
                        )}
                      >
                        {chapter.title}
                      </h3>
                    </div>
                    <span className="mt-4 inline-flex items-center text-[14px] font-medium text-espresso underline decoration-coral underline-offset-[5px]">
                      Open chapter →
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
