// Adapted from Hyperiux Vault (https://21st.dev/@hyperiux/components/timeline) for TCET-EWT
import {
  type CSSProperties,
  type ReactNode,
  useLayoutEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
} from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger, SplitText);
}

function useGSAP(
  callback: () => void | (() => void),
  options?: {
    dependencies?: unknown[];
    scope?: { current: Element | null } | Element | null;
  },
) {
  const deps = options?.dependencies ?? [];
  const scope = options?.scope;
  const ctxRef = useRef<gsap.Context | null>(null);
  const cleanupRef = useRef<(() => void) | undefined>(undefined);

  useLayoutEffect(() => {
    const el =
      scope && typeof scope === 'object' && 'current' in scope
        ? scope.current
        : (scope as Element | null);
    ctxRef.current = gsap.context(() => {}, el ?? undefined);
    return () => {
      cleanupRef.current?.();
      cleanupRef.current = undefined;
      ctxRef.current?.revert();
      ctxRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useLayoutEffect(() => {
    if (!ctxRef.current) return;
    cleanupRef.current?.();
    const ret = ctxRef.current.add(callback);
    cleanupRef.current = typeof ret === 'function' ? ret : undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

export interface TimelineMilestone {
  id: string;
  dateLabel: string;
  meta?: string;
  title: string;
  content: string;
  hours?: number;
  category?: string;
}

type SplitTextInstance = InstanceType<typeof SplitText>;

export interface TimelineProps {
  items: TimelineMilestone[];
  title?: string;
  periodLabel?: string;
  textColor?: string;
  mutedTextColor?: string;
  activeColor?: string;
  backgroundColor?: string;
  leadSlot?: ReactNode;
  imageUrl?: string;
  imageAlt?: string;
  duration?: number;
  scrollDuration?: number;
  onSelectItem?: (item: TimelineMilestone) => void;
}

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

function subscribeToReducedMotion(callback: () => void) {
  if (typeof window === 'undefined') return () => {};
  const mediaQueryList = window.matchMedia(REDUCED_MOTION_QUERY);
  mediaQueryList.addEventListener('change', callback);
  return () => mediaQueryList.removeEventListener('change', callback);
}

function getReducedMotionSnapshot() {
  if (typeof window === 'undefined') return false;
  return window.matchMedia?.(REDUCED_MOTION_QUERY)?.matches ?? false;
}

function getServerReducedMotionSnapshot() {
  return false;
}

function usePrefersReducedMotion() {
  return useSyncExternalStore(
    subscribeToReducedMotion,
    getReducedMotionSnapshot,
    getServerReducedMotionSnapshot,
  );
}

export default function Timeline({
  items,
  title = 'Even Semester Storyline',
  periodLabel = 'Jan - Apr 2027',
  textColor = '#ECE6D8',
  mutedTextColor = '#A7A194',
  activeColor = '#FF4D1F',
  backgroundColor = '#141414',
  leadSlot,
  imageUrl,
  imageAlt = 'TCET-EWT event timeline',
  duration,
  scrollDuration = 1.25,
  onSelectItem,
}: TimelineProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const wholeSliderRef = useRef<HTMLDivElement>(null);
  const mobileBarRef = useRef<HTMLSpanElement>(null);
  const reducedMotion = usePrefersReducedMotion();
  const normalizedDuration = Math.max(0.2, duration ?? scrollDuration);

  const topItems = useMemo(() => items.filter((_, i) => i % 2 === 0), [items]);
  const bottomItems = useMemo(() => items.filter((_, i) => i % 2 === 1), [items]);

  const sectionStyle: CSSProperties = { color: textColor, backgroundColor };
  const activeStyle: CSSProperties = { backgroundColor: activeColor };
  const mutedTextStyle: CSSProperties = { color: mutedTextColor };

  useGSAP(
    () => {
      const section = sectionRef.current;
      const slider = wholeSliderRef.current;
      if (!section || !slider || items.length === 0) return;

      const isMobile = window.innerWidth < 768;
      const getSlidePx = () => Math.max(0, slider.scrollWidth - window.innerWidth + (isMobile ? 28 : 80));
      const lineWidth = isMobile ? '92%' : '98%';
      const lineStart = isMobile ? 'top 15%' : 'top 12%';
      const slideEnd = isMobile ? '88% bottom' : '92% bottom';

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: slideEnd,
          scrub: isMobile ? 0.85 : 0.5,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            if (mobileBarRef.current) {
              mobileBarRef.current.style.transform = `scaleX(${Math.max(0.06, self.progress).toFixed(3)})`;
            }
          },
        },
        defaults: { ease: 'none' },
      });

      tl.fromTo(slider, { x: 0 }, { x: () => -getSlidePx() });

      if (reducedMotion) {
        gsap.set('.ewt-journey-line', { width: lineWidth });
        return;
      }

      gsap.fromTo(
        '.ewt-journey-line',
        { width: '0%' },
        {
          width: lineWidth,
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: lineStart,
            end: slideEnd,
            scrub: isMobile ? 0.85 : 0.5,
          },
        },
      );
    },
    { dependencies: [reducedMotion, items.length], scope: sectionRef },
  );

  useGSAP(
    () => {
      const section = sectionRef.current;
      if (!section || items.length === 0) return;

      if (reducedMotion) {
        items.forEach((item) => {
          gsap.set(`.ewt-jl-${item.id}`, { scaleY: 1 });
          gsap.set(`.ewt-jd-${item.id}`, { scale: 1 });
          gsap.set(`.ewt-title-${item.id}`, { opacity: 1, clearProps: 'transform' });
          gsap.set(`.ewt-desc-${item.id}`, { opacity: 1, clearProps: 'transform' });
        });
        return;
      }

      items.forEach((item, idx) => {
        const isTop = idx % 2 === 0;
        gsap.set(`.ewt-jl-${item.id}`, {
          scaleY: 0,
          transformOrigin: isTop ? 'bottom bottom' : 'top top',
        });
        gsap.set(`.ewt-jd-${item.id}`, { scale: 0 });
        gsap.set(`.ewt-title-${item.id}`, { opacity: 1 });
        gsap.set(`.ewt-desc-${item.id}`, { opacity: 1 });
      });

      const isMobile = window.innerWidth < 768;
      const titleSplits: Partial<Record<string, SplitTextInstance[]>> = {};
      const descSplits: Partial<Record<string, SplitTextInstance>> = {};

      if (!isMobile) {
        items.forEach((item) => {
          const titleEls = Array.from(section.querySelectorAll(`.ewt-title-${item.id}`));
          const descEl = section.querySelector(`.ewt-desc-${item.id}`);
          if (titleEls.length > 0) {
            titleSplits[item.id] = titleEls.map(
              (el) =>
                new SplitText(el, {
                  type: 'words, lines',
                  mask: 'lines',
                }),
            );
          }
          if (descEl) {
            descSplits[item.id] = new SplitText(descEl, {
              type: 'words, lines',
              mask: 'lines',
            });
          }
        });
      }

      const span = 76;
      const step = items.length > 1 ? span / items.length : 18;
      const win = Math.max(14, step * 1.9);

      items.forEach((item, index) => {
        const startPos = Math.round(4 + index * step);
        const endPos = Math.min(92, Math.round(startPos + win));
        const titleLines = (titleSplits[item.id] || []).flatMap((s) => s.lines || []);
        const descLines = descSplits[item.id]?.lines || [];

        const itemTl = gsap.timeline({
          scrollTrigger: {
            trigger: section,
            start: `${startPos}% 35%`,
            end: `${endPos}% 55%`,
            scrub: isMobile ? 0.75 : 0.35,
          },
        });

        itemTl
          .to(`.ewt-jl-${item.id}`, {
            scaleY: 1,
            duration: normalizedDuration * 0.4,
          })
          .to(
            `.ewt-jd-${item.id}`,
            {
              scale: 1,
              duration: normalizedDuration * 0.35,
            },
            '<',
          );

        if (isMobile) {
          itemTl.fromTo(
            [`.ewt-title-${item.id}`, `.ewt-desc-${item.id}`],
            { y: 18, opacity: 0.25 },
            {
              y: 0,
              opacity: 1,
              duration: normalizedDuration * 0.75,
              stagger: 0.04,
              ease: 'power2.out',
            },
            '<0.06',
          );
        } else {
          if (titleLines.length > 0) {
            itemTl.fromTo(
              titleLines,
              { yPercent: 110 },
              {
                yPercent: 0,
                duration: normalizedDuration * 0.85,
                stagger: 0.04,
                ease: 'power2.out',
              },
              '<0.08',
            );
          }
          if (descLines.length > 0) {
            itemTl.fromTo(
              descLines,
              { yPercent: 110 },
              {
                yPercent: 0,
                duration: normalizedDuration * 0.85,
                stagger: 0.03,
                ease: 'power2.out',
              },
              '<0.06',
            );
          }
        }
      });

      let resizeRaf = 0;
      const handleResize = () => {
        if (resizeRaf) return;
        resizeRaf = requestAnimationFrame(() => {
          resizeRaf = 0;
          ScrollTrigger.refresh();
        });
      };

      window.addEventListener('resize', handleResize, { passive: true });
      return () => {
        if (resizeRaf) cancelAnimationFrame(resizeRaf);
        Object.values(titleSplits).forEach((arr) => arr?.forEach((s) => s?.revert?.()));
        Object.values(descSplits).forEach((s) => s?.revert?.());
        window.removeEventListener('resize', handleResize);
      };
    },
    { dependencies: [normalizedDuration, reducedMotion, items], scope: sectionRef },
  );

  // Dynamic scroll height proportional to milestone count so pacing stays crisp
  const desktopScrollHeight = Math.max(220, items.length * 36);
  const mobileScrollHeight = Math.max(260, items.length * 44);

  return (
    <section
      ref={sectionRef}
      id="season-timeline"
      className="relative w-full"
      style={{
        ...sectionStyle,
        height: `clamp(${mobileScrollHeight}vh, ${desktopScrollHeight}vw, 520vh)`,
      }}
    >
      <div className="sticky top-0 flex h-[100svh] w-full items-center overflow-hidden pt-16 sm:pt-20">
        <div
          ref={wholeSliderRef}
          className="flex h-[74svh] max-h-[540px] w-max items-center gap-10 pl-5 pr-20 will-change-transform sm:h-[440px] sm:gap-14 sm:pl-10 sm:pr-28 lg:h-[470px] lg:gap-16 lg:pl-14 lg:pr-32"
        >
          {/* Lead Poster / Media Card */}
          <div className="h-[340px] w-[min(82vw,340px)] shrink-0 sm:h-full sm:w-[360px] lg:w-[400px]">
            {leadSlot ? (
              leadSlot
            ) : imageUrl ? (
              <div className="h-full w-full overflow-hidden rounded-[22px]">
                <img
                  src={imageUrl}
                  alt={imageAlt}
                  draggable={false}
                  decoding="async"
                  className="h-full w-full object-cover"
                />
              </div>
            ) : null}
          </div>

          {/* Horizontal Alternating Timeline Track */}
          <div className="relative flex h-full flex-col justify-between">
            {/* Center orange spine running the full track width */}
            <div className="pointer-events-none absolute inset-x-0 top-1/2 flex -translate-y-1/2 items-center">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full sm:h-3 sm:w-3"
                style={activeStyle}
                aria-hidden="true"
              />
              <span
                className="ewt-journey-line h-[2px] w-0 rounded-full"
                style={activeStyle}
                aria-hidden="true"
              />
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full sm:h-3 sm:w-3"
                style={activeStyle}
                aria-hidden="true"
              />
            </div>

            {/* TOP ROW */}
            <div className="flex h-1/2 items-start">
              <div className="flex h-full w-[190px] shrink-0 items-end pb-6 pr-6 sm:w-[240px] lg:w-[280px]">
                <h2 className="font-kf-sentence text-[24px] leading-[0.98] tracking-[-0.038em] sm:text-[32px] lg:text-[38px]">
                  {title}
                </h2>
              </div>

              <div className="flex h-full gap-x-[150px] sm:gap-x-[200px] lg:gap-x-[240px]">
                {topItems.map((item) => (
                  <div
                    key={`top-${item.id}`}
                    className="relative flex h-full w-[250px] shrink-0 flex-col justify-start pl-6 pr-4 sm:w-[300px] sm:pl-8 lg:w-[340px]"
                  >
                    {/* Vertical stem rising up from the center spine */}
                    <div className="pointer-events-none absolute bottom-0 left-0 top-2 flex flex-col items-center">
                      <span
                        className={`ewt-jd-${item.id} h-3 w-3 shrink-0 -translate-x-1/2 rounded-full sm:h-3.5 sm:w-3.5`}
                        style={{ ...activeStyle, transformOrigin: 'center' }}
                        aria-hidden="true"
                      />
                      <span
                        className={`ewt-jl-${item.id} w-[1.5px] flex-1 -translate-x-1/2 origin-bottom`}
                        style={activeStyle}
                        aria-hidden="true"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectItem?.(item)}
                      className="group space-y-2 text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF4D1F]"
                    >
                      <p
                        className={`ewt-title-${item.id} font-mono-label text-[12px] font-semibold uppercase tracking-[0.08em] sm:text-[13px]`}
                        style={{ color: activeColor }}
                      >
                        {item.dateLabel}
                        {item.meta ? ` · ${item.meta}` : ''}
                      </p>
                      <h3 className={`ewt-title-${item.id} font-kf-sentence text-[20px] leading-[1.03] tracking-[-0.032em] transition-colors group-hover:text-[#FF4D1F] sm:text-[24px] lg:text-[27px]`}>
                        {item.title}
                      </h3>
                      <p
                        className={`ewt-desc-${item.id} text-[13.5px] leading-[1.35] sm:text-[15px]`}
                        style={mutedTextStyle}
                      >
                        {item.content}
                      </p>
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* BOTTOM ROW */}
            <div className="flex h-1/2 items-end">
              <div className="flex h-full w-[315px] shrink-0 items-start pr-6 pt-6 sm:w-[390px] lg:w-[450px]">
                <p
                  className="font-mono-label text-[13px] uppercase tracking-[0.12em] sm:text-[15px]"
                  style={mutedTextStyle}
                >
                  {periodLabel}
                </p>
              </div>

              <div className="flex h-full gap-x-[150px] sm:gap-x-[200px] lg:gap-x-[240px]">
                {bottomItems.map((item) => (
                  <div
                    key={`bot-${item.id}`}
                    className="relative flex h-full w-[250px] shrink-0 flex-col justify-end pb-1 pl-6 pr-4 sm:w-[300px] sm:pl-8 lg:w-[340px]"
                  >
                    {/* Vertical stem dropping down from the center spine */}
                    <div className="pointer-events-none absolute bottom-2 left-0 top-0 flex flex-col items-center">
                      <span
                        className={`ewt-jl-${item.id} w-[1.5px] flex-1 -translate-x-1/2 origin-top`}
                        style={activeStyle}
                        aria-hidden="true"
                      />
                      <span
                        className={`ewt-jd-${item.id} h-3 w-3 shrink-0 -translate-x-1/2 rounded-full sm:h-3.5 sm:w-3.5`}
                        style={{ ...activeStyle, transformOrigin: 'center' }}
                        aria-hidden="true"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectItem?.(item)}
                      className="group space-y-2 text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF4D1F]"
                    >
                      <p
                        className={`ewt-title-${item.id} font-mono-label text-[12px] font-semibold uppercase tracking-[0.08em] sm:text-[13px]`}
                        style={{ color: activeColor }}
                      >
                        {item.dateLabel}
                        {item.meta ? ` · ${item.meta}` : ''}
                      </p>
                      <h3 className={`ewt-title-${item.id} font-kf-sentence text-[20px] leading-[1.03] tracking-[-0.032em] transition-colors group-hover:text-[#FF4D1F] sm:text-[24px] lg:text-[27px]`}>
                        {item.title}
                      </h3>
                      <p
                        className={`ewt-desc-${item.id} text-[13.5px] leading-[1.35] sm:text-[15px]`}
                        style={mutedTextStyle}
                      >
                        {item.content}
                      </p>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Fluid mobile progress hairline anchored inside sticky viewport */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-5 bottom-6 flex items-center gap-3 md:hidden"
        >
          <span className="font-mono-label text-[10.5px] uppercase tracking-[0.1em]" style={mutedTextStyle}>
            {periodLabel}
          </span>
          <div className="h-[2px] flex-1 overflow-hidden rounded-full bg-[#ECE6D8]/16">
            <span
              ref={mobileBarRef}
              className="block h-full w-full origin-left rounded-full will-change-transform"
              style={{ ...activeStyle, transform: 'scaleX(0.06)' }}
            />
          </div>
          <span className="font-mono-label text-[10.5px] uppercase tracking-[0.08em]" style={{ color: activeColor }}>
            Scroll →
          </span>
        </div>
      </div>
    </section>
  );
}
