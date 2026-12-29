'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { cn } from '@/lib/utils';

export interface ScrollMorphItem {
  src: string;
  alt: string;
  title: string;
  meta?: string;
  to?: string;
}

export interface ScrollMorphHeroProps {
  items: ScrollMorphItem[];
  introTitle?: string;
  introSubtitle?: string;
  arcTitle?: string;
  arcDescription?: string;
  className?: string;
  id?: string;
  headingId?: string;
}

const DEFAULT_FALLBACK_WIDTH = 72;
const DEFAULT_FALLBACK_HEIGHT = 100;
const MOBILE_CARD_WIDTH = 44;
const MOBILE_CARD_HEIGHT = 62;

const lerp = (start: number, end: number, t: number) => start * (1 - t) + end * t;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};

/** Deterministic seeded pseudo-random so SSR/renders stay stable and jitter-free. */
function seededRandom(seed: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

interface MorphCardProps {
  item: ScrollMorphItem;
  width: number;
  height: number;
  reduced: boolean;
  shouldPreload: boolean;
  registerRef: (el: HTMLDivElement | null) => void;
}

function MorphCard({
  item,
  width,
  height,
  reduced,
  shouldPreload,
  registerRef,
}: MorphCardProps) {
  const cardBody = (
    <div
      className={cn(
        'relative h-full w-full [transform-style:preserve-3d]',
        !reduced &&
          'transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:[transform:rotateY(180deg)]',
      )}
    >
      {/* Front Face */}
        <div
          className="absolute inset-0 h-full w-full overflow-hidden rounded-[12px] border border-espresso/10 bg-oat shadow-[0_4px_12px_rgba(31,11,8,0.10)]"
          style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden', contain: 'layout style paint' }}
        >
        <img
          src={item.src}
          alt={item.alt}
          loading={shouldPreload ? 'eager' : 'lazy'}
          decoding="async"
          draggable={false}
          className="h-full w-full object-cover object-[50%_20%]"
        />
        <div className="absolute inset-0 bg-espresso/8 transition-colors duration-200 group-hover:bg-transparent" />
      </div>

      {/* Back Face (editorial EWT flip) */}
      <div
        className="absolute inset-0 flex h-full w-full flex-col items-center justify-center overflow-hidden rounded-[12px] border border-coral/40 bg-espresso p-2 text-center text-cream shadow-[0_8px_22px_rgba(31,11,8,0.22)]"
        style={{
          backfaceVisibility: 'hidden',
          WebkitBackfaceVisibility: 'hidden',
          transform: 'rotateY(180deg)',
        }}
      >
        {item.meta && (
          <p className="font-mono-label text-[9px] uppercase tracking-[0.12em] text-coral">
            {item.meta}
          </p>
        )}
        <p className="mt-1 line-clamp-3 text-[10px] font-semibold leading-tight text-cream sm:text-[11px]">
          {item.title}
        </p>
        <span className="mt-1.5 font-mono-label text-[8px] uppercase tracking-[0.1em] text-cream/70">
          Open →
        </span>
      </div>
    </div>
  );

  return (
    <div
      ref={registerRef}
      style={{
        position: 'absolute',
        width,
        height,
        left: '50%',
        top: '50%',
        marginLeft: -width / 2,
        marginTop: -height / 2,
        contain: 'layout style',
        transformStyle: 'preserve-3d',
        backfaceVisibility: 'hidden',
        WebkitBackfaceVisibility: 'hidden',
        willChange: 'transform',
      }}
      className="group cursor-pointer"
    >
      {item.to ? (
        <Link
          to={item.to}
          aria-label={`${item.title}${item.meta ? ` (${item.meta})` : ''}`}
          className="block h-full w-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coral"
        >
          {cardBody}
        </Link>
      ) : (
        cardBody
      )}
    </div>
  );
}

/**
 * Scroll Morph Hero (adapted from @prashantsom75 on 21st.dev for TCET-EWT):
 * High-performance imperative DOM transform engine: zero React re-renders and
 * zero Framer Motion spring restarts during scroll or pointer parallax.
 * Stages: scattered collage -> aligned strip -> circular wheel -> bottom arc gallery.
 */
export function ScrollMorphHero({
  items,
  introTitle = 'This semester at EWT.',
  introSubtitle = 'Scroll to unfold the archive',
  arcTitle = 'Every Saturday, in print.',
  arcDescription = 'Real photographs pulled straight from Epiphany Vol. 8.1. Hover any frame to flip for its citation, or tap to open the chapter.',
  className,
  id,
  headingId,
}: ScrollMorphHeroProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Array<HTMLDivElement | null>>([]);
  const boxRef = useRef({ width: 0, height: 0 });
  const rafRef = useRef(0);
  const isNearRef = useRef(false);
  const lastTransformRef = useRef<string[]>([]);
  const lastOpacityRef = useRef<string[]>([]);
  const lastZRef = useRef<string[]>([]);
  const targetProgressRef = useRef(0);
  const currProgressRef = useRef(0);
  const targetMouseRef = useRef(0);
  const currMouseRef = useRef(0);
  const reduced = Boolean(useReducedMotion());
  const [isMobileLayout, setIsMobileLayout] = useState(false);
  const [shouldPreload, setShouldPreload] = useState(false);

  const visibleItems = useMemo(() => items.slice(0, 20), [items]);
  const total = visibleItems.length;

  // Deterministic scatter positions
  const scatterPositions = useMemo(
    () =>
      visibleItems.map((_, i) => ({
        x: (seededRandom(i * 3 + 1) - 0.5) * 980,
        y: (seededRandom(i * 3 + 2) - 0.5) * 620,
        rotation: (seededRandom(i * 3 + 3) - 0.5) * 110,
        scale: 0.72,
        opacity: 0.85,
      })),
    [visibleItems],
  );

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end end'],
  });
  // Tighter spring for headlines only — cards run on a single zero-lag rAF lerp loop below!
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 210,
    damping: 32,
    mass: 0.45,
    restDelta: 0.0005,
  });

  // Subtle horizontal pointer parallax on desktop (compositor-only, zero React renders)
  const mouseX = useMotionValue(0);

  // Precomputed circle trig values (zero Math.cos/Math.sin inside the scroll hot loop!)
  const circleTrig = useMemo(
    () =>
      visibleItems.map((_, i) => {
        const angle = (i / Math.max(1, total)) * 360 - 90;
        const rad = (angle * Math.PI) / 180;
        return { cos: Math.cos(rad), sin: Math.sin(rad), rot: angle + 90 };
      }),
    [visibleItems, total],
  );

  const applyTransforms = useCallback(
    (progress: number, parallaxX: number) => {
      const stageW = boxRef.current.width || 1200;
      const stageH = boxRef.current.height || 760;
      const isMobile = stageW < 768;
      const cardW = isMobile ? MOBILE_CARD_WIDTH : DEFAULT_FALLBACK_WIDTH;

      const tLine = smoothstep(0.0, 0.10, progress);
      const tCircle = smoothstep(0.10, 0.24, progress);
      const tArc = smoothstep(0.36, 0.58, progress);
      const arcSweep = clamp01((progress - 0.58) / 0.42);

      const lineStep = isMobile ? cardW * 0.56 : cardW * 0.76;
      const circleRadius = isMobile
        ? Math.min(stageW * 0.4, stageH * 0.28, 160)
        : Math.min(stageW * 0.34, stageH * 0.35, 308);
      const baseRadius = Math.min(stageW, stageH * 1.45);
      const arcRadius = baseRadius * (isMobile ? 1.56 : 1.08);
      const arcApexY = stageH * (isMobile ? 0.08 : 0.14);
      const arcCenterY = arcApexY + arcRadius;
      const spreadAngle = isMobile ? 128 : 138;
      const startAngle = -90 - spreadAngle / 2;
      const stepAngle = total > 1 ? spreadAngle / (total - 1) : 0;
      const boundedSweep =
        -arcSweep * spreadAngle * (isMobile ? 0.56 : 0.36) + spreadAngle * 0.14;
      const arcScale = isMobile ? 1.42 : 2.05;
      const circleScale = isMobile ? 0.92 : 1;
      const DEG2RAD = Math.PI / 180;
      const halfTotal = (total - 1) / 2;

      for (let i = 0; i < total; i += 1) {
        const el = cardRefs.current[i];
        if (!el) continue;

        const scatter = scatterPositions[i] ?? {
          x: 0,
          y: 0,
          rotation: 0,
          scale: 0.7,
          opacity: 0.85,
        };
        const trig = circleTrig[i];

        const lineX = (i - halfTotal) * lineStep;
        const circleX = trig.cos * circleRadius;
        const circleY = trig.sin * circleRadius;
        const circleRot = trig.rot;

        const currentArcAngle = startAngle + i * stepAngle + boundedSweep;
        const arcRad = currentArcAngle * DEG2RAD;
        const arcX = Math.cos(arcRad) * arcRadius + parallaxX;
        const arcY = Math.sin(arcRad) * arcRadius + arcCenterY;
        const arcRot = currentArcAngle + 90;

        const p1x = lerp(scatter.x, lineX, tLine);
        const p1y = lerp(scatter.y, 0, tLine);
        const p1r = lerp(scatter.rotation, 0, tLine);
        const p1s = lerp(scatter.scale, 0.92, tLine);
        const p1o = lerp(scatter.opacity, 1, tLine);

        const p2x = lerp(p1x, circleX, tCircle);
        const p2y = lerp(p1y, circleY, tCircle);
        const p2r = lerp(p1r, circleRot, tCircle);
        const p2s = lerp(p1s, circleScale, tCircle);
        const p2o = lerp(p1o, 1, tCircle);

        const x = lerp(p2x, arcX, tArc);
        const y = lerp(p2y, arcY, tArc);
        const rot = lerp(p2r, arcRot, tArc);
        const scale = lerp(p2s, arcScale, tArc);
        const opacity = lerp(p2o, 1, tArc);

        const tf = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) rotate(${rot.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
        if (lastTransformRef.current[i] !== tf) {
          lastTransformRef.current[i] = tf;
          el.style.transform = tf;
        }
        const opStr = opacity < 0.995 ? opacity.toFixed(2) : '1';
        if (lastOpacityRef.current[i] !== opStr) {
          lastOpacityRef.current[i] = opStr;
          el.style.opacity = opStr;
        }
        const nextZ = String(Math.round(10 + (1 - Math.abs(x) / 900) * 10) + (i % 2));
        if (lastZRef.current[i] !== nextZ) {
          lastZRef.current[i] = nextZ;
          el.style.zIndex = nextZ;
        }
      }
    },
    [circleTrig, scatterPositions, total],
  );

  const tick = useCallback(() => {
    rafRef.current = 0;
    if (reduced) {
      applyTransforms(0.62, 0);
      return;
    }
    const dp = targetProgressRef.current - currProgressRef.current;
    const dm = targetMouseRef.current - currMouseRef.current;
    currProgressRef.current += dp * 0.2;
    currMouseRef.current += dm * 0.14;
    if (Math.abs(dp) < 0.0004) currProgressRef.current = targetProgressRef.current;
    if (Math.abs(dm) < 0.08) currMouseRef.current = targetMouseRef.current;

    applyTransforms(currProgressRef.current, currMouseRef.current);

    if (
      Math.abs(targetProgressRef.current - currProgressRef.current) >= 0.0004 ||
      Math.abs(targetMouseRef.current - currMouseRef.current) >= 0.08
    ) {
      rafRef.current = requestAnimationFrame(tick);
    }
  }, [applyTransforms, reduced]);

  const scheduleApply = useCallback(() => {
    if (!rafRef.current) {
      rafRef.current = requestAnimationFrame(tick);
    }
  }, [tick]);

  // Measure stage dimensions without triggering React re-renders on every resize tick
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const read = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      boxRef.current = { width: w, height: h };
      const mobile = w > 0 && w < 768;
      setIsMobileLayout((prev) => (prev === mobile ? prev : mobile));
      scheduleApply();
    };
    read();
    const observer = new ResizeObserver(read);
    observer.observe(el);
    return () => observer.disconnect();
  }, [scheduleApply]);

  // Preload/decode the 20 frames just before entering the viewport so morphing never stutters
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      isNearRef.current = true;
      setShouldPreload(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        isNearRef.current = Boolean(entry?.isIntersecting);
        if (entry?.isIntersecting) {
          setShouldPreload(true);
          scheduleApply();
        }
      },
      { rootMargin: '700px 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [scheduleApply]);

  // Subscribe directly to raw scrollYProgress (single zero-lag rAF loop, zero double-spring stutter!)
  useEffect(() => {
    currProgressRef.current = reduced ? 0.62 : scrollYProgress.get();
    targetProgressRef.current = currProgressRef.current;
    applyTransforms(currProgressRef.current, 0);
    if (reduced) return;
    const unsubProgress = scrollYProgress.on('change', (v) => {
      targetProgressRef.current = v;
      if (isNearRef.current) scheduleApply();
    });
    const unsubMouse = mouseX.on('change', (v) => {
      targetMouseRef.current = v;
      if (isNearRef.current) scheduleApply();
    });
    return () => {
      unsubProgress();
      unsubMouse();
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
    };
  }, [applyTransforms, mouseX, reduced, scheduleApply, scrollYProgress]);

  // Pointer parallax listener (desktop mouse only)
  useEffect(() => {
    if (reduced) return;
    const el = stageRef.current;
    if (!el) return;
    const handleMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const w = Math.max(1, boxRef.current.width || el.clientWidth);
      const rect = el.getBoundingClientRect();
      const norm = ((e.clientX - rect.left) / w) * 2 - 1;
      mouseX.set(norm * 65);
    };
    const handleLeave = () => mouseX.set(0);
    el.addEventListener('pointermove', handleMove, { passive: true });
    el.addEventListener('pointerleave', handleLeave, { passive: true });
    return () => {
      el.removeEventListener('pointermove', handleMove);
      el.removeEventListener('pointerleave', handleLeave);
    };
  }, [mouseX, reduced]);

  const cardW = isMobileLayout ? MOBILE_CARD_WIDTH : DEFAULT_FALLBACK_WIDTH;
  const cardH = isMobileLayout ? MOBILE_CARD_HEIGHT : DEFAULT_FALLBACK_HEIGHT;

  // Headline opacities (pure Framer Motion GPU compositor transform/opacity)
  const introOpacity = useTransform(smoothProgress, [0.08, 0.2, 0.35, 0.45], [0, 1, 1, 0]);
  const arcOpacity = useTransform(smoothProgress, [0.46, 0.6], [0, 1]);
  const arcY = useTransform(smoothProgress, [0.46, 0.6], [20, 0]);

  return (
    <section
      id={id}
      ref={sectionRef}
      aria-labelledby={headingId}
      className={cn(
        'relative w-full bg-cream text-espresso',
        reduced ? 'h-[92svh] min-h-[600px]' : 'h-[260vh] lg:h-[300vh]',
        className,
      )}
    >
      <div
        ref={stageRef}
        style={{ contain: 'layout style' }}
        className={cn(
          'flex h-[100svh] w-full flex-col items-center justify-center overflow-hidden bg-cream',
          reduced ? 'relative' : 'sticky top-0',
        )}
      >
        {/* Phase A: Circle headline */}
        <motion.div
          style={reduced ? { opacity: 0 } : { opacity: introOpacity }}
          className="pointer-events-none absolute top-1/2 z-0 flex -translate-y-1/2 flex-col items-center px-5 text-center"
        >
          <p className="font-mono-label text-[11px] text-brass-ink sm:text-[13px]">
            Epiphany Vol. 8.1
          </p>
          <h2
            id={headingId}
            className="mt-1.5 max-w-[9.5ch] font-zine text-[clamp(1.25rem,3vw,2.45rem)] font-extrabold leading-[1.0] tracking-[-0.035em] text-espresso sm:mt-2 sm:max-w-[11ch]"
          >
            {introTitle}
          </h2>
          <p className="mt-2 max-w-[18ch] font-mono-label text-[11px] leading-snug text-ink-2 sm:mt-3 sm:max-w-none sm:text-[13px]">
            {introSubtitle} ↓
          </p>
        </motion.div>

        {/* Phase B: Sweeping Arc headline */}
        <motion.div
          style={reduced ? { opacity: 1, y: 0 } : { opacity: arcOpacity, y: arcY }}
          className="pointer-events-none absolute top-[10%] z-20 flex max-w-[680px] flex-col items-center px-5 text-center sm:top-[12%]"
        >
          <span className="inline-flex items-center rounded-full bg-oat px-3.5 py-1 font-mono-label text-[13px] text-espresso">
            {total} verified frames
          </span>
          <h2 className="mt-4 font-zine text-[clamp(1.9rem,4vw,3.2rem)] font-extrabold leading-[1.0] tracking-[-0.035em] text-espresso">
            {arcTitle}
          </h2>
          <p className="mt-3 max-w-[52ch] text-[15px] leading-relaxed text-ink-2 sm:text-[16px]">
            {arcDescription}
          </p>
        </motion.div>

        {/* Morphed 20-card stage */}
        <div
          className="relative h-full w-full"
          style={{ perspective: '1000px' }}
        >
          {visibleItems.map((item, i) => (
            <MorphCard
              key={`${item.src}-${i}`}
              item={item}
              width={cardW}
              height={cardH}
              reduced={reduced}
              shouldPreload={shouldPreload}
              registerRef={(el) => {
                cardRefs.current[i] = el;
              }}
            />
          ))}
        </div>

        {/* Quiet bottom hint + jump link */}
        <div className="pointer-events-auto absolute inset-x-0 bottom-6 z-20 flex items-center justify-center gap-4 px-5">
          <Link
            to="/epiphany"
            className="inline-flex min-h-[40px] items-center rounded-full border border-espresso/15 bg-cream/95 px-5 font-mono-label text-[13px] font-medium text-espresso shadow-[0_4px_14px_rgba(31,11,8,0.08)] transition-colors hover:border-coral hover:bg-coral hover:text-espresso"
          >
            Open all 50 pages →
          </Link>
        </div>
      </div>
    </section>
  );
}

export default ScrollMorphHero;
