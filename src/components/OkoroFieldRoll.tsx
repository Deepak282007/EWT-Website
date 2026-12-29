import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

gsap.registerPlugin(ScrollTrigger);

interface FilmFrame {
  frameNo: string;
  title: string;
  meta: string;
  year: string;
  page: number;
  src: string;
  alt: string;
  summary: string;
  route: string;
  imgClass?: string;
}

const FILM_FRAMES: readonly FilmFrame[] = [
  {
    frameNo: '1',
    title: 'Karnival',
    meta: 'Campus Kickoff',
    year: 'Jul 2026',
    page: 31,
    src: '/images/p31_x2827.webp',
    alt: 'EWT volunteers speaking on stage during Karnival',
    summary: 'Foot bowling, ring toss, karaoke, stand-up comedy, and music welcoming new TCET students into the chapter.',
    route: '/stories/karnival',
  },
  {
    frameNo: '2',
    title: 'Membership Drive',
    meta: 'Classroom Briefing',
    year: 'Jul 2026',
    page: 33,
    src: '/images/p33_x2847.webp',
    alt: 'EWT volunteers briefing students during Membership Drive',
    summary: 'Recruiting odd-semester volunteers across engineering branches with clear expectations and weekend schedules.',
    route: '/join',
  },
  {
    frameNo: '3',
    title: 'EWT Orientation',
    meta: 'Auditorium',
    year: 'Jul 2026',
    page: 34,
    src: '/images/p34_x2850.webp',
    alt: 'Full TCET-EWT orientation cohort seated with faculty guides',
    summary: 'Dr. Ela Agarkar, Dr. Nidhi Tiwari, and Mr. Mahesh Biradar introducing the UGC extension mandate and cohort roles.',
    route: '/stories/orientation',
  },
  {
    frameNo: '4',
    title: 'Stage & Crew',
    meta: 'Karnival Night',
    year: 'Jul 2026',
    page: 30,
    src: '/images/p30_x2814.webp',
    alt: 'TCET-EWT student cohort gathered behind illuminated EWT stage letters',
    summary: 'Thirteen odd-semester volunteers photographed together at the close of Karnival and orientation.',
    route: '/stories/karnival',
    imgClass: 'object-center',
  },
  {
    frameNo: '5',
    title: 'Pen & Pixel',
    meta: 'Winners',
    year: 'Aug 2026',
    page: 36,
    src: '/images/p36_x2868.webp',
    alt: 'Pen and Pixel winners holding certificates beside the smartboard',
    summary: 'Article writing and digital poster competition whose entries filled pages 8 through 27 of Epiphany Vol. 8.1.',
    route: '/stories/pen-and-pixel',
  },
  {
    frameNo: '6',
    title: 'Longhand Essays',
    meta: 'Pen & Pixel',
    year: 'Aug 2026',
    page: 36,
    src: '/images/p36_x2869.webp',
    alt: 'Students writing longhand articles during Pen and Pixel',
    summary: 'Participants drafting essays on road safety, addiction, competitive exams, and AI in education.',
    route: '/stories/pen-and-pixel',
  },
  {
    frameNo: '7',
    title: 'Digital Poster Lab',
    meta: 'Pen & Pixel',
    year: 'Aug 2026',
    page: 36,
    src: '/images/p36_x2870.webp',
    alt: 'Students designing digital posters in the computer lab',
    summary: 'Visual storytelling crafted in campus labs to pair alongside longhand student essays.',
    route: '/stories/pen-and-pixel',
  },
  {
    frameNo: '8',
    title: 'Swachhata Pakhwada',
    meta: 'Matrubhumi School',
    year: 'Sep 2026',
    page: 38,
    src: '/images/p38_swachhata_1.webp',
    alt: 'EWT volunteers and Matrubhumi School students during Swachhata Pakhwada',
    summary: 'Cleanliness and sustainability awareness session with hands-on activities for younger students.',
    route: '/stories/swachhata-pakhwada',
  },
  {
    frameNo: '9',
    title: 'Clean Classroom',
    meta: 'Swachhata Slides',
    year: 'Sep 2026',
    page: 38,
    src: '/images/p38_swachhata_2.webp',
    alt: 'Classroom presentation during Swachhata Pakhwada',
    summary: 'Interactive hygiene and waste-segregation slides walked through with students.',
    route: '/stories/swachhata-pakhwada',
  },
  {
    frameNo: '10',
    title: 'Save Art Foundation',
    meta: 'Ganesha Sketching',
    year: 'Sep 2026',
    page: 39,
    src: '/images/p39_x2888.webp',
    alt: 'Save Art Foundation volunteers and students holding Ganesha drawings',
    summary: 'An art morning pairing volunteers and schoolchildren around sketching and colour.',
    route: '/stories/save-art-foundation',
  },
  {
    frameNo: '11',
    title: 'TSDW Street Play',
    meta: 'Anti-Ragging Week',
    year: 'Aug 2026',
    page: 40,
    src: '/images/p40_x2892.webp',
    alt: 'Students performing an awareness street play on campus',
    summary: 'Campus-wide awareness performance for Anti-Ragging Week and Tiranga Rally.',
    route: '/stories/awareness',
  },
  {
    frameNo: '12',
    title: 'Full Cohort',
    meta: 'Vol. 2026-27',
    year: 'Vol. 8.1',
    page: 30,
    src: '/images/p30_x2815.webp',
    alt: 'Wide photograph of TCET-EWT volunteers smiling behind EWT letters',
    summary: 'The wide opener spread from Epiphany Vol. 8.1 introducing the 2026-27 student chapter.',
    route: '/team',
    imgClass: 'object-[50%_58%]',
  },
];

function SprocketRow() {
  return (
    <div aria-hidden="true" className="flex items-center justify-between gap-2 px-1.5 py-2">
      {Array.from({ length: 10 }).map((_, idx) => (
        <span
          key={idx}
          className="h-[11px] w-[14px] shrink-0 rounded-[3px] bg-[#F4F4F2]"
        />
      ))}
    </div>
  );
}

function StackedDisplayTitle({ text, inView }: { text: string; inView: boolean }) {
  return (
    <span className="inline-flex flex-wrap" aria-hidden="true">
      {Array.from(text).map((ch, idx) => (
        <span key={idx} className="okoro-stack-slot">
          <span
            data-in={inView ? 'true' : 'false'}
            className="okoro-stack-inner"
            style={{ '--okoro-delay': `${idx * 48}ms` } as CSSProperties}
          >
            <span>{ch === ' ' ? '\u00A0' : ch}</span>
            <span>{ch === ' ' ? '\u00A0' : ch}</span>
            <span>{ch === ' ' ? '\u00A0' : ch}</span>
          </span>
        </span>
      ))}
    </span>
  );
}

function RollText({ label }: { label: string }) {
  return (
    <span className="okoro-roll">
      <span>{label}</span>
      <span aria-hidden="true">{label}</span>
    </span>
  );
}

interface OkoroFieldRollProps {
  onJumpToPage: (pageNum: number) => void;
}

export function OkoroFieldRoll({ onJumpToPage }: OkoroFieldRollProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const pinTriggerRef = useRef<ScrollTrigger | null>(null);
  const pausedRef = useRef(false);
  const hoveredRef = useRef<number | null>(null);
  const scrollBiasRef = useRef(0);
  const lastScrollLeftRef = useRef(0);
  const scrollVelRef = useRef(0);
  const dragRef = useRef({ active: false, startX: 0, startLeft: 0, moved: 0, lastX: 0, lastT: 0, vel: 0 });
  const inertiaRafRef = useRef(0);

  const [titleInView, setTitleInView] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [mumbaiTime, setMumbaiTime] = useState('');
  const progressBarRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const updateClock = () => {
      try {
        const now = new Intl.DateTimeFormat('en-IN', {
          timeZone: 'Asia/Kolkata',
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        }).format(new Date());
        setMumbaiTime(now);
      } catch {
        setMumbaiTime('IST');
      }
    };
    updateClock();
    const timer = window.setInterval(updateClock, 30000);
    return () => window.clearInterval(timer);
  }, []);

  // Trigger Okoro's 3x stacked rolling letter reveal when entering viewport
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setTitleInView(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setTitleInView(true);
          io.disconnect();
        }
      },
      { threshold: 0.12 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Pin the section and translate the filmstrip horizontally with vertical scroll on desktop AND mobile
  // so visitors glide through every frame before continuing down to the flipbook reader.
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const section = sectionRef.current;
    const track = trackRef.current;
    if (reduce || !section || !track) return;

    const ctx = gsap.context(() => {
      const isDesktop = window.innerWidth >= 1024;
      const getDistance = () =>
        Math.max(0, track.scrollWidth - window.innerWidth + (isDesktop ? 88 : 48));

      const tween = gsap.to(track, {
        x: () => -getDistance(),
        ease: 'none',
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: () => `+=${Math.max(isDesktop ? 1400 : 1200, getDistance())}`,
          scrub: isDesktop ? 0.65 : 0.78,
          pin: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const idx = Math.min(
              FILM_FRAMES.length - 1,
              Math.max(0, Math.round(self.progress * (FILM_FRAMES.length - 1))),
            );
            setActiveIndex(idx);
            scrollBiasRef.current = self.progress * 6.5;
            const vel = Math.abs(self.getVelocity()) / 120;
            scrollVelRef.current = Math.min(36, Math.max(scrollVelRef.current, vel));
            if (progressBarRef.current) {
              progressBarRef.current.style.transform = `scaleX(${Math.max(0.06, self.progress).toFixed(3)})`;
            }
          },
        },
      });

      pinTriggerRef.current = tween.scrollTrigger ?? null;
      return () => {
        pinTriggerRef.current = null;
        gsap.set(track, { clearProps: 'transform' });
      };
    }, section);

    return () => {
      pinTriggerRef.current = null;
      ctx.revert();
    };
  }, []);

  // Keyboard navigation inside the lightbox modal
  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setLightboxIdx((prev) => (prev === null ? 0 : (prev + 1) % FILM_FRAMES.length));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setLightboxIdx((prev) =>
          prev === null ? 0 : (prev - 1 + FILM_FRAMES.length) % FILM_FRAMES.length,
        );
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxIdx]);

  // Real 3D perspective curving filmstrip ribbon + velocity-reactive wave amplitude
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const rail = railRef.current;
    if (!rail) return;

    const slots = Array.from(rail.querySelectorAll<HTMLElement>('[data-film-slot]'));
    const applyRibbon = (phase: number, velEnergy: number) => {
      const mobile = window.innerWidth < 768;
      const vw = Math.max(320, window.innerWidth);
      const baseAmp = mobile ? 12 : 20;
      const amp = baseAmp + Math.min(mobile ? 12 : 18, velEnergy * 0.7);
      const k = mobile ? 0.58 : 0.52;
      const stride = slots[0]?.offsetWidth || (mobile ? 238 : 310);

      slots.forEach((slot, i) => {
        const rect = slot.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const norm = Math.max(-1.4, Math.min(1.4, (centerX - vw / 2) / (vw / 2)));

        const angle = i * k + phase;
        const y = Math.sin(angle) * amp;
        const slope = (amp * k * Math.cos(angle)) / stride;
        const tangentZ = (Math.atan(slope) * 180) / Math.PI;

        // Real 3D cylindrical ribbon curvature on both desktop and mobile
        const curveY = mobile ? -norm * 10.5 : -norm * 13.5;
        const curveZ = mobile ? -Math.abs(norm) * 24 + 14 : -norm * norm * 34 + 14;
        const tiltX = Math.sin(angle) * (mobile ? 2.6 : 3.4);

        const isHovered = hoveredRef.current === i;
        if (isHovered) {
          slot.style.transform = `translate3d(0, ${(y - 10).toFixed(2)}px, 44px) rotateX(0deg) rotateY(0deg) rotateZ(0deg) scale(1.06)`;
        } else {
          slot.style.transform = `translate3d(0, ${y.toFixed(2)}px, ${curveZ.toFixed(2)}px) rotateX(${tiltX.toFixed(2)}deg) rotateY(${curveY.toFixed(2)}deg) rotateZ(${tangentZ.toFixed(2)}deg)`;
        }
      });
    };

    applyRibbon(0, 0);
    if (reduce) return;

    // Vertical scroll energy ripples the 3D celluloid ribbon even when thumb-scrolling vertically
    let lastWinY = window.scrollY;
    const onWinScroll = () => {
      const dy = Math.abs(window.scrollY - lastWinY);
      lastWinY = window.scrollY;
      scrollVelRef.current = Math.min(36, Math.max(scrollVelRef.current, dy * 0.75));
      scrollBiasRef.current += dy * 0.0028;
    };
    window.addEventListener('scroll', onWinScroll, { passive: true });

    let raf = 0;
    let phase = 0;
    let smoothedScroll = 0;
    let smoothedVel = 0;
    let inView = typeof IntersectionObserver === 'undefined';
    const sectionEl = sectionRef.current;

    const tick = () => {
      raf = 0;
      if (!inView || document.hidden) return;
      smoothedScroll += (scrollBiasRef.current - smoothedScroll) * 0.08;
      smoothedVel += (scrollVelRef.current - smoothedVel) * 0.12;
      scrollVelRef.current *= 0.9;
      if (!pausedRef.current) {
        phase += 0.008;
      }
      applyRibbon(phase + smoothedScroll, smoothedVel);
      raf = requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (!raf && inView && !document.hidden) {
        raf = requestAnimationFrame(tick);
      }
    };
    const stopLoop = () => {
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };

    const io =
      sectionEl && typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            ([entry]) => {
              inView = Boolean(entry?.isIntersecting);
              if (inView) startLoop();
              else stopLoop();
            },
            { rootMargin: '250px 0px' },
          )
        : null;
    if (io && sectionEl) io.observe(sectionEl);

    const onVisibility = () => {
      if (document.hidden) stopLoop();
      else startLoop();
    };
    document.addEventListener('visibilitychange', onVisibility);
    startLoop();
    return () => {
      io?.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('scroll', onWinScroll);
      stopLoop();
      cancelAnimationFrame(inertiaRafRef.current);
    };
  }, []);

  const lastActiveIdxRef = useRef(0);
  const handleRailScroll = useCallback(() => {
    const rail = railRef.current;
    if (!rail) return;
    const delta = Math.abs(rail.scrollLeft - lastScrollLeftRef.current);
    lastScrollLeftRef.current = rail.scrollLeft;
    scrollVelRef.current = Math.min(36, Math.max(scrollVelRef.current, delta));
    scrollBiasRef.current = rail.scrollLeft * 0.004;

    const railRect = rail.getBoundingClientRect();
    const center = railRect.left + railRect.width / 2;
    const children = Array.from(rail.querySelectorAll<HTMLElement>('[data-film-slot]'));
    let bestIdx = 0;
    let bestDist = Infinity;
    children.forEach((node, idx) => {
      const r = node.getBoundingClientRect();
      const d = Math.abs(r.left + r.width / 2 - center);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = idx;
      }
    });
    if (bestIdx !== lastActiveIdxRef.current) {
      lastActiveIdxRef.current = bestIdx;
      setActiveIndex(bestIdx);
    }
  }, []);

  const scrollFilm = (dir: -1 | 1) => {
    const st = pinTriggerRef.current;
    if (st) {
      const nextIdx = Math.max(0, Math.min(FILM_FRAMES.length - 1, activeIndex + dir * 2));
      const progress = nextIdx / Math.max(1, FILM_FRAMES.length - 1);
      window.scrollTo({
        top: st.start + progress * (st.end - st.start),
        behavior: 'smooth',
      });
      return;
    }
    const rail = railRef.current;
    if (!rail) return;
    rail.scrollBy({ left: dir * Math.max(260, Math.round(rail.clientWidth * 0.58)), behavior: 'smooth' });
  };

  const jumpToFrame = (idx: number) => {
    setActiveIndex(idx);
    const st = pinTriggerRef.current;
    if (st) {
      const progress = idx / Math.max(1, FILM_FRAMES.length - 1);
      window.scrollTo({
        top: st.start + progress * (st.end - st.start),
        behavior: 'smooth',
      });
      return;
    }
    const rail = railRef.current;
    if (!rail) return;
    const slots = rail.querySelectorAll<HTMLElement>('[data-film-slot]');
    const target = slots[idx];
    if (!target) return;
    const left = target.offsetLeft - (rail.clientWidth - target.offsetWidth) / 2;
    rail.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
  };

  // Momentum inertia drag scrolling (mobile / non-pinned viewports)
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pinTriggerRef.current || e.pointerType !== 'mouse' || e.button !== 0) return;
    const rail = railRef.current;
    if (!rail) return;
    cancelAnimationFrame(inertiaRafRef.current);
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startLeft: rail.scrollLeft,
      moved: 0,
      lastX: e.clientX,
      lastT: performance.now(),
      vel: 0,
    };
    rail.dataset.dragging = 'true';
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    const rail = railRef.current;
    if (!drag.active || !rail) return;
    const now = performance.now();
    const dt = Math.max(8, now - drag.lastT);
    const step = drag.lastX - e.clientX;
    drag.vel = step / dt;
    drag.lastX = e.clientX;
    drag.lastT = now;

    const dx = e.clientX - drag.startX;
    drag.moved = Math.max(drag.moved, Math.abs(dx));
    if (drag.moved > 4) {
      rail.scrollLeft = drag.startLeft - dx;
    }
  };

  const onPointerEnd = () => {
    const rail = railRef.current;
    const drag = dragRef.current;
    if (!drag.active) return;
    drag.active = false;
    if (rail) delete rail.dataset.dragging;

    // Coast smoothly using exponential friction
    let vx = drag.vel * 16;
    if (Math.abs(vx) > 0.8 && rail) {
      const coast = () => {
        vx *= 0.92;
        if (Math.abs(vx) < 0.35) return;
        rail.scrollLeft += vx;
        inertiaRafRef.current = requestAnimationFrame(coast);
      };
      inertiaRafRef.current = requestAnimationFrame(coast);
    }
  };

  const onClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (dragRef.current.moved > 6) {
      e.preventDefault();
      e.stopPropagation();
      dragRef.current.moved = 0;
    }
  };

  const activeFrame = FILM_FRAMES[activeIndex] ?? FILM_FRAMES[0];
  const modalFrame = lightboxIdx !== null ? FILM_FRAMES[lightboxIdx] : null;

  return (
    <section
      ref={sectionRef}
      id="field-roll"
      aria-labelledby="field-roll-heading"
      className="relative flex min-h-svh w-full flex-col justify-center overflow-x-clip bg-[#F4F4F2] pb-6 pt-[74px] text-[#111111] lg:pb-0 lg:pt-0"
    >
      {/* Top monochrome masthead with stacked letter reveal + split-flap section nav */}
      <div className="spread pt-2 sm:pt-4 lg:pt-10">
        <div className="grid gap-6 md:grid-cols-12 md:items-start">
          <div className="md:col-span-7">
            <h2
              id="field-roll-heading"
              aria-label="EWT Frames"
              className="font-display text-[clamp(2.4rem,9.5vw,7.4rem)] font-medium leading-[0.88] tracking-[-0.055em] text-[#111111]"
            >
              <StackedDisplayTitle text="EWT Frames" inView={titleInView} />
            </h2>
          </div>

          <div className="flex flex-col justify-between gap-5 md:col-span-5 md:min-h-[120px] md:items-end">
            <nav aria-label="Epiphany page sections" className="flex flex-wrap gap-x-5 gap-y-2 md:flex-col md:items-end md:gap-1.5">
              {[
                ['#album', 'ALBUM'],
                ['#field-roll', 'FRAMES'],
                ['#epiphany-shelf', '3D SHELF'],
                ['#article-drive-index', 'INDEX'],
              ].map(([href, label]) => (
                <a
                  key={href}
                  href={href}
                  className="inline-flex min-h-[36px] items-center font-mono-label text-[13px] tracking-[0.06em] text-[#111111]/80 transition-colors hover:text-[#111111]"
                >
                  <RollText label={label} />
                </a>
              ))}
            </nav>

            <p className="max-w-[30ch] text-[17px] leading-[1.4] tracking-[-0.01em] text-[#111111] sm:text-[20px] md:text-right">
              Classrooms, lobby stalls, plays and city evenings. Straight from Epiphany Vol. 8.1.
            </p>
          </div>
        </div>
      </div>

      {/* Real 3D perspective curved waving 35mm perforated filmstrip */}
      <div
        className="relative mt-4 pb-6 pt-2 sm:mt-6 sm:pb-8 sm:pt-2"
        style={{ perspective: '980px' }}
        onMouseEnter={() => { pausedRef.current = true; }}
        onMouseLeave={() => {
          pausedRef.current = false;
          hoveredRef.current = null;
          setHoveredIndex(null);
        }}
      >
        <div
          ref={railRef}
          onScroll={handleRailScroll}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
          onPointerLeave={onPointerEnd}
          onClickCapture={onClickCapture}
          style={{ transformStyle: 'preserve-3d' }}
          className="no-scrollbar overflow-visible px-6 py-8 select-none sm:px-10 sm:py-9 lg:px-11 lg:py-8"
          aria-label="35mm contact filmstrip of Epiphany Vol. 8.1 photographs"
        >
          <div
            ref={trackRef}
            style={{ transformStyle: 'preserve-3d' }}
            className="flex w-max items-stretch pr-16 lg:pr-24 will-change-transform"
          >
          {FILM_FRAMES.map((frame, idx) => {
            const isSelected = idx === activeIndex;
            const isDimmed = hoveredIndex !== null && hoveredIndex !== idx;
            return (
              <div
                key={frame.src}
                data-film-slot
                className={`relative -ml-[1px] w-[238px] shrink-0 snap-center first:ml-0 will-change-transform sm:w-[292px] lg:w-[310px] ${
                  hoveredIndex === idx ? 'z-30' : 'z-10'
                }`}
              >
                <div
                  className={`okoro-film-unit bg-[#141414] shadow-[0_20px_38px_rgba(17,17,17,0.2)] transition-[opacity,filter,box-shadow] duration-300 ${
                    isDimmed ? 'opacity-75 brightness-90' : 'opacity-100 brightness-100'
                  } ${hoveredIndex === idx ? 'shadow-[0_32px_60px_rgba(17,17,17,0.32)]' : ''}`}
                >
                  <SprocketRow />

                  <div className="relative flex items-center justify-between px-2.5 pb-1.5 font-mono-label text-[12px] tracking-[0.08em] text-[#F4F4F2]/75">
                    <span>{idx % 3 === 0 ? 'EWT' : 'TCET · 26'}</span>
                    <span className={isSelected || hoveredIndex === idx ? 'text-[#F26B45]' : 'text-[#F4F4F2]/60'}>
                      p.{frame.page}
                    </span>
                  </div>

                  <button
                    type="button"
                    draggable={false}
                    onClick={() => {
                      setActiveIndex(idx);
                      setLightboxIdx(idx);
                    }}
                    onMouseEnter={() => {
                      hoveredRef.current = idx;
                      setHoveredIndex(idx);
                      setActiveIndex(idx);
                    }}
                    onMouseLeave={() => {
                      hoveredRef.current = null;
                      setHoveredIndex(null);
                    }}
                    onPointerDown={(e) => {
                      if (e.pointerType !== 'mouse') {
                        hoveredRef.current = idx;
                        setHoveredIndex(idx);
                      }
                    }}
                    onPointerUp={(e) => {
                      if (e.pointerType !== 'mouse') {
                        hoveredRef.current = null;
                        setHoveredIndex(null);
                      }
                    }}
                    onPointerCancel={() => {
                      hoveredRef.current = null;
                      setHoveredIndex(null);
                    }}
                    onFocus={() => {
                      hoveredRef.current = idx;
                      setHoveredIndex(idx);
                      setActiveIndex(idx);
                    }}
                    aria-label={`${frame.title}, ${frame.meta} (${frame.year}). Open frame preview`}
                    className="group block w-full px-1.5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#F26B45]"
                  >
                    <div className="aspect-[3/2] w-full overflow-hidden rounded-[2px] bg-[#242422]">
                      <img
                        src={frame.src}
                        alt={frame.alt}
                        loading="lazy"
                        decoding="async"
                        draggable={false}
                        className={`pointer-events-none h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.06] ${frame.imgClass ?? 'object-[50%_14%]'}`}
                      />
                    </div>
                  </button>

                  <div className="flex items-center justify-between px-2.5 pt-1.5 font-mono-label text-[12px] tracking-[0.06em] text-[#F4F4F2]/85">
                    <span>{frame.frameNo} ▸ {frame.frameNo}A</span>
                    <span className="truncate pl-2 text-[#F4F4F2]/65">{frame.title}</span>
                  </div>

                  <SprocketRow />
                </div>
              </div>
            );
          })}
          </div>
        </div>

        {/* Bottom telemetry bar: Mumbai clock + arrows + frame ticks + live active frame */}
        <div className="spread mt-2 flex flex-wrap items-center justify-between gap-4 border-t border-[#D8D8D2] pt-5">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-2 font-mono-label text-[13px] text-[#4C4C48]">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[#111111]" />
              Mumbai {mumbaiTime}
            </span>
            <span className="hidden font-mono-label text-[12px] text-[#666660] lg:inline">
              Scroll to browse all {FILM_FRAMES.length} frames
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => scrollFilm(-1)}
                aria-label="Scroll filmstrip left"
                className="btn-press flex h-10 w-10 items-center justify-center rounded-full border border-[#D2D2CC] bg-white text-[#111111] hover:bg-[#111111] hover:text-[#F4F4F2]"
              >
                <ArrowLeft aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
              </button>
              <button
                type="button"
                onClick={() => scrollFilm(1)}
                aria-label="Scroll filmstrip right"
                className="btn-press flex h-10 w-10 items-center justify-center rounded-full border border-[#D2D2CC] bg-white text-[#111111] hover:bg-[#111111] hover:text-[#F4F4F2]"
              >
                <ArrowRight aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>
            <div className="hidden items-center gap-1 sm:flex" role="group" aria-label="Jump to film frame">
              {FILM_FRAMES.map((frame, idx) => (
                <button
                  key={frame.frameNo}
                  type="button"
                  onClick={() => jumpToFrame(idx)}
                  aria-label={`Jump to frame ${frame.frameNo}: ${frame.title}`}
                  className={`h-2 rounded-full transition-all duration-200 ${
                    idx === activeIndex ? 'w-6 bg-[#111111]' : 'w-2 bg-[#CFCFC7] hover:bg-[#888880]'
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="text-left sm:text-right">
            <p className="text-[15px] font-medium text-[#111111]">{activeFrame.title}</p>
            <p className="font-mono-label text-[13px] text-[#666660]">
              {activeFrame.meta}, {activeFrame.year} · p.{activeFrame.page}
            </p>
          </div>
        </div>

        {/* Hairline scroll progress bar matching Even Sem Storyline */}
        <div className="spread mt-3 flex items-center gap-3">
          <span className="shrink-0 font-mono-label text-[11px] uppercase tracking-[0.08em] text-[#666660]">
            01 - {String(FILM_FRAMES.length).padStart(2, '0')}
          </span>
          <div className="relative h-[2px] flex-1 overflow-hidden rounded-full bg-[#111111]/12">
            <span
              ref={progressBarRef}
              className="block h-full w-full origin-left bg-[#F26B45]"
              style={{ transform: 'scaleX(0.06)' }}
            />
          </div>
          <span className="shrink-0 font-mono-label text-[11px] uppercase tracking-[0.08em] text-[#111111]">
            Scroll →
          </span>
        </div>
      </div>

      {/* Lightbox modal for inspecting any filmstrip frame */}
      <Dialog open={modalFrame !== null} onOpenChange={(open) => { if (!open) setLightboxIdx(null); }}>
        <DialogContent
          showCloseButton={false}
          className="max-w-2xl overflow-hidden rounded-[28px] border border-[#D8D8D2] bg-[#F4F4F2] p-0 text-[#111111]"
        >
          {modalFrame && (
            <div>
              <div className="relative bg-[#141414] p-4 sm:p-5">
                <button
                  type="button"
                  onClick={() => setLightboxIdx(null)}
                  aria-label="Close preview"
                  className="btn-press absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-[#141414]/85 text-[#F4F4F2] ring-1 ring-[#F4F4F2]/25 hover:bg-[#F26B45] hover:text-[#141414]"
                >
                  <X aria-hidden="true" className="h-4 w-4" strokeWidth={2} />
                </button>
                <img
                  src={modalFrame.src}
                  alt={modalFrame.alt}
                  decoding="async"
                  className="mx-auto max-h-[55vh] w-full rounded-[6px] object-contain"
                />
                <div className="mt-3 flex items-center justify-between font-mono-label text-[12px] tracking-[0.08em] text-[#F4F4F2]/75">
                  <span>
                    EWT FRAMES · FRAME {modalFrame.frameNo.padStart(2, '0')} / {FILM_FRAMES.length}
                  </span>
                  <span>PDF p.{modalFrame.page}</span>
                </div>
              </div>

              <div className="p-6">
                <DialogHeader>
                  <DialogTitle className="font-display text-[26px] font-medium text-[#111111]">
                    {modalFrame.title}
                  </DialogTitle>
                  <DialogDescription className="text-[15px] leading-relaxed text-[#555550]">
                    {modalFrame.summary}
                  </DialogDescription>
                </DialogHeader>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        const page = modalFrame.page;
                        setLightboxIdx(null);
                        onJumpToPage(page);
                      }}
                      className="btn-press inline-flex min-h-[44px] items-center rounded-full bg-[#111111] px-5 text-[14px] font-medium text-[#F4F4F2] hover:bg-[#F26B45] hover:text-[#111111]"
                    >
                      <RollText label={`Jump to PDF p.${modalFrame.page}`} />
                    </button>
                    <Link
                      to={modalFrame.route}
                      onClick={() => setLightboxIdx(null)}
                      className="inline-flex min-h-[44px] items-center rounded-full border border-[#CFCFC8] bg-white px-5 text-[14px] font-medium text-[#111111] hover:bg-[#E8E8E2]"
                    >
                      <RollText label="Open chapter →" />
                    </Link>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxIdx((prev) =>
                          prev === null ? 0 : (prev - 1 + FILM_FRAMES.length) % FILM_FRAMES.length,
                        )
                      }
                      aria-label="Previous frame"
                      className="btn-press flex h-10 w-10 items-center justify-center rounded-full border border-[#CFCFC8] bg-white text-[#111111] hover:bg-[#111111] hover:text-[#F4F4F2]"
                    >
                      <ArrowLeft aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxIdx((prev) =>
                          prev === null ? 0 : (prev + 1) % FILM_FRAMES.length,
                        )
                      }
                      aria-label="Next frame"
                      className="btn-press flex h-10 w-10 items-center justify-center rounded-full border border-[#CFCFC8] bg-white text-[#111111] hover:bg-[#111111] hover:text-[#F4F4F2]"
                    >
                      <ArrowRight aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
