import { useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useSnapshot } from '@/hooks/useSnapshot';
import { useSiteContent } from '@/lib/cms-store';
import { usePageMeta } from '@/hooks/usePageMeta';
import { SourceChip } from '@/components/SourceChip';
import { cn, getSafePublicImage } from '@/lib/utils';

gsap.registerPlugin(ScrollTrigger);

const BADGE_BG = ['bg-coral', 'bg-mustard', 'bg-sage-chip'] as const;

const SAFE_SHEET_CANDIDATES = [
  { src: '/images/hero-editorial.webp', alt: 'EWT volunteers standing behind white EWT letters after Karnival', label: 'Karnival cohort', page: 'p.30', tilt: 'md:-rotate-[2.5deg]' },
  { src: '/images/p33_x2847.webp', alt: 'Classroom briefing session during July membership drive', label: 'Membership briefing', page: 'p.33', tilt: 'md:rotate-[1.8deg]' },
  { src: '/images/p34_x2851.webp', alt: 'Orientation presentation explaining University of Mumbai DLLE extension mandate', label: 'DLLE orientation', page: 'p.34', tilt: 'md:-rotate-[1.4deg]' },
  { src: '/images/p36_x2869.webp', alt: 'Students writing longhand articles at desks during Pen and Pixel', label: 'Pen & Pixel writing', page: 'p.36', tilt: 'md:rotate-[2.2deg]' },
  { src: '/images/p36_x2870.webp', alt: 'Students designing digital posters in the computer lab during Pen and Pixel', label: 'Digital posters', page: 'p.36', tilt: 'md:-rotate-[1.8deg]' },
  { src: '/images/p37_x2873.webp', alt: 'TCET lobby stall selling handmade rakhis with Seva Vivek', label: 'Rakhi stall', page: 'p.37', tilt: 'md:rotate-[1.5deg]' },
  { src: '/images/p40_x2892.webp', alt: 'Students performing street play during TSDW Anti-Ragging Week', label: 'TSDW street play', page: 'p.40', tilt: 'md:-rotate-[2deg]' },
  { src: '/images/p41_x2896.webp', alt: 'Volunteers gathered at Gateway of India during Bhajan Sandhya', label: 'Bhajan Sandhya', page: 'p.41', tilt: 'md:rotate-[1.6deg]' },
].filter((item) => getSafePublicImage(item.src) !== null);

export default function ProgrammesPage() {
  const snapshot = useSnapshot();
  const cms = useSiteContent();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeSlug = searchParams.get('tab') ?? snapshot.programmes[0]?.slug ?? 'vidya-vikas';
  const activeIndex = Math.max(
    0,
    snapshot.programmes.findIndex((p) => p.slug === activeSlug),
  );
  const activeProg = snapshot.programmes[activeIndex] ?? snapshot.programmes[0];
  const rootRef = useRef<HTMLDivElement>(null);

  usePageMeta(
    'Programmes',
    'Vidya Vikas school visits, Ashram Visit, and Awareness and cultural outreach run across the semester.',
  );

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !rootRef.current) return;
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add('(min-width: 768px)', () => {
        gsap.utils.toArray<HTMLElement>('.crew-cut').forEach((card, i) => {
          gsap.fromTo(
            card,
            { y: 40, rotation: i % 2 === 0 ? -12 : 12 },
            {
              y: 0,
              rotation: i % 2 === 0 ? -1.8 : 1.8,
              ease: 'none',
              scrollTrigger: { trigger: card, start: 'top 95%', end: 'top 55%', scrub: 0.6 },
            },
          );
        });
      });

      mm.add('(max-width: 767px)', () => {
        gsap.utils.toArray<HTMLElement>('.crew-cut').forEach((card, i) => {
          gsap.fromTo(
            card,
            { y: 26, rotation: i % 2 === 0 ? -5.5 : 5.5, scale: 0.94 },
            {
              y: 0,
              rotation: i % 2 === 0 ? -1.4 : 1.4,
              scale: 1,
              ease: 'none',
              scrollTrigger: { trigger: card, start: 'top 95%', end: 'top 62%', scrub: 0.55 },
            },
          );
        });
      });
    }, rootRef);
    return () => ctx.revert();
  }, []);

  const safeImage = activeProg?.consentVerified ? getSafePublicImage(activeProg.image) : null;

  return (
    <div ref={rootRef} className="overflow-x-clip bg-cream text-espresso">
      {/* SCRAWL "Made heavy" opener on subtle graph paper */}
      <section className="graph-paper border-b border-rule py-14 lg:py-20">
        <div className="spread grid items-end gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center rounded-full bg-mustard px-4 py-1.5 font-mono-label text-[13px] font-medium text-espresso">
              Built for Saturday · {snapshot.programmes.length} recurring · {cms.upcomingEvents.length} upcoming
            </span>
            <h1 className="mt-5 font-poster text-[clamp(3.3rem,7.2vw,5.6rem)] font-black uppercase leading-[0.88] tracking-[-0.015em] text-espresso">
              Our recurring{' '}
              <span className="font-brush font-normal normal-case tracking-[0.01em] text-coral">
                work
              </span>
            </h1>
          </div>
          <p className="max-w-[46ch] text-[16px] leading-relaxed text-ink-2 lg:col-span-5">
            Three recurring programmes run across odd and even semesters under the UGC Lifelong Learning and Extension mandate. Pick any track below to inspect dates, partners, and field photos.
          </p>
        </div>
      </section>

      {/* SCRAWL numbered spec switcher + sticky Burrow arch showcase */}
      <section className="spread py-16 lg:py-24">
        <div className="grid items-start gap-12 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            {snapshot.programmes.map((prog, idx) => {
              const isSelected = prog.slug === activeProg?.slug;
              return (
                <button
                  key={prog.id}
                  type="button"
                  onClick={() => setSearchParams({ tab: prog.slug })}
                  aria-pressed={isSelected}
                  className={cn(
                    'flex w-full items-start gap-4 rounded-[26px] p-5 text-left transition-[background-color,transform] duration-200',
                    isSelected
                      ? 'bg-espresso text-cream'
                      : 'bg-oat text-espresso hover:-translate-y-0.5 hover:bg-[#E2D6C2]',
                  )}
                >
                  <span
                    className={cn(
                      'flex h-11 w-11 shrink-0 items-center justify-center rounded-full font-mono-label text-[15px] font-medium text-espresso',
                      BADGE_BG[idx % BADGE_BG.length],
                    )}
                  >
                    {idx + 1}
                  </span>
                  <span className="min-w-0">
                    <span className="block font-display text-[22px] leading-snug tracking-[-0.015em]">
                      {prog.title}
                    </span>
                    <span
                      className={cn(
                        'mt-1 block text-[14px] leading-snug',
                        isSelected ? 'text-cream/75' : 'text-ink-2',
                      )}
                    >
                      {prog.schedule}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          {activeProg && (
            <div className="lg:sticky lg:top-24 lg:col-span-7">
              <div className="rounded-[34px] bg-oat p-5 sm:p-8">
                {safeImage && (
                  <div className="overflow-hidden rounded-[120px_120px_22px_22px] bg-cream aspect-[16/11] w-full">
                    <img
                      src={safeImage}
                      alt={`${activeProg.title} field photograph`}
                      className="h-full w-full object-cover object-top" decoding="async"
                    />
                  </div>
                )}

                <div className="mt-7">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] leading-tight tracking-[-0.025em] text-espresso">
                      {activeProg.title}
                    </h2>
                    <SourceChip
                      source={activeProg.source}
                      note="Checked against the TCET EWT page and Epiphany Vol. 8.1."
                    />
                  </div>
                  <p className="mt-3 max-w-[54ch] text-[16px] leading-relaxed text-ink-2">
                    {activeProg.purpose}
                  </p>

                  <dl className="mt-6 grid gap-4 border-t border-rule pt-5 text-[15px] sm:grid-cols-2">
                    <div className="rounded-[18px] bg-cream p-4">
                      <dt className="font-mono-label text-[13px] text-brass-ink">Schedule</dt>
                      <dd className="mt-1 font-medium text-espresso">{activeProg.schedule}</dd>
                    </div>
                    <div className="rounded-[18px] bg-cream p-4">
                      <dt className="font-mono-label text-[13px] text-brass-ink">Partners</dt>
                      <dd className="mt-1 font-medium text-espresso">{activeProg.partners}</dd>
                    </div>
                  </dl>

                  <div className="mt-7 flex flex-wrap items-center gap-3">
                    <Link to="/calendar" className="btn-arch">
                      See dated calendar
                    </Link>
                    <Link
                      to={
                        activeProg.slug === 'awareness-outreach'
                          ? '/stories/awareness'
                          : '/stories/school-visits'
                      }
                      className="btn-arch-inv bg-cream hover:bg-white"
                    >
                      Read field story →
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* SCRAWL cut-paper crew photo wall */}
      <section aria-labelledby="contact-sheet-heading" className="graph-paper border-t border-rule py-16 lg:py-24">
        <div className="spread">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="inline-flex rounded-full bg-coral px-3.5 py-1 font-mono-label text-[13px] font-medium text-espresso">
                From Epiphany Vol. 8.1
              </span>
              <h2
                id="contact-sheet-heading"
                className="mt-3 font-display text-[clamp(2rem,4vw,3rem)] font-medium uppercase leading-[0.98] tracking-[-0.03em] text-espresso"
              >
                Volunteers in the frame
              </h2>
            </div>
            <Link to="/epiphany" className="btn-arch-dark">
              Read Vol. 8.1
            </Link>
          </div>

          <div className="mt-12 grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4">
            {SAFE_SHEET_CANDIDATES.map((frame) => {
              const safe = getSafePublicImage(frame.src);
              if (!safe) return null;
              return (
                <figure
                  key={safe}
                  className={cn(
                    'crew-cut paper-cut transition-transform duration-300 hover:rotate-0 hover:-translate-y-1',
                    frame.tilt,
                  )}
                >
                  <div className="aspect-square overflow-hidden rounded-[14px] bg-oat">
                    <img
                      src={safe}
                      alt={frame.alt}
                      loading="lazy"
                      className="h-full w-full object-cover object-[50%_20%]" decoding="async"
                    />
                  </div>
                  <figcaption className="mt-2.5 flex items-baseline justify-between gap-2 px-1 pb-1 text-[13px]">
                    <span className="font-medium text-espresso">{frame.label}</span>
                    <span className="font-mono-label text-ink-2">{frame.page}</span>
                  </figcaption>
                </figure>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
