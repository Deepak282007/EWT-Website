import { useEffect, useRef, type MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useSnapshot } from '@/hooks/useSnapshot';
import { useSiteContent } from '@/lib/cms-store';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useMobileAutoScroll } from '@/hooks/useMobileRibbon';
import { SourceChip } from '@/components/SourceChip';
import { cn } from '@/lib/utils';

gsap.registerPlugin(ScrollTrigger);

const PILLAR_STYLES = [
  { card: 'bg-[#FF4D1F] text-[#141414]', muted: 'text-[#141414]/80' },
  { card: 'bg-[#141414] text-[#ECE6D8]', muted: 'text-[#A7A194]' },
  { card: 'bg-[#ECE6D8] text-[#141414]', muted: 'text-[#5C5A55]' },
  { card: 'bg-[#141414] text-[#ECE6D8]', muted: 'text-[#A7A194]' },
  { card: 'bg-[#FF4D1F] text-[#141414]', muted: 'text-[#141414]/80' },
] as const;

const tiltRafMap = new WeakMap<HTMLElement, number>();

const applyTilt3D = (e: MouseEvent<HTMLElement>, maxDeg = 8, liftPx = 14) => {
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

export default function AboutPage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const pillarsRailRef = useRef<HTMLOListElement>(null);
  const povRailRef = useRef<HTMLDivElement>(null);
  const snapshot = useSnapshot();
  const cms = useSiteContent();
  const CORE_MANAGERS = cms.team.managers;
  const FACULTY_PROFILES = cms.team.faculty;
  const picturedFaculty = FACULTY_PROFILES.filter((f) => f.image !== null);

  useMobileAutoScroll(pillarsRailRef, { maxWidth: 640, speedPxPerSec: 28, pauseAtEdgeMs: 1500, resumeIdleMs: 3500 });
  useMobileAutoScroll(povRailRef, { maxWidth: 768, speedPxPerSec: 24, pauseAtEdgeMs: 1600, resumeIdleMs: 3600 });

  usePageMeta(
    'About',
    'UGC Lifelong Learning and Extension mandate, five future scope pillars, faculty mentors, and verbatim student manager voices.',
  );

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !rootRef.current) return;

    const ctx = gsap.context(() => {
      gsap.from('.kf-about-rise', {
        y: 26,
        opacity: 0,
        duration: 0.7,
        stagger: 0.08,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
      });

      gsap.fromTo(
        '.kf-about-banner',
        { clipPath: 'inset(18% 0% 0% 0% round 18px)' },
        {
          clipPath: 'inset(0% 0% 0% 0% round 18px)',
          duration: 0.65,
          delay: 0.04,
          ease: 'power3.inOut',
          clearProps: 'clipPath',
        },
      );

      gsap.to('.kf-about-banner-img', {
        scale: 1.06,
        y: -18,
        ease: 'none',
        scrollTrigger: { trigger: '#about-opening', start: 'top top', end: 'bottom top', scrub: 0.7 },
      });

      const mm = gsap.matchMedia();
      mm.add('(min-width: 1024px)', () => {
        // Pillars deal outward from center on scroll
        gsap.utils.toArray<HTMLElement>('.kf-pillar-card').forEach((card, i) => {
          const offsetX = [120, 0, -120, 60, -60][i % 5];
          const rot = [-5, 3, 5, -4, 4][i % 5];
          gsap.fromTo(
            card,
            { x: offsetX, y: 28, rotate: rot, scale: 0.94 },
            {
              x: 0,
              y: 0,
              rotate: 0,
              scale: 1,
              ease: 'none',
              scrollTrigger: { trigger: '#pillars', start: 'top 86%', end: 'center 52%', scrub: 0.7 },
            },
          );
        });

        // Faculty split rows matching /team (outward-to-home glide + 3D perspective turn, zero overlap)
        gsap.utils.toArray<HTMLElement>('.kf-about-coach').forEach((row, i) => {
          const first = row.querySelector('.kf-about-first');
          const last = row.querySelector('.kf-about-last');
          const photo = row.querySelector('.kf-about-photo');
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

      // Tablet scroll choreography: dealing pillar cards (never conflicts with <640 horizontal rail)
      mm.add('(min-width: 640px) and (max-width: 1023px)', () => {
        gsap.utils.toArray<HTMLElement>('.kf-pillar-card').forEach((card, i) => {
          const fromX = i % 2 === 0 ? -22 : 22;
          const fromRot = i % 2 === 0 ? -2.8 : 2.8;
          gsap.fromTo(
            card,
            { x: fromX, y: 24, rotate: fromRot, scale: 0.94 },
            {
              x: 0,
              y: 0,
              rotate: 0,
              scale: 1,
              ease: 'none',
              scrollTrigger: { trigger: card, start: 'top 94%', end: 'top 56%', scrub: 0.6 },
            },
          );
        });
      });

      // Mobile & tablet scroll choreography: faculty shutter unclips
      mm.add('(max-width: 1023px)', () => {

        gsap.utils.toArray<HTMLElement>('.kf-about-coach').forEach((row) => {
          const photo = row.querySelector('.kf-about-photo');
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

      gsap.from('.kf-pov-card', {
        y: 22,
        opacity: 0,
        duration: 0.55,
        stagger: 0.06,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
        scrollTrigger: { trigger: '#manager-pov', start: 'top 84%', once: true },
      });
    }, rootRef);

    return () => ctx.revert();
  }, []);

  return (
    <div ref={rootRef} className="kf-surface overflow-x-clip bg-[#141414] text-[#ECE6D8]">
      {/* 1. KILNFIELD DARK OPENING STATEMENT + PANORAMIC COHORT PHOTO */}
      <section
        id="about-opening"
        className="w-full bg-[#141414] pb-14 pt-[100px] text-[#ECE6D8] sm:pt-[116px] lg:pb-20 lg:pt-[134px]"
      >
        <div className="spread">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
            <div className="kf-about-rise lg:col-span-3">
              <p className="font-mono-label text-[13px] text-[#A7A194]">
                TCET-EWT · Mumbai
              </p>
              <p className="mt-2 font-mono-label text-[13px] text-[#FF4D1F]">
                UGC Extension Mandate
              </p>
            </div>

            <div className="lg:col-span-9">
              <h1 className="kf-about-rise break-words font-poster text-[clamp(2.9rem,7.2vw,6.2rem)] font-black uppercase leading-[0.88] tracking-[-0.015em] text-[#ECE6D8]">
                Education today.{' '}
                <br />
                <span className="font-brush font-normal normal-case tracking-[0.01em] text-[#FF4D1F]">
                  Empowerment tomorrow.
                </span>
              </h1>
              <p className="kf-about-rise mt-4 max-w-[56ch] text-[15.5px] leading-relaxed text-[#A7A194] sm:mt-6 sm:text-[17px]">
                The Extension Work Team runs under the {snapshot.site.mandate} mandate. Engineering undergraduates teach underprivileged children, run skill workshops, and lead campus awareness drives. University of Mumbai, Dept. of Lifelong Learning &amp; Extension. EWT, a part of TCET.{' '}
                <SourceChip
                  tone="dark"
                  source="Epiphany 8.1 p.34"
                  label="[p.34]"
                  epiphanyPage={34}
                  note="Confirmed visually from the 24 Jul 2026 orientation slide."
                />
              </p>

              <div className="kf-about-rise mt-8 flex flex-wrap items-center gap-4">
                <Link
                  to="/team"
                  className="kf-pill bg-[#FF4D1F] text-[#141414] hover:bg-[#E63E12]"
                >
                  Meet the 2026-27 team
                </Link>
                <Link
                  to="/epiphany"
                  className="inline-flex min-h-[44px] items-center text-[15px] font-medium text-[#ECE6D8] underline decoration-[#A7A194]/60 underline-offset-[6px] hover:text-[#FF4D1F] hover:decoration-[#FF4D1F]"
                >
                  Read Epiphany Vol. 8.1 →
                </Link>
              </div>
            </div>
          </div>

          <figure className="mt-7 grid gap-5 lg:mt-10 lg:grid-cols-12 lg:items-stretch">
            <div className="kf-about-banner aspect-[16/10] overflow-hidden rounded-[18px] bg-[#242422] sm:aspect-[16/9] lg:col-span-8 lg:aspect-auto lg:h-[clamp(280px,46svh,500px)]">
              <img
                src={cms.pageImages.aboutHero}
                alt="TCET-EWT 2026-27 chapter volunteers and faculty guides standing together on the TCET staircase"
                width={1280}
                height={854}
                decoding="async"
                fetchPriority="high"
                className="kf-about-banner-img h-full w-full object-cover object-[50%_50%] will-change-transform"
              />
            </div>

            {snapshot.site.affiliationEvidence && (
              <div className="flex flex-col justify-between rounded-[18px] bg-[#222220] p-4 lg:col-span-4">
                <div className="aspect-[4/3] w-full overflow-hidden rounded-[12px] bg-[#141414]">
                  <img
                    src={snapshot.site.affiliationEvidence.image}
                    alt="Orientation slide confirming University of Mumbai Department of Lifelong Learning and Extension, EWT a part of TCET"
                    width={440}
                    height={330}
                    decoding="async"
                    className="h-full w-full object-cover object-[50%_76%]"
                  />
                </div>
                <div className="mt-4">
                  <p className="font-mono-label text-[13px] text-[#FF4D1F]">
                    Affiliation proof · p.34
                  </p>
                  <p className="mt-1.5 text-[14px] leading-snug text-[#ECE6D8]">
                    {snapshot.site.affiliationEvidence.caption}
                  </p>
                </div>
              </div>
            )}
          </figure>
        </div>
      </section>

      {/* 2. FIVE FUTURE SCOPE PILLARS — ALTERNATING KILNFIELD CARDS */}
      <section
        id="pillars"
        aria-labelledby="pillars-heading"
        className="w-full overflow-x-clip bg-[#F6F3EC] py-20 text-[#141414] lg:py-28"
      >
        <div className="spread">
          <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <h2
                id="pillars-heading"
                className="font-kf text-[clamp(2.4rem,5.6vw,4.5rem)] leading-[0.9] text-[#141414]"
              >
                Five future
                <br />
                scope pillars
              </h2>
            </div>
            <p className="max-w-[38ch] text-[16px] leading-relaxed text-[#5C5A55] lg:col-span-5 lg:justify-self-end">
              The five goals printed on page 47 of Epiphany Vol. 8.1 guiding every Saturday session and campus drive.{' '}
              <SourceChip
                source="Epiphany 8.1 p.47"
                label="[p.47]"
                epiphanyPage={47}
                note="Five pillars printed on Epiphany Vol. 8.1 p.47."
              />
            </p>
          </div>

          <ol ref={pillarsRailRef} className="no-scrollbar -mx-5 mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-3 sm:mx-0 sm:mt-14 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3" style={{ overscrollBehaviorX: 'contain', WebkitOverflowScrolling: 'touch' }}>
            {snapshot.futureScopePillars.map((pillar, idx) => {
              const st = PILLAR_STYLES[idx % PILLAR_STYLES.length];
              return (
                <li
                  key={pillar.title}
                  className={cn(
                    'kf-pillar-card flex w-[82vw] max-w-[320px] shrink-0 snap-center flex-col justify-between rounded-[18px] p-5 sm:w-auto sm:max-w-none sm:shrink sm:p-7 sm:will-change-transform',
                    st.card,
                  )}
                >
                  <div>
                    <span className={cn('font-mono-label text-[13px] font-medium', st.muted)}>
                      Pillar 0{idx + 1} · p.47
                    </span>
                    <h3 className="mt-4 break-words font-kf text-[20px] leading-[0.98] sm:text-[26px]">
                      {pillar.title}
                    </h3>
                  </div>
                  <p className={cn('mt-6 text-[15px] leading-relaxed', st.muted)}>
                    {pillar.detail}
                  </p>
                </li>
              );
            })}
            <li className="kf-pillar-card flex w-[82vw] max-w-[320px] shrink-0 snap-center flex-col justify-between rounded-[18px] bg-[#ECE6D8] p-5 text-[#141414] sm:w-auto sm:max-w-none sm:shrink sm:p-7 sm:will-change-transform">
              <div>
                <span className="font-mono-label text-[13px] font-medium text-[#5C5A55]">
                  Open roster · Vol. 2026-27
                </span>
                <h3 className="mt-4 break-words font-kf text-[20px] leading-[0.98] sm:text-[26px]">
                  Still being written
                </h3>
              </div>
              <Link
                to="/join"
                className="kf-pill mt-6 w-fit bg-[#141414] text-[#ECE6D8] hover:bg-[#2A2A28]"
              >
                Give one Saturday →
              </Link>
            </li>
          </ol>
        </div>
      </section>

      {/* 3. FACULTY & MENTORS PREVIEW — SPLIT NAME UNCLIP ROWS */}
      <section
        aria-labelledby="about-faculty-heading"
        className="w-full bg-[#141414] py-20 text-[#ECE6D8] lg:py-28"
      >
        <div className="spread">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <h2
              id="about-faculty-heading"
              className="font-kf text-[clamp(2.4rem,5.4vw,4.4rem)] leading-[0.9] text-[#ECE6D8]"
            >
              Guided by faculty
            </h2>
            <Link
              to="/team#faculty"
              className="inline-flex min-h-[44px] items-center text-[15px] font-medium text-[#ECE6D8] underline decoration-[#FF4D1F] decoration-2 underline-offset-[6px] hover:text-[#FF4D1F]"
            >
              Full faculty &amp; core roster →
            </Link>
          </div>

          <div className="mt-14 border-t border-[#A7A194]/30">
            {picturedFaculty.map((teacher) => (
              <article
                key={teacher.slug}
                className="kf-about-coach flex flex-col gap-6 border-b border-[#A7A194]/30 py-10 lg:py-12"
              >
                <div
                  className={cn(
                    'kf-stage-3d flex items-center justify-between gap-4 lg:justify-center lg:gap-10 xl:gap-12',
                    teacher.offsetClass,
                  )}
                >
                  <span className="kf-about-first hidden whitespace-nowrap font-kf text-[clamp(1.85rem,3.6vw,3.75rem)] leading-[0.92] text-[#ECE6D8] will-change-transform lg:inline-block">
                    {teacher.firstName}
                  </span>

                  <h3 className="font-kf text-[clamp(1.75rem,7vw,2.5rem)] leading-[0.94] text-[#ECE6D8] lg:hidden">
                    {teacher.firstName}
                    <br />
                    {teacher.lastName}
                  </h3>

                  {teacher.image && (
                    <div className="kf-about-photo shrink-0 will-change-transform">
                      <div
                        onMouseMove={(e) => applyTilt3D(e, 9, 18)}
                        onMouseLeave={resetTilt3D}
                        className="kf-tilt-3d aspect-[4/5] w-[100px] overflow-hidden rounded-[14px] bg-[#242422] shadow-[0_24px_48px_rgba(0,0,0,0.45)] lg:w-[190px] lg:rounded-[18px]"
                      >
                        <img
                          src={teacher.image}
                          alt={teacher.fullName}
                          width={190}
                          height={238}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover object-[50%_18%]"
                        />
                      </div>
                    </div>
                  )}

                  <span className="kf-about-last hidden whitespace-nowrap font-kf text-[clamp(1.85rem,3.6vw,3.75rem)] leading-[0.92] text-[#ECE6D8] will-change-transform lg:inline-block">
                    {teacher.lastName}
                  </span>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-8">
                  <p className="text-[14px] text-[#A7A194] sm:max-w-[44ch]">
                    <span className="font-medium text-[#ECE6D8]">{teacher.fullName}</span> · {teacher.role}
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

      {/* 4. ALL SIX VERBATIM MANAGER'S POV VOICES */}
      <section
        id="manager-pov"
        aria-labelledby="pov-heading"
        className="w-full bg-[#ECE6D8] py-20 text-[#141414] lg:py-28"
      >
        <div className="spread">
          <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <h2
                id="pov-heading"
                className="font-kf text-[clamp(2.3rem,5vw,4rem)] leading-[0.9] text-[#141414]"
              >
                Manager&apos;s POV
              </h2>
            </div>
            <p className="max-w-[40ch] text-[16px] leading-relaxed text-[#5C5A55] lg:col-span-5 lg:justify-self-end">
              Verbatim reflections from all six 2026-27 managers printed on pages 28 and 42 to 44 of Epiphany Vol. 8.1.
            </p>
          </div>

          <div ref={povRailRef} className="no-scrollbar -mx-5 mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-3 md:mx-0 md:mt-14 md:grid md:grid-cols-2 md:gap-5 md:overflow-visible md:px-0 md:pb-0 lg:grid-cols-3" style={{ overscrollBehaviorX: 'contain', WebkitOverflowScrolling: 'touch' }}>
            {CORE_MANAGERS.map((mgr, idx) => (
              <figure
                key={mgr.slug}
                className={cn(
                  'kf-pov-card flex h-auto w-[84vw] max-w-[340px] shrink-0 snap-center flex-col justify-between rounded-[18px] p-6 md:h-full md:w-auto md:max-w-none md:shrink',
                  idx % 2 === 0 ? 'bg-[#F6F3EC] text-[#141414]' : 'bg-[#141414] text-[#ECE6D8]',
                )}
              >
                <blockquote className="font-display text-[19px] leading-[1.35]">
                  &ldquo;{mgr.povQuote}&rdquo;
                </blockquote>
                <figcaption className="mt-6 flex items-center justify-between gap-3 border-t border-current/15 pt-4">
                  <div className="flex items-center gap-3">
                    <div
                      className={cn(
                        'h-12 w-12 shrink-0 overflow-hidden rounded-full',
                        idx % 2 === 0 ? 'bg-[#ECE6D8]' : 'bg-[#262624]',
                      )}
                    >
                      <img
                        src={mgr.image}
                        alt={mgr.name}
                        width={512}
                        height={640}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full origin-[62%_30%] scale-[1.9] object-cover object-[62%_30%]"
                      />
                    </div>
                    <div>
                      <p className="text-[15px] font-semibold">{mgr.name}</p>
                      <p
                        className={cn(
                          'text-[13px]',
                          idx % 2 === 0 ? 'text-[#5C5A55]' : 'text-[#A7A194]',
                        )}
                      >
                        {mgr.role}
                      </p>
                    </div>
                  </div>
                  <SourceChip
                    tone={idx % 2 === 0 ? 'paper' : 'dark'}
                    source={mgr.povSource}
                    label={`[p.${mgr.povPage}]`}
                    epiphanyPage={mgr.povPage}
                  />
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* 5. OFFICIAL DESK ORANGE BAND */}
      <section className="w-full bg-[#FF4D1F] py-16 text-[#141414] lg:py-20">
        <div className="spread grid gap-8 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7">
            <p className="font-mono-label text-[13px] font-medium text-[#141414]/80">
              Official chapter desk · p.49
            </p>
            <h2 className="mt-3 font-kf text-[clamp(2rem,4.4vw,3.5rem)] leading-[0.94] text-[#141414]">
              Visit or write to TCET-EWT
            </h2>
            <p className="mt-4 max-w-[52ch] text-[17px] leading-snug text-[#141414]/90">
              {snapshot.site.address}
            </p>
          </div>
          <div className="flex flex-wrap gap-3 lg:col-span-5 lg:justify-end">
            <a
              href={`mailto:${snapshot.site.email}`}
              className="kf-pill bg-[#141414] text-[#ECE6D8] hover:bg-[#2A2A28]"
            >
              {snapshot.site.email}
            </a>
            <Link
              to="/contact"
              className="kf-pill bg-[#ECE6D8] text-[#141414] hover:bg-[#F6F3EC]"
            >
              All 4 desks →
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
