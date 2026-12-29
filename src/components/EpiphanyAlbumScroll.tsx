import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { resolveAssetUrl } from '@/lib/utils';

gsap.registerPlugin(ScrollTrigger);

interface EpiphanyAlbumScrollProps {
  volume: string;
  pages: number;
  pdfFilename: string;
  pdfSizeMB: number | null;
  editor: string;
  onJumpToPage: (pageNum: number) => void;
}

function CurvedArrow({ className = '' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 68 44" fill="none" className={className}>
      <path
        data-draw-path
        d="M4 6C10 26 30 35 60 30"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        data-draw-path
        d="M50 22L61 30L51 39"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CurvedArrowDownLeft({ className = '' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 56" fill="none" className={className}>
      <path
        data-draw-path
        d="M38 6C18 8 10 22 14 48"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        data-draw-path
        d="M6 40L14 50L22 39"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CurvedArrowUp({ className = '' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 44 56" fill="none" className={className}>
      <path
        data-draw-path
        d="M30 50C28 30 22 18 12 8"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        data-draw-path
        d="M8 18L10 6L22 10"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function PrintCard({
  src,
  alt,
  caption,
  pageNum,
  onJumpToPage,
  className = '',
  imgClass = 'object-cover object-center',
}: {
  src: string;
  alt: string;
  caption: string;
  pageNum: number;
  onJumpToPage: (p: number) => void;
  className?: string;
  imgClass?: string;
}) {
  const btnRef = useRef<HTMLButtonElement>(null);
  const moveRafRef = useRef(0);

  const handleMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const clientX = e.clientX;
    const clientY = e.clientY;
    if (moveRafRef.current) cancelAnimationFrame(moveRafRef.current);
    moveRafRef.current = requestAnimationFrame(() => {
      moveRafRef.current = 0;
      const el = btnRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const px = (clientX - r.left) / r.width - 0.5;
      const py = (clientY - r.top) / r.height - 0.5;
      el.style.transform = `perspective(900px) rotateX(${(-py * 8).toFixed(2)}deg) rotateY(${(px * 9).toFixed(2)}deg) translateY(-6px) scale(1.025)`;
    });
  };

  const handleDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = btnRef.current;
    if (!el) return;
    el.style.transform = 'perspective(820px) rotateX(4deg) translateY(-4px) scale(0.975)';
  };

  const handleLeave = () => {
    const el = btnRef.current;
    if (el) el.style.transform = '';
  };

  return (
    <button
      ref={btnRef}
      type="button"
      onClick={() => onJumpToPage(pageNum)}
      onPointerMove={handleMove}
      onPointerDown={handleDown}
      onPointerUp={handleLeave}
      onPointerCancel={handleLeave}
      onPointerLeave={handleLeave}
      aria-label={`Open ${caption} on Epiphany page ${pageNum}`}
      className={`keepsake-print group relative block overflow-hidden border-[7px] border-white bg-white text-left transition-[transform,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1F0B08] ${className}`}
    >
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        draggable={false}
        className={`h-full w-full rounded-[13px] transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04] ${imgClass}`}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-2 right-2 rounded-full bg-[#1A1816]/85 px-2.5 py-0.5 font-mono-label text-[12px] text-[#F8F5F1] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
      >
        p.{String(pageNum).padStart(2, '0')} →
      </span>
    </button>
  );
}

const BEAT_LABELS = [
  'Opening',
  'Cover',
  'Issue',
  'Spreads',
  'Archive',
  'Read',
] as const;

export function EpiphanyAlbumScroll({
  volume,
  pages,
  pdfFilename,
  pdfSizeMB,
  editor,
  onJumpToPage,
}: EpiphanyAlbumScrollProps) {
  const pinRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const mobileWrapRef = useRef<HTMLDivElement>(null);
  const mobilePrintsPinRef = useRef<HTMLDivElement>(null);
  const mobileStripRef = useRef<HTMLDivElement>(null);
  const mobilePrintsBarRef = useRef<HTMLSpanElement>(null);
  const triggerRef = useRef<ScrollTrigger | null>(null);
  const progressBarRef = useRef<HTMLSpanElement>(null);
  const progressPctRef = useRef<HTMLSpanElement>(null);
  const skyWashRef = useRef<HTMLDivElement>(null);
  const lastBeatRef = useRef(0);
  const [activeBeat, setActiveBeat] = useState(0);
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : true,
  );

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    setIsDesktop(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    if (!isDesktop) {
      const mWrap = mobileWrapRef.current;
      if (!mWrap) return;
      const ctx = gsap.context(() => {
        gsap.from('[data-m-album-enter]', {
          y: 22,
          opacity: 0,
          duration: 0.68,
          stagger: 0.07,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        });

        // Overlapping tilted cover & cohort 3D parallax as you scroll vertically
        gsap.fromTo(
          '[data-m-cover]',
          { y: 18, rotation: 5.5, scale: 0.96 },
          {
            y: -22,
            rotation: 1,
            scale: 1.02,
            ease: 'none',
            scrollTrigger: {
              trigger: '[data-m-stack]',
              start: 'top 92%',
              end: 'bottom 18%',
              scrub: 0.65,
            },
          },
        );
        gsap.fromTo(
          '[data-m-cohort]',
          { y: -14, rotation: -5.2, scale: 0.95 },
          {
            y: 20,
            rotation: -1.4,
            scale: 1.03,
            ease: 'none',
            scrollTrigger: {
              trigger: '[data-m-stack]',
              start: 'top 92%',
              end: 'bottom 18%',
              scrub: 0.65,
            },
          },
        );

        // Ink illumination on mobile manifesto (dark studio velvet)
        gsap.utils.toArray<HTMLElement>('[data-m-ink-reveal]', mWrap).forEach((el) => {
          gsap.fromTo(
            el,
            { color: '#6E6A63' },
            {
              color: '#ECE6D8',
              ease: 'none',
              scrollTrigger: {
                trigger: el,
                start: 'top 88%',
                end: 'top 52%',
                scrub: true,
              },
            },
          );
        });

        // Self-drawing curved SVG arrow on mobile
        gsap.utils.toArray<SVGPathElement>('[data-m-draw] [data-draw-path]', mWrap).forEach((path) => {
          const len = path.getTotalLength();
          gsap.set(path, { strokeDasharray: len, strokeDashoffset: len });
          gsap.to(path, {
            strokeDashoffset: 0,
            ease: 'none',
            scrollTrigger: {
              trigger: path.closest('svg') || path,
              start: 'top 90%',
              end: 'top 60%',
              scrub: true,
            },
          });
        });

        // Smooth rag-paper -> calm sky-wash shift at the end of mobile album
        gsap.fromTo(
          '[data-m-sky-wash]',
          { opacity: 0 },
          {
            opacity: 0.85,
            ease: 'none',
            scrollTrigger: {
              trigger: mWrap,
              start: '48% top',
              end: 'bottom bottom',
              scrub: true,
            },
          },
        );

        // Mobile pinned vertical-to-horizontal scroll through all field prints (matches Even Sem Storyline)
        const pPin = mobilePrintsPinRef.current;
        const pStrip = mobileStripRef.current;
        if (pPin && pStrip) {
          const slots = gsap.utils.toArray<HTMLElement>('[data-m-print-slot]', pStrip);
          const getDist = () => Math.max(0, pStrip.scrollWidth - window.innerWidth + 44);

          const driftPrints = () => {
            const half = window.innerWidth / 2;
            slots.forEach((slot) => {
              const r = slot.getBoundingClientRect();
              const norm = Math.max(-1.4, Math.min(1.4, (r.left + r.width / 2 - half) / half));
              const abs = Math.abs(norm);
              slot.style.transform = `perspective(900px) translate3d(0, ${(abs * abs * 12).toFixed(1)}px, ${(-abs * 24 + 12).toFixed(1)}px) rotateY(${(-norm * 11).toFixed(2)}deg) rotateZ(${(norm * 2.8).toFixed(2)}deg) scale(${(1 + 0.04 * Math.max(0, 1 - abs)).toFixed(3)})`;
            });
          };

          driftPrints();
          gsap.to(pStrip, {
            x: () => -getDist(),
            ease: 'none',
            scrollTrigger: {
              trigger: pPin,
              start: 'top top',
              end: () => `+=${Math.max(960, getDist())}`,
              scrub: 0.78,
              pin: true,
              anticipatePin: 1,
              invalidateOnRefresh: true,
              onUpdate: (self) => {
                driftPrints();
                if (mobilePrintsBarRef.current) {
                  mobilePrintsBarRef.current.style.transform = `scaleX(${Math.max(0.08, self.progress).toFixed(3)})`;
                }
              },
              onRefresh: driftPrints,
            },
          });
        }
      }, mWrap);
      return () => ctx.revert();
    }

    const mm = gsap.matchMedia();
    mm.add('(min-width: 1024px)', () => {
      const wrap = pinRef.current;
      const rail = railRef.current;
      if (!wrap || !rail) return;

      // Crisp opening arrival stagger
      gsap.from('[data-album-enter]', {
        y: 22,
        opacity: 0,
        duration: 0.75,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });

      const getDist = () => Math.max(0, rail.scrollWidth - window.innerWidth);
      const tween = gsap.to(rail, {
        x: () => -getDist(),
        ease: 'none',
        scrollTrigger: {
          trigger: wrap,
          start: 'top top',
          end: () => `+=${Math.max(1400, getDist())}`,
          scrub: 0.75,
          pin: true,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const p = self.progress;
            if (progressBarRef.current) {
              progressBarRef.current.style.width = `${Math.max(8, p * 100).toFixed(2)}%`;
            }
            if (progressPctRef.current) {
              progressPctRef.current.textContent = `${Math.round(p * 100)}%`;
            }
            if (skyWashRef.current) {
              const wash = Math.max(0, Math.min(1, (p - 0.52) / 0.48)) * 0.85;
              skyWashRef.current.style.opacity = wash.toFixed(3);
            }
            const beat = Math.min(
              BEAT_LABELS.length - 1,
              Math.round(p * (BEAT_LABELS.length - 1)),
            );
            if (beat !== lastBeatRef.current) {
              lastBeatRef.current = beat;
              setActiveBeat(beat);
            }
          },
        },
      });
      triggerRef.current = tween.scrollTrigger ?? null;

      // Deep background watermark drifts slower than the prints
      gsap.fromTo(
        '[data-album-watermark]',
        { x: 0 },
        {
          x: -360,
          ease: 'none',
          scrollTrigger: {
            trigger: wrap,
            start: 'top top',
            end: () => `+=${Math.max(1400, getDist())}`,
            scrub: 0.9,
          },
        },
      );

      // Multi-plane parallax + subtle camera-dolly tilt on every print
      const floaters = gsap.utils.toArray<HTMLElement>('[data-album-drift]', rail);
      floaters.forEach((el) => {
        const shiftX = Number(el.dataset.albumDrift || '24');
        const shiftY = Number(el.dataset.albumLift || '0');
        const tilt = Number(el.dataset.albumTilt || '0');
        gsap.fromTo(
          el,
          { x: shiftX, y: shiftY, rotation: -tilt },
          {
            x: -shiftX,
            y: -shiftY,
            rotation: tilt,
            ease: 'none',
            scrollTrigger: {
              trigger: el,
              containerAnimation: tween,
              start: 'left right',
              end: 'right left',
              scrub: true,
            },
          },
        );
      });

      // Ink illumination: muted editorial phrases brighten smoothly to warm cream ink as you glide past
      const inkWords = gsap.utils.toArray<HTMLElement>('[data-ink-reveal]', rail);
      inkWords.forEach((el) => {
        gsap.fromTo(
          el,
          { color: '#6E6A63' },
          {
            color: '#ECE6D8',
            ease: 'none',
            scrollTrigger: {
              trigger: el,
              containerAnimation: tween,
              start: 'left 88%',
              end: 'left 52%',
              scrub: true,
            },
          },
        );
      });

      // Hand-drawn curved arrows draw themselves as they enter view
      const drawPaths = gsap.utils.toArray<SVGPathElement>('[data-draw-path]', rail);
      drawPaths.forEach((path) => {
        const len = path.getTotalLength();
        gsap.set(path, { strokeDasharray: len, strokeDashoffset: len });
        gsap.to(path, {
          strokeDashoffset: 0,
          ease: 'none',
          scrollTrigger: {
            trigger: path.closest('svg') || path,
            containerAnimation: tween,
            start: 'left 92%',
            end: 'left 60%',
            scrub: true,
          },
        });
      });

      return () => {
        triggerRef.current = null;
        tween.kill();
      };
    });

    return () => mm.revert();
  }, [isDesktop]);

  const jumpToBeat = (index: number) => {
    const st = triggerRef.current;
    if (!st) return;
    const ratio = index / Math.max(1, BEAT_LABELS.length - 1);
    const targetY = st.start + (st.end - st.start) * ratio;
    window.scrollTo({ top: targetY, behavior: 'smooth' });
  };

  return (
    <section
      id="album"
      aria-labelledby="album-title"
      className="relative w-full overflow-x-clip bg-[#141414] text-[#ECE6D8]"
    >
      {/* DESKTOP: Keepsake pinned horizontal photo album scroll on deep dark studio canvas */}
      {isDesktop && (
      <div
        ref={pinRef}
        className="relative flex min-h-[min(100svh,820px)] flex-col justify-between overflow-hidden"
      >
        {/* Subtle dark charcoal-slate wash that fades in smoothly as you finish the album (zero gradients) */}
        <div
          ref={skyWashRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[#1B1F22] transition-opacity duration-150"
          style={{ opacity: 0 }}
        />

        {/* Deep parallax serif watermark */}
        <div
          aria-hidden="true"
          data-album-watermark
          className="pointer-events-none absolute bottom-16 left-8 select-none font-album text-[clamp(8rem,18vw,16rem)] font-normal leading-none tracking-[-0.04em] text-[#ECE6D8]/[0.04] will-change-transform"
        >
          Vol. {volume}
        </div>

        {/* Top quiet album masthead cleared below floating white pill navbar */}
        <div className="pointer-events-none relative z-20 flex items-center justify-between px-12 pt-[96px]">
          <div data-album-enter className="flex items-center gap-3">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#FF4D1F]" aria-hidden="true" />
            <span className="font-album text-[19px] font-medium tracking-[-0.015em] text-[#ECE6D8]">
              Epiphany Vol. {volume}
            </span>
            <span className="font-mono-label text-[13px] text-[#A7A194]">
              · {pages} pages · Edited by {editor}
            </span>
          </div>
          <a
            data-album-enter
            href={resolveAssetUrl(pdfFilename)}
            download={pdfFilename.trim().startsWith('/') || !pdfFilename.includes(':')}
            target={pdfFilename.trim().startsWith('/') || !pdfFilename.includes(':') ? undefined : '_blank'}
            rel="noreferrer"
            className="pointer-events-auto inline-flex min-h-[42px] items-center rounded-full border border-[#ECE6D8]/25 bg-[#1F1F1D] px-5 font-album text-[15px] text-[#ECE6D8] shadow-[0_6px_18px_rgba(0,0,0,0.3)] transition-all hover:-translate-y-0.5 hover:bg-[#ECE6D8] hover:text-[#141414]"
          >
            Download PDF{pdfSizeMB ? ` (${pdfSizeMB} MB)` : ''}
          </a>
        </div>

        {/* Horizontal drifting scrapbook stage */}
        <div className="relative z-10 flex flex-1 items-center">
          <div
            ref={railRef}
            className="flex h-[580px] w-max items-center gap-20 pl-16 pr-28 will-change-transform"
          >
            {/* Beat 1: Opening calm statement */}
            <div className="relative flex w-[348px] shrink-0 flex-col justify-center">
              <h1
                id="album-title"
                data-album-enter
                className="font-album text-[42px] font-normal leading-[1.14] tracking-[-0.018em] text-[#ECE6D8]"
              >
                Collect and keep your memories{' '}
                <span className="text-[#8E887C]">in a calm and printed place.</span>
              </h1>
              <div data-album-enter className="mt-9 flex flex-wrap items-center gap-3">
                <a
                  href="#epiphany-shelf"
                  className="inline-flex min-h-[46px] items-center rounded-full bg-[#ECE6D8] px-6 font-album text-[16px] text-[#141414] shadow-[0_6px_18px_rgba(0,0,0,0.35)] transition-all hover:-translate-y-0.5 hover:bg-[#FF4D1F] hover:text-[#141414]"
                >
                  Open 3D shelf
                </a>
                <a
                  href="#field-roll"
                  className="inline-flex min-h-[46px] items-center px-2 font-album text-[15px] text-[#A7A194] underline decoration-[#ECE6D8]/35 underline-offset-[5px] hover:text-[#ECE6D8]"
                >
                  EWT Frames
                </a>
              </div>
              <div data-album-enter className="mt-12 flex items-center gap-3 self-end text-[#ECE6D8]/80">
                <span className="font-hand text-[21px] leading-none">Read more</span>
                <CurvedArrow className="h-9 w-12 translate-y-2 text-[#FF4D1F]" />
              </div>
            </div>

            {/* Beat 2: Two overlapping tilted prints (cover + wide 16:10 cohort) */}
            <div className="relative h-[540px] w-[520px] shrink-0">
              <div
                data-album-enter
                data-album-drift="26"
                data-album-lift="-10"
                data-album-tilt="2"
                className="absolute right-0 top-8 aspect-[849/1200] w-[268px] -rotate-[2.5deg] will-change-transform"
              >
                <PrintCard
                  src="/images/epiphany_cover.webp"
                  alt="Epiphany Volume 8.1 printed cover"
                  caption="Epiphany Vol. 8.1 cover"
                  pageNum={1}
                  onJumpToPage={onJumpToPage}
                  className="h-full w-full"
                />
              </div>
              <div
                data-album-enter
                data-album-drift="-22"
                data-album-lift="14"
                data-album-tilt="-1.8"
                className="absolute bottom-8 left-0 z-10 h-[222px] w-[356px] rotate-[2.2deg] will-change-transform"
              >
                <PrintCard
                  src="/images/hero-editorial.webp"
                  alt="Thirteen TCET-EWT volunteers behind illuminated white EWT letters"
                  caption="Karnival and orientation cohort"
                  pageNum={30}
                  onJumpToPage={onJumpToPage}
                  className="h-full w-full"
                  imgClass="object-cover object-center"
                />
              </div>
            </div>

            {/* Beat 3: Handwritten note + ink-illuminating two-tone manifesto */}
            <div className="relative flex w-[350px] shrink-0 flex-col justify-center">
              <div className="mb-5 flex items-start gap-2 self-start text-[#FF4D1F]">
                <span className="font-hand -rotate-3 text-[22px] leading-[1.15]">
                  A new kind of
                  <br />
                  student issue
                </span>
              </div>
              <p className="font-album text-[36px] font-normal leading-[1.2] tracking-[-0.015em] text-[#ECE6D8]">
                Fifty printed pages{' '}
                <span data-ink-reveal>
                  holding weekend schools, campus drives, essays,
                </span>{' '}
                <span className="text-[#8E887C]">
                  and the faces behind our odd semester at TCET.
                </span>
              </p>
            </div>

            {/* Beat 4: Trio of tilted field prints with self-drawing curved arrows */}
            <div className="relative h-[540px] w-[710px] shrink-0">
              <div className="absolute left-6 top-8 z-20 flex flex-col items-center text-[#ECE6D8]/90">
                <span className="font-hand text-[21px]">Weekend schools</span>
              </div>
              <div
                data-album-drift="18"
                data-album-lift="-12"
                data-album-tilt="2.2"
                className="absolute left-0 top-20 h-[288px] w-[228px] -rotate-[3deg] will-change-transform"
              >
                <PrintCard
                  src="/images/p35_x2858.webp"
                  alt="Matrubhumi School students holding alphabet notebooks"
                  caption="Matrubhumi School visits"
                  pageNum={35}
                  onJumpToPage={onJumpToPage}
                  className="h-full w-full"
                  imgClass="object-cover object-[50%_18%]"
                />
              </div>

              <div
                data-album-drift="-24"
                data-album-lift="16"
                data-album-tilt="-2"
                className="absolute left-[198px] top-[185px] z-10 h-[268px] w-[248px] rotate-[2.4deg] will-change-transform"
              >
                <PrintCard
                  src="/images/p37_x2873.webp"
                  alt="TCET volunteers at the Seva Vivek handmade rakhi stall"
                  caption="Seva Vivek rakhi stall"
                  pageNum={37}
                  onJumpToPage={onJumpToPage}
                  className="h-full w-full"
                  imgClass="object-cover object-[50%_20%]"
                />
              </div>
              <div className="absolute bottom-5 left-[250px] flex items-center gap-2 text-[#ECE6D8]/85">
                <CurvedArrowUp className="h-10 w-8 text-[#FF4D1F]" />
                <span className="font-hand text-[20px] leading-tight">
                  Handmade rakhis
                  <br />
                  in the lobby
                </span>
              </div>

              <div className="absolute right-8 top-2 flex items-center gap-2 text-[#ECE6D8]/85">
                <CurvedArrowDownLeft className="h-12 w-10 translate-y-4 text-[#FF4D1F]" />
                <span className="font-hand rotate-2 text-[21px]">Gateway of India</span>
              </div>
              <div
                data-album-drift="28"
                data-album-lift="-10"
                data-album-tilt="1.8"
                className="absolute right-0 top-[96px] h-[214px] w-[320px] -rotate-[1.6deg] will-change-transform"
              >
                <PrintCard
                  src="/images/p41_x2896.webp"
                  alt="TCET-EWT volunteers gathered in front of the Gateway of India for Bhajan Sandhya"
                  caption="Bhajan Sandhya at Gateway of India"
                  pageNum={41}
                  onJumpToPage={onJumpToPage}
                  className="h-full w-full"
                  imgClass="object-cover object-center"
                />
              </div>
            </div>

            {/* Beat 5: Ink-illuminating archive statement */}
            <div className="relative flex w-[380px] shrink-0 flex-col justify-center">
              <p className="font-album text-[34px] font-normal leading-[1.24] tracking-[-0.015em] text-[#8E887C]">
                No inflated counters. No stock photos.{' '}
                <span data-ink-reveal>
                  Every single frame comes straight from the printed pages of Epiphany Vol. {volume}.
                </span>
              </p>
              <div className="mt-8 flex items-start gap-2 self-end text-[#ECE6D8]/85">
                <CurvedArrowUp className="h-12 w-9 text-[#FF4D1F]" />
                <span className="font-hand mt-6 rotate-[-4deg] text-[21px] leading-tight">
                  100% student
                  <br />
                  documented
                </span>
              </div>
            </div>

            {/* Beat 6: Closing cream callout card popping vividly off dark studio ground */}
            <div className="flex w-[336px] shrink-0 flex-col justify-center rounded-[28px] bg-[#ECE6D8] p-9 text-[#141414] shadow-[0_24px_60px_rgba(0,0,0,0.45)]">
              <h2 className="font-album text-[36px] font-normal leading-[1.12] tracking-[-0.02em] text-[#141414]">
                Turn through all {pages} pages.
              </h2>
              <p className="mt-4 font-album text-[17px] leading-relaxed text-[#5C5A55]">
                Scroll through EWT Frames right below, flip the full issue in-site, or keep the web PDF on your phone.
              </p>
              <div className="mt-7 flex flex-col gap-2.5">
                <a
                  href="#field-roll"
                  className="inline-flex min-h-[48px] items-center justify-center rounded-full bg-[#141414] px-6 font-album text-[15px] text-[#ECE6D8] transition-colors hover:bg-[#FF4D1F] hover:text-[#141414]"
                >
                  Explore EWT Frames ↓
                </a>
                <a
                  href="#epiphany-shelf"
                  className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-[#141414]/20 bg-white/70 px-6 font-album text-[15px] text-[#141414] transition-colors hover:bg-white"
                >
                  Open {pages}-page 3D shelf
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Quiet bottom scroll rail with clickable beat indicators */}
        <div className="relative z-20 flex items-center justify-between px-12 pb-7">
          <div className="flex items-center gap-1.5" role="group" aria-label="Jump to album chapter">
            {BEAT_LABELS.map((label, i) => (
              <button
                key={label}
                type="button"
                onClick={() => jumpToBeat(i)}
                className={`inline-flex min-h-[36px] items-center rounded-full px-3.5 font-mono-label text-[12px] transition-colors ${
                  i === activeBeat
                    ? 'bg-[#FF4D1F] text-[#141414] font-semibold'
                    : 'text-[#A7A194] hover:bg-[#ECE6D8]/12 hover:text-[#ECE6D8]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-3">
            <div aria-hidden="true" className="relative h-1 w-32 overflow-hidden rounded-full bg-[#ECE6D8]/18">
              <span
                ref={progressBarRef}
                className="block h-full rounded-full bg-[#FF4D1F]"
                style={{ width: '8%' }}
              />
            </div>
            <span
              ref={progressPctRef}
              className="w-10 text-right font-mono-label text-[13px] text-[#A7A194]"
            >
              0%
            </span>
          </div>
        </div>
      </div>
      )}

      {/* MOBILE / TABLET: Dark studio vertical scrapbook flow with 3D parallax & swipe-wave */}
      {!isDesktop && (
      <div ref={mobileWrapRef} className="relative overflow-x-clip px-5 pb-12 pt-[96px] sm:px-8 sm:pb-14 sm:pt-[108px]">
        <div
          aria-hidden="true"
          data-m-sky-wash
          className="pointer-events-none absolute inset-0 bg-[#1B1F22] opacity-0"
        />

        <div className="relative z-10">
          <div data-m-album-enter className="flex flex-wrap items-center gap-2">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#FF4D1F]" aria-hidden="true" />
            <span className="font-album text-[17px] font-medium text-[#ECE6D8]">
              Epiphany Vol. {volume}
            </span>
            <span className="font-mono-label text-[13px] text-[#A7A194]">
              · {pages} pages
            </span>
          </div>

          <h1
            id="album-title"
            data-m-album-enter
            className="mt-4 font-album text-[clamp(2rem,8.5vw,3rem)] font-normal leading-[1.12] tracking-[-0.02em] text-[#ECE6D8]"
          >
            Collect and keep your memories{' '}
            <span className="text-[#8E887C]">in a calm and printed place.</span>
          </h1>

          <div data-m-album-enter className="mt-6 flex flex-wrap items-center gap-2.5">
            <a
              href="#epiphany-shelf"
              className="btn-press inline-flex min-h-[46px] items-center rounded-full bg-[#FF4D1F] px-5 font-album text-[15px] font-medium text-[#141414]"
            >
              Open 3D shelf
            </a>
            <a
              href={resolveAssetUrl(pdfFilename)}
              download={pdfFilename.trim().startsWith('/') || !pdfFilename.includes(':')}
              target={pdfFilename.trim().startsWith('/') || !pdfFilename.includes(':') ? undefined : '_blank'}
              rel="noreferrer"
              className="btn-press inline-flex min-h-[46px] items-center rounded-full border border-[#ECE6D8]/25 bg-[#1F1F1D] px-5 font-album text-[15px] text-[#ECE6D8]"
            >
              PDF{pdfSizeMB ? ` (${pdfSizeMB} MB)` : ''}
            </a>
          </div>

          <div
            data-m-stack
            className="relative mx-auto mt-10 h-[372px] max-w-[360px]"
            style={{ perspective: '960px' }}
          >
            <div
              data-m-cover
              className="absolute right-0 top-0 aspect-[849/1200] w-[190px] rotate-[2.2deg] will-change-transform"
            >
              <PrintCard
                src="/images/epiphany_cover.webp"
                alt="Epiphany Volume 8.1 printed cover"
                caption="Epiphany Vol. 8.1 cover"
                pageNum={1}
                onJumpToPage={onJumpToPage}
                className="h-full w-full"
              />
            </div>
            <div
              data-m-cohort
              className="absolute bottom-2 left-0 z-10 h-[148px] w-[238px] -rotate-[2.4deg] will-change-transform"
            >
              <PrintCard
                src="/images/hero-editorial.webp"
                alt="Thirteen TCET-EWT volunteers behind illuminated white EWT letters"
                caption="Karnival and orientation cohort"
                pageNum={30}
                onJumpToPage={onJumpToPage}
                className="h-full w-full"
              />
            </div>
          </div>

          <div
            ref={mobilePrintsPinRef}
            className="-mx-5 mt-8 flex min-h-svh flex-col justify-center overflow-x-clip px-5 pb-6 pt-[78px] sm:-mx-8 sm:px-8"
          >
            <div data-m-draw className="flex items-center justify-between gap-3">
              <p className="font-hand -rotate-1 text-[21px] text-[#ECE6D8]/85">
                Edited by {editor} · 100% student documented
              </p>
              <CurvedArrow className="h-8 w-11 shrink-0 text-[#FF4D1F]" />
            </div>
            <p className="mt-3 font-album text-[22px] leading-[1.3] text-[#ECE6D8]">
              Fifty printed pages{' '}
              <span data-m-ink-reveal>
                holding weekend schools, lobby stalls, street plays, and portraits
              </span>{' '}
              <span className="text-[#8E887C]">
                from our odd semester at TCET.
              </span>
            </p>

            <div className="mt-8 overflow-visible">
              <div
                ref={mobileStripRef}
                className="flex w-max gap-5 pb-5 pt-3 pr-10 will-change-transform"
              >
                {[
                  { src: '/images/p35_x2858.webp', alt: 'Matrubhumi School students', label: 'Weekend schools', page: 35 },
                  { src: '/images/p37_x2873.webp', alt: 'Seva Vivek rakhi stall', label: 'Rakhi stall', page: 37 },
                  { src: '/images/p41_x2896.webp', alt: 'Bhajan Sandhya at Gateway of India', label: 'Gateway of India', page: 41 },
                  { src: '/images/drive/swachhata-group-wide.webp', alt: 'Swachhata Pakhwada cleanliness drive group', label: 'Swachhata drive', page: 38 },
                  { src: '/images/drive/diwali-group-wide.webp', alt: 'TCET-EWT festive celebration group', label: 'Campus drives', page: 31 },
                ].map((item) => (
                  <div key={item.src} data-m-print-slot className="w-[232px] shrink-0 will-change-transform">
                    <p className="mb-2 text-center font-hand text-[19px] text-[#ECE6D8]/85">{item.label}</p>
                    <div className={item.page === 41 || item.src.includes('/drive/') ? 'aspect-[3/2] w-full' : 'aspect-[4/5] w-full'}>
                      <PrintCard
                        src={item.src}
                        alt={item.alt}
                        caption={item.label}
                        pageNum={item.page}
                        onJumpToPage={onJumpToPage}
                        className="h-full w-full"
                        imgClass={item.page === 41 || item.src.includes('/drive/') ? 'object-cover object-center' : 'object-cover object-[50%_18%]'}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Hairline scroll progress bar matching Even Sem Storyline */}
            <div className="mt-4 flex items-center gap-3">
              <span className="shrink-0 font-mono-label text-[11px] uppercase tracking-[0.08em] text-[#A7A194]">
                Field prints
              </span>
              <div className="relative h-[2px] flex-1 overflow-hidden rounded-full bg-[#ECE6D8]/16">
                <span
                  ref={mobilePrintsBarRef}
                  className="block h-full w-full origin-left bg-[#FF4D1F]"
                  style={{ transform: 'scaleX(0.08)' }}
                />
              </div>
              <span className="shrink-0 font-mono-label text-[11px] uppercase tracking-[0.08em] text-[#FF4D1F]">
                Scroll →
              </span>
            </div>
          </div>
        </div>
      </div>
      )}
    </section>
  );
}
