import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight, Film } from 'lucide-react';
import { cn } from '@/lib/utils';

gsap.registerPlugin(ScrollTrigger);

export type MergeCategoryFilter = 'all' | 'campus' | 'schools' | 'cultural' | 'reel';
export type MergePosterTone =
  | 'red'
  | 'amber'
  | 'sky'
  | 'emerald'
  | 'coral'
  | 'orchid'
  | 'espresso';

export interface MergeDriveItem {
  id: string;
  pdfPages: string;
  title: string;
  shortTitle: string;
  date: string;
  note: string;
  route: string;
  category: 'campus' | 'schools' | 'cultural';
  categoryLabel: string;
  tone: MergePosterTone;
  nestedTone: MergePosterTone;
  image: string;
  focusY?: string;
  videoSrc?: string;
  poster?: string;
}

interface MergeDriveStackProps {
  items: MergeDriveItem[];
  allCount: number;
  counts: {
    all: number;
    campus: number;
    schools: number;
    cultural: number;
    reel: number;
  };
  filter: MergeCategoryFilter;
  activeIndex: number;
  onFilterChange: (next: MergeCategoryFilter) => void;
  onActiveChange: (index: number) => void;
  onOpenInBook: (pdfPages: string) => void;
}

interface TonePalette {
  bg: string;
  ink: string;
  muted: string;
  chipBg: string;
  chipInk: string;
  btnBg: string;
  btnInk: string;
  outline: string;
}

const POSTER_PALETTES: Record<MergePosterTone, TonePalette> = {
  red: {
    bg: '#F13F4C',
    ink: '#110C0B',
    muted: 'rgba(17, 12, 11, 0.82)',
    chipBg: '#110C0B',
    chipInk: '#F7EFE2',
    btnBg: '#110C0B',
    btnInk: '#F7EFE2',
    outline: 'rgba(17, 12, 11, 0.34)',
  },
  amber: {
    bg: '#FFBD00',
    ink: '#110C0B',
    muted: 'rgba(17, 12, 11, 0.82)',
    chipBg: '#110C0B',
    chipInk: '#FFBD00',
    btnBg: '#110C0B',
    btnInk: '#F7EFE2',
    outline: 'rgba(17, 12, 11, 0.34)',
  },
  sky: {
    bg: '#3B8CFF',
    ink: '#0F1116',
    muted: 'rgba(15, 17, 22, 0.82)',
    chipBg: '#0F1116',
    chipInk: '#F7EFE2',
    btnBg: '#0F1116',
    btnInk: '#F7EFE2',
    outline: 'rgba(15, 17, 22, 0.34)',
  },
  emerald: {
    bg: '#1FCA6B',
    ink: '#0C1410',
    muted: 'rgba(12, 20, 16, 0.82)',
    chipBg: '#0C1410',
    chipInk: '#F7EFE2',
    btnBg: '#0C1410',
    btnInk: '#F7EFE2',
    outline: 'rgba(12, 20, 16, 0.34)',
  },
  coral: {
    bg: '#FF5A36',
    ink: '#110C0B',
    muted: 'rgba(17, 12, 11, 0.82)',
    chipBg: '#110C0B',
    chipInk: '#F7EFE2',
    btnBg: '#110C0B',
    btnInk: '#F7EFE2',
    outline: 'rgba(17, 12, 11, 0.34)',
  },
  orchid: {
    bg: '#E8A5D4',
    ink: '#160B13',
    muted: 'rgba(22, 11, 19, 0.80)',
    chipBg: '#160B13',
    chipInk: '#F7EFE2',
    btnBg: '#160B13',
    btnInk: '#F7EFE2',
    outline: 'rgba(22, 11, 19, 0.32)',
  },
  espresso: {
    bg: '#1F0B08',
    ink: '#F7EFE2',
    muted: 'rgba(247, 239, 226, 0.80)',
    chipBg: '#FF5A36',
    chipInk: '#110C0B',
    btnBg: '#FF5A36',
    btnInk: '#110C0B',
    outline: 'rgba(247, 239, 226, 0.30)',
  },
};

function CardMedia({
  item,
  isActive,
}: {
  item: MergeDriveItem;
  isActive: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    if (isActive) {
      el.play().catch(() => {});
    } else {
      el.pause();
    }
  }, [isActive]);

  if (item.videoSrc) {
    return (
      <video
        ref={videoRef}
        src={item.videoSrc}
        poster={item.poster}
        muted
        loop
        playsInline
        preload={isActive ? 'metadata' : 'none'}
        aria-label={`${item.title} live reel`}
        className="h-full w-full object-cover"
        style={{ objectPosition: `50% ${item.focusY ?? '35%'}` }}
      />
    );
  }

  return (
    <img
      src={item.image}
      alt={item.title}
      loading="lazy"
      decoding="async"
      className="h-full w-full object-cover"
      style={{ objectPosition: `50% ${item.focusY ?? '38%'}` }}
    />
  );
}

export function MergeDriveStack({
  items,
  allCount,
  counts,
  filter,
  activeIndex,
  onFilterChange,
  onActiveChange,
  onOpenInBook,
}: MergeDriveStackProps) {
  const pinWrapperRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<ScrollTrigger | null>(null);
  const progressBarRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const lastIdxRef = useRef<number>(activeIndex);
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : true,
  );
  const onActiveChangeRef = useRef(onActiveChange);
  onActiveChangeRef.current = onActiveChange;

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    setIsDesktop(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Pinned viewport stage with bottom-right corner expansion and risograph overprint
  // bleed — runs identically on desktop AND phone/tablet!
  useEffect(() => {
    const wrapper = pinWrapperRef.current;
    const stage = stageRef.current;
    if (!wrapper || !stage) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cardEls = Array.from(stage.querySelectorAll<HTMLElement>('[data-corner-card]'));
    if (cardEls.length <= 1 || prefersReduced) {
      progressBarRefs.current.forEach((el) => {
        if (el) el.style.width = '100%';
      });
      return;
    }

    const transitions = cardEls.length - 1;
    const scrollPerCard = isDesktop ? 460 : 340;
    const totalScroll = Math.max(isDesktop ? 900 : 720, transitions * scrollPerCard);
    const radiusSettled = isDesktop ? '36px' : '26px';
    const radiusCorner = isDesktop ? '52px' : '38px';

    const ctx = gsap.context(() => {
      // Base card fills stage immediately at rest; all subsequent cards wait hidden
      // with bottom-right anchored flush so scaling up expands straight from the corner.
      cardEls.forEach((card, i) => {
        if (i === 0) {
          gsap.set(card, {
            xPercent: 0,
            yPercent: 0,
            scale: 1,
            autoAlpha: 1,
            borderRadius: radiusSettled,
            transformOrigin: '0% 0%',
          });
        } else {
          gsap.set(card, {
            xPercent: 0,
            yPercent: 0,
            scale: isDesktop ? 0.56 : 0.48,
            autoAlpha: 0,
            borderRadius: radiusCorner,
            transformOrigin: '100% 100%',
          });
        }
      });

      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: wrapper,
          start: 'top top',
          end: () => `+=${totalScroll}`,
          pin: true,
          scrub: isDesktop ? 0.55 : 0.72,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const pct = `${Math.max(8, self.progress * 100).toFixed(2)}%`;
            for (const el of progressBarRefs.current) {
              if (el) el.style.width = pct;
            }
            const idx = Math.max(0, Math.min(cardEls.length - 1, Math.round(self.progress * transitions)));
            if (idx !== lastIdxRef.current) {
              lastIdxRef.current = idx;
              onActiveChangeRef.current(idx);
            }
          },
        },
      });

      triggerRef.current = tl.scrollTrigger ?? null;

      for (let i = 1; i < cardEls.length; i += 1) {
        const prev = cardEls[i - 1];
        const curr = cardEls[i];
        const startAt = i - 1;

        tl.to(
          curr,
          {
            scale: 1,
            borderRadius: radiusSettled,
            duration: 1,
            ease: 'power2.inOut',
            immediateRender: false,
          },
          startAt,
        );

        tl.to(
          curr,
          {
            autoAlpha: 0.94,
            duration: 0.14,
            ease: 'power1.out',
            immediateRender: false,
          },
          startAt,
        );
        tl.to(
          curr,
          {
            opacity: 1,
            duration: 0.22,
            ease: 'power1.in',
            immediateRender: false,
          },
          startAt + 0.78,
        );

        tl.to(
          prev,
          {
            scale: 1,
            duration: 1,
            ease: 'none',
            immediateRender: false,
          },
          startAt,
        );
      }
    }, wrapper);

    return () => {
      triggerRef.current = null;
      ctx.revert();
    };
  }, [items, filter, isDesktop]);

  const jumpToCard = (idx: number) => {
    const safeIdx = Math.max(0, Math.min(items.length - 1, idx));
    onActiveChange(safeIdx);

    if (triggerRef.current && items.length > 1) {
      const st = triggerRef.current;
      const ratio = safeIdx / (items.length - 1);
      const targetY = st.start + (st.end - st.start) * ratio;
      window.scrollTo({ top: targetY, behavior: 'smooth' });
      return;
    }

    const el = document.getElementById(`merge-drive-card-${safeIdx}`);
    if (el) {
      const y = el.getBoundingClientRect().top + window.scrollY - 88;
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  };

  const handleFilterClick = (next: MergeCategoryFilter) => {
    const wrapper = pinWrapperRef.current;
    const isInsidePin =
      triggerRef.current &&
      window.scrollY > triggerRef.current.start &&
      window.scrollY <= triggerRef.current.end;

    onFilterChange(next);
    if (isInsidePin && wrapper) {
      window.scrollTo({ top: triggerRef.current?.start ?? 0, behavior: 'instant' });
    }
  };

  const navTiles: Array<{
    num: string;
    id: MergeCategoryFilter;
    label: string;
    count: number;
    bg: string;
    ink: string;
  }> = [
    { num: '01', id: 'campus', label: 'Campus', count: counts.campus, bg: '#3B8CFF', ink: '#0F1116' },
    { num: '02', id: 'schools', label: 'Schools', count: counts.schools, bg: '#FFBD00', ink: '#110C0B' },
    { num: '03', id: 'cultural', label: 'Cultural', count: counts.cultural, bg: '#FF5A36', ink: '#110C0B' },
    { num: '04', id: 'reel', label: 'Live reels', count: counts.reel, bg: '#1FCA6B', ink: '#0C1410' },
  ];

  const safeActiveIdx = Math.max(0, Math.min(items.length - 1, activeIndex));
  const activeItem = items[safeActiveIdx] ?? items[0];

  return (
    <section
      id="article-drive-index"
      aria-labelledby="index-heading"
      className="w-full bg-[#F7EFE2]"
    >
      {/* DESKTOP: Exact merge. full-bleed pinned viewport corner-expansion poster stage */}
      {isDesktop ? (
        <div
          ref={pinWrapperRef}
          className="relative flex h-[100svh] w-full flex-col overflow-hidden bg-[#F7EFE2] pb-2 pt-[74px] lg:pt-[76px]"
        >
          <div className="grid h-full w-full grid-cols-[152px_minmax(0,1fr)] items-stretch gap-2.5 px-2.5 lg:grid-cols-[164px_minmax(0,1fr)] lg:gap-3 lg:px-3">
            {/* Ultra-slim Merge-style numbered quick-jump rail spanning full height */}
            <aside className="flex h-full min-h-0 flex-col justify-between gap-1.5 py-0.5">
              <div className="px-0.5">
                <h2
                  id="index-heading"
                  style={{ fontFamily: 'var(--font-kf)', fontWeight: 800 }}
                  className="text-[32px] leading-[0.88] tracking-[-0.045em] text-espresso"
                >
                  index.
                </h2>
                <p className="mt-1 font-mono-label text-[11px] tabular-nums text-ink-2">
                  Vol. 8.1 · p.31–41
                </p>
              </div>

              <div
                role="tablist"
                aria-label="Filter drives by category"
                className="flex min-h-0 flex-1 flex-col gap-1.5"
              >
                {navTiles.map((tile) => {
                  const selected = filter === tile.id;
                  return (
                    <button
                      key={tile.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => handleFilterClick(filter === tile.id ? 'all' : tile.id)}
                      style={{ backgroundColor: tile.bg, color: tile.ink }}
                      className={cn(
                        'btn-press group flex min-h-0 flex-1 flex-col justify-between rounded-[14px] p-2.5 text-left transition-[transform,box-shadow] duration-150',
                        selected
                          ? 'ring-2 ring-espresso ring-offset-2 ring-offset-[#F7EFE2]'
                          : 'hover:-translate-y-0.5',
                      )}
                    >
                      <div className="flex w-full items-center justify-between">
                        <span className="font-mono-label text-[12px] font-semibold tabular-nums">
                          {tile.num}
                        </span>
                        <ArrowUpRight
                          className="h-4 w-4 transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                          strokeWidth={2}
                          aria-hidden="true"
                        />
                      </div>
                      <div className="flex w-full items-baseline justify-between gap-1.5">
                        <span
                          style={{ fontFamily: 'var(--font-kf)', fontWeight: 700 }}
                          className="text-[15px] leading-none tracking-[-0.02em]"
                        >
                          {tile.label}
                        </span>
                        <span className="font-mono-label text-[12px] font-medium tabular-nums opacity-75">
                          {tile.count}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Compact page jump grid tucked inside left rail so right poster stays massive */}
              <div className="flex flex-wrap gap-1 px-0.5 py-0.5" aria-label="Jump to spread page">
                {items.map((item, idx) => {
                  const isSelected = idx === safeActiveIdx;
                  return (
                    <button
                      key={`jump-${item.id}`}
                      type="button"
                      onClick={() => jumpToCard(idx)}
                      className={cn(
                        'btn-press inline-flex h-[24px] min-w-[34px] items-center justify-center rounded-full px-1.5 font-mono-label text-[10px] font-semibold tabular-nums transition-colors',
                        isSelected
                          ? 'bg-espresso text-cream'
                          : 'border border-espresso/15 bg-cream text-espresso hover:bg-oat',
                      )}
                    >
                      {item.pdfPages.replace('p.', '')}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-col gap-1.5">
                <button
                  type="button"
                  onClick={() => activeItem && onOpenInBook(activeItem.pdfPages)}
                  className="btn-press inline-flex min-h-[44px] w-full items-center justify-center rounded-[14px] bg-espresso px-3 font-display text-[13px] font-semibold text-cream hover:bg-[#321611]"
                >
                  Open 3D book
                </button>
                <button
                  type="button"
                  onClick={() => handleFilterClick('all')}
                  className={cn(
                    'btn-press inline-flex min-h-[38px] w-full items-center justify-center rounded-[14px] border-[1.5px] border-espresso px-3 font-mono-label text-[12px] font-medium tabular-nums transition-colors',
                    filter === 'all'
                      ? 'bg-cream text-espresso'
                      : 'bg-transparent text-espresso hover:bg-oat',
                  )}
                >
                  {filter === 'all' ? `All ${allCount}` : `Reset · ${allCount}`}
                </button>
              </div>
            </aside>

            {/* Massive full-bleed edge-to-edge poster stage matching merge. scale */}
            <div
              ref={stageRef}
              className="relative h-full min-w-0 overflow-hidden rounded-[36px] bg-[#F7EFE2]"
            >
              {items.map((item, idx) => {
                const pal = POSTER_PALETTES[item.tone];
                const nested = POSTER_PALETTES[item.nestedTone];
                const isLongTitle = item.title.length > 22;
                const isCurrentOrNeighbor = Math.abs(idx - safeActiveIdx) <= 1;
                return (
                  <article
                    key={item.id}
                    id={`merge-drive-card-${idx}`}
                    data-corner-card
                    style={{
                      backgroundColor: pal.bg,
                      color: pal.ink,
                      zIndex: idx + 1,
                      pointerEvents: idx === safeActiveIdx ? 'auto' : 'none',
                    }}
                    className="absolute inset-0 flex flex-col justify-between overflow-hidden rounded-[36px] p-7 will-change-transform lg:p-10"
                  >
                    {/* Top row: pills + giant full-scale Archivo 800 poster headline */}
                    <div className="relative z-10 flex items-start justify-between gap-6">
                      <div className="min-w-0 flex-1">
                        <div className="mb-3 flex flex-wrap items-center gap-2">
                          <span
                            style={{ backgroundColor: pal.chipBg, color: pal.chipInk }}
                            className="inline-flex min-h-[28px] items-center rounded-full px-3 font-mono-label text-[12px] font-semibold tabular-nums"
                          >
                            {item.pdfPages}
                          </span>
                          <span
                            style={{ borderColor: pal.outline, color: pal.ink }}
                            className="inline-flex min-h-[28px] items-center rounded-full border px-3 font-mono-label text-[12px] tabular-nums"
                          >
                            {item.date}
                          </span>
                          <span
                            style={{ borderColor: pal.outline, color: pal.ink }}
                            className="inline-flex min-h-[28px] items-center gap-1.5 rounded-full border px-3 font-mono-label text-[12px]"
                          >
                            {item.videoSrc && <Film className="h-3.5 w-3.5" aria-hidden="true" />}
                            {item.videoSrc ? 'Live reel' : item.categoryLabel}
                          </span>
                        </div>

                        <h3
                          style={{ fontFamily: 'var(--font-kf)', fontWeight: 800 }}
                          className={cn(
                            'leading-[0.86] tracking-[-0.045em]',
                            isLongTitle
                              ? 'text-[clamp(2.4rem,5.4vw,4.7rem)]'
                              : 'text-[clamp(3.8rem,9.4vw,8.4rem)]',
                          )}
                        >
                          {item.title}
                        </h3>
                      </div>

                      <div className="flex shrink-0 flex-col items-end gap-2 pt-1">
                        <span
                          aria-hidden="true"
                          style={{ color: pal.ink }}
                          className="font-mono-label text-[14px] font-semibold tabular-nums opacity-70"
                        >
                          {String(idx + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}
                        </span>
                        <div
                          aria-hidden="true"
                          className="h-1 w-20 overflow-hidden rounded-full"
                          style={{ backgroundColor: pal.outline }}
                        >
                          <span
                            ref={(el) => {
                              progressBarRefs.current[idx] = el;
                            }}
                            className="block h-full rounded-full"
                            style={{
                              backgroundColor: pal.ink,
                              width: items.length <= 1 ? '100%' : '8%',
                            }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Bottom row: note + CTAs left, huge nested contrasting media frame flush right/bottom */}
                    <div className="relative z-10 grid items-end gap-6 lg:grid-cols-[minmax(0,0.54fr)_minmax(0,1.46fr)] lg:gap-8">
                      <div className="flex flex-col justify-end pb-1">
                        <p
                          style={{ color: pal.muted }}
                          className="max-w-[30ch] text-[16px] font-medium leading-[1.46]"
                        >
                          {item.note}
                        </p>

                        <div className="mt-5 flex flex-wrap items-center gap-2.5">
                          <button
                            type="button"
                            onClick={() => onOpenInBook(item.pdfPages)}
                            style={{ backgroundColor: pal.btnBg, color: pal.btnInk }}
                            className="btn-press inline-flex min-h-[46px] items-center gap-2 rounded-full px-5 font-display text-[14px] font-semibold"
                          >
                            Open in 3D book →
                          </button>
                          <Link
                            to={item.route}
                            style={{ borderColor: pal.outline, color: pal.ink }}
                            className="btn-press inline-flex min-h-[46px] items-center gap-1.5 rounded-full border-[1.5px] px-4 font-display text-[14px] font-semibold hover:opacity-80"
                          >
                            <span>Story</span>
                            <ArrowUpRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                          </Link>
                        </div>
                      </div>

                      {/* Signature huge nested contrasting rounded block flush into bottom-right corner */}
                      <div
                        style={{ backgroundColor: nested.bg }}
                        className="-mb-10 -mr-10 overflow-hidden rounded-tl-[44px] p-4 pb-0 pr-0 lg:p-5 lg:pb-0 lg:pr-0"
                      >
                        <div className="relative aspect-[16/10] max-h-[min(54svh,calc(100svh-320px))] w-full overflow-hidden rounded-tl-[30px] bg-[#141414]">
                          <CardMedia item={item} isActive={isCurrentOrNeighbor} />
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        /* MOBILE / TABLET: Pinned bottom-right corner-expansion poster stage matching desktop */
        <div
          ref={pinWrapperRef}
          className="flex h-[100svh] w-full flex-col gap-2.5 overflow-hidden bg-[#F7EFE2] px-3 pb-3 pt-[72px] sm:px-5 sm:pb-4"
        >
          {/* Compact header + category pill bar */}
          <div className="shrink-0">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-baseline gap-2">
                <h2
                  id="index-heading"
                  style={{ fontFamily: 'var(--font-kf)', fontWeight: 800 }}
                  className="text-[26px] leading-[0.9] tracking-[-0.04em] text-espresso"
                >
                  index.
                </h2>
                <span className="font-mono-label text-[11px] tabular-nums text-ink-2">
                  Vol. 8.1 · {String(safeActiveIdx + 1).padStart(2, '0')}/{String(items.length).padStart(2, '0')}
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleFilterClick('all')}
                className={cn(
                  'btn-press inline-flex min-h-[32px] items-center rounded-full border-[1.5px] border-espresso px-3 font-mono-label text-[11.5px] font-medium tabular-nums',
                  filter === 'all' ? 'bg-espresso text-cream' : 'bg-transparent text-espresso',
                )}
              >
                All {allCount}
              </button>
            </div>

            <div
              role="tablist"
              aria-label="Filter drives by category"
              className="no-scrollbar mt-2 flex items-center gap-1.5 overflow-x-auto pb-0.5"
            >
              {navTiles.map((tile) => {
                const selected = filter === tile.id;
                return (
                  <button
                    key={`m-${tile.id}`}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => handleFilterClick(filter === tile.id ? 'all' : tile.id)}
                    style={{ backgroundColor: tile.bg, color: tile.ink }}
                    className={cn(
                      'btn-press inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-full px-3 font-mono-label text-[11.5px] font-semibold',
                      selected && 'ring-2 ring-espresso',
                    )}
                  >
                    <span>{tile.label}</span>
                    <span className="opacity-70 tabular-nums">{tile.count}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Full-bleed pinned mobile poster deck expanding diagonally from bottom-right */}
          <div
            ref={stageRef}
            className="relative min-h-0 flex-1 overflow-hidden rounded-[26px] bg-[#F7EFE2]"
          >
            {items.map((item, idx) => {
              const pal = POSTER_PALETTES[item.tone];
              const nested = POSTER_PALETTES[item.nestedTone];
              const isCurrentOrNeighbor = Math.abs(idx - safeActiveIdx) <= 1;
              return (
                <article
                  key={`m-${item.id}`}
                  id={`merge-drive-card-${idx}`}
                  data-corner-card
                  style={{
                    backgroundColor: pal.bg,
                    color: pal.ink,
                    zIndex: idx + 1,
                    pointerEvents: idx === safeActiveIdx ? 'auto' : 'none',
                  }}
                  className="absolute inset-0 flex flex-col justify-between overflow-hidden rounded-[26px] p-4 will-change-transform sm:p-6"
                >
                  {/* Top: pills + bold headline + progress bar */}
                  <div className="relative z-10">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          style={{ backgroundColor: pal.chipBg, color: pal.chipInk }}
                          className="inline-flex min-h-[24px] items-center rounded-full px-2.5 font-mono-label text-[11px] font-semibold tabular-nums"
                        >
                          {item.pdfPages}
                        </span>
                        <span
                          style={{ borderColor: pal.outline, color: pal.ink }}
                          className="inline-flex min-h-[24px] items-center rounded-full border px-2.5 font-mono-label text-[11px] tabular-nums"
                        >
                          {item.date}
                        </span>
                      </div>
                      <div
                        aria-hidden="true"
                        className="h-1 w-14 shrink-0 overflow-hidden rounded-full"
                        style={{ backgroundColor: pal.outline }}
                      >
                        <span
                          ref={(el) => {
                            progressBarRefs.current[idx] = el;
                          }}
                          className="block h-full rounded-full"
                          style={{
                            backgroundColor: pal.ink,
                            width: items.length <= 1 ? '100%' : '8%',
                          }}
                        />
                      </div>
                    </div>

                    <h3
                      style={{ fontFamily: 'var(--font-kf)', fontWeight: 800 }}
                      className={cn(
                        'mt-2.5 leading-[0.9] tracking-[-0.04em]',
                        item.title.length > 20
                          ? 'text-[clamp(1.75rem,7.2vw,2.6rem)]'
                          : 'text-[clamp(2.25rem,9.5vw,3.3rem)]',
                      )}
                    >
                      {item.title}
                    </h3>

                    <p
                      style={{ color: pal.muted }}
                      className="mt-2 line-clamp-3 text-[13.5px] font-medium leading-[1.4] sm:text-[15px]"
                    >
                      {item.note}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenInBook(item.pdfPages)}
                        style={{ backgroundColor: pal.btnBg, color: pal.btnInk }}
                        className="btn-press inline-flex min-h-[40px] items-center rounded-full px-4 font-display text-[13.5px] font-semibold"
                      >
                        Open in 3D book →
                      </button>
                      <Link
                        to={item.route}
                        style={{ borderColor: pal.outline, color: pal.ink }}
                        className="btn-press inline-flex min-h-[40px] items-center gap-1 rounded-full border-[1.5px] px-3.5 font-display text-[13.5px] font-semibold"
                      >
                        <span>Story</span>
                        <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                      </Link>
                    </div>
                  </div>

                  {/* Nested contrasting media frame flush into bottom-right corner */}
                  <div
                    style={{ backgroundColor: nested.bg }}
                    className="-mb-4 -mr-4 mt-3 overflow-hidden rounded-tl-[26px] p-2.5 pb-0 pr-0 sm:-mb-6 sm:-mr-6 sm:rounded-tl-[32px] sm:p-3.5 sm:pb-0 sm:pr-0"
                  >
                    <div className="aspect-[16/10] max-h-[38svh] w-full overflow-hidden rounded-tl-[18px] bg-[#141414] sm:rounded-tl-[22px]">
                      <CardMedia item={item} isActive={isCurrentOrNeighbor} />
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Compact page-jump dot bar beneath the pinned card */}
          <div className="no-scrollbar flex shrink-0 items-center justify-center gap-1.5 overflow-x-auto py-0.5">
            {items.map((item, idx) => (
              <button
                key={`mj-${item.id}`}
                type="button"
                aria-label={`Jump to ${item.title}`}
                onClick={() => jumpToCard(idx)}
                className={cn(
                  'h-2 rounded-full transition-all duration-200',
                  idx === safeActiveIdx ? 'w-6 bg-espresso' : 'w-2 bg-espresso/25',
                )}
              />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
