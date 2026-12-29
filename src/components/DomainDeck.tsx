import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion, useDragControls, useReducedMotion } from 'motion/react';
import {
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Link2,
  Maximize2,
  Pause,
  Play,
  Plus,
  X,
  ZoomIn,
} from 'lucide-react';
import { type DomainPerson, type DomainProfile } from '@/data/teamMedia';
import { useSiteContent } from '@/lib/cms-store';
import { useMobileAutoScroll } from '@/hooks/useMobileRibbon';
import { SourceChip } from '@/components/SourceChip';
import { cn } from '@/lib/utils';

const CARD_TONES: Record<
  DomainProfile['tone'],
  {
    surface: string;
    border: string;
    muted: string;
    subtleBg: string;
    outlineStroke: string;
    badgeBg: string;
    dossierBorder: string;
  }
> = {
  orange: {
    surface: 'bg-[#FF4D1F] text-[#141414]',
    border: 'border-[#141414]/15',
    muted: 'text-[#141414]/82',
    subtleBg: 'bg-[#141414]/10',
    outlineStroke: 'rgba(20, 20, 20, 0.34)',
    badgeBg: 'bg-[#141414] text-[#ECE6D8]',
    dossierBorder: 'border-[#FF4D1F]',
  },
  black: {
    surface: 'bg-[#141414] text-[#ECE6D8]',
    border: 'border-[#141414]',
    muted: 'text-[#A7A194]',
    subtleBg: 'bg-[#ECE6D8]/10',
    outlineStroke: 'rgba(236, 230, 216, 0.28)',
    badgeBg: 'bg-[#FF4D1F] text-[#141414]',
    dossierBorder: 'border-[#141414]',
  },
  cream: {
    surface: 'bg-[#F6F3EC] text-[#141414]',
    border: 'border-[#141414]/18',
    muted: 'text-[#5C5A55]',
    subtleBg: 'bg-[#141414]/8',
    outlineStroke: 'rgba(20, 20, 20, 0.26)',
    badgeBg: 'bg-[#141414] text-[#ECE6D8]',
    dossierBorder: 'border-[#141414]/70',
  },
};

function getMemberSummaryLabel(domain: DomainProfile): string {
  if (domain.deputyHead) return 'Head · Deputy · Team';
  if (domain.additionalMembers && domain.additionalMembers.length > 0) {
    return `Head · ${domain.additionalMembers.length} Editors · Team`;
  }
  return 'Head · Public Desk · Team';
}

function LeaderMiniCard({
  label,
  person,
  horizontal = false,
}: {
  label: string;
  person: DomainPerson;
  horizontal?: boolean;
}) {
  return (
    <article
      className={cn(
        'flex overflow-hidden rounded-[14px] bg-[#1D1D1B] p-3 text-[#ECE6D8] ring-1 ring-[#ECE6D8]/12',
        horizontal ? 'flex-col sm:col-span-2 sm:flex-row sm:items-center sm:gap-5 sm:p-4' : 'flex-col',
      )}
    >
      <div
        className={cn(
          'relative aspect-[4/5] shrink-0 overflow-hidden rounded-[10px] bg-[#242422]',
          horizontal ? 'w-full sm:w-[136px]' : 'w-full',
        )}
      >
        <img
          src={person.image}
          alt={`${person.name}, ${person.role}`}
          width={320}
          height={400}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover object-top"
        />
      </div>

      <div className={cn('flex flex-1 flex-col px-0.5 pb-0.5', horizontal ? 'mt-3 sm:mt-0' : 'mt-3')}>
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono-label text-[11.5px] font-medium uppercase tracking-[0.04em] text-[#FF4D1F]">
            {label}
          </span>
          {person.instagramUrl && (
            <a
              href={person.instagramUrl}
              target="_blank"
              rel="noreferrer"
              aria-label={`Open ${person.name}'s core reveal post on Instagram`}
              className="inline-flex min-h-[34px] items-center gap-0.5 rounded-full border border-[#ECE6D8]/25 bg-[#ECE6D8]/10 px-2.5 font-mono-label text-[11.5px] text-[#ECE6D8] transition-colors hover:border-[#FF4D1F] hover:bg-[#FF4D1F] hover:text-[#141414]"
            >
              <span>IG</span>
              <ArrowUpRight aria-hidden="true" className="h-3 w-3" strokeWidth={2} />
            </a>
          )}
        </div>
        <h4 className="mt-1.5 font-kf text-[18px] leading-[1.02] text-[#ECE6D8]">
          {person.name}
        </h4>
        <p className="mt-1 text-[13px] font-medium text-[#ECE6D8]/80">{person.role}</p>
        <p className="mt-1.5 text-[13px] leading-snug text-[#A7A194]">{person.summary}</p>
      </div>
    </article>
  );
}

export function DomainDeck({
  onDossierChange,
}: {
  onDossierChange?: (domainId: string | null) => void;
} = {}) {
  const cms = useSiteContent();
  const TEAM_DOMAINS = cms.team.domains;
  const prefersReduced = useReducedMotion();
  const dragControls = useDragControls();
  const [searchParams, setSearchParams] = useSearchParams();

  const sectionRef = useRef<HTMLElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const pillRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const didInitDeepLink = useRef(false);
  const didAutoOpenTour = useRef(false);
  const ignoreScrollSyncUntilRef = useRef(0);

  const [activeIndex, setActiveIndex] = useState(0);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showcaseOpen, setShowcaseOpen] = useState(false);
  const [autoTourPlaying, setAutoTourPlaying] = useState(true);
  const [tourHovered, setTourHovered] = useState(false);
  const [tourTick, setTourTick] = useState(0);
  const [inView, setInView] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [originOffset, setOriginOffset] = useState<{ x: number; y: number }>({ x: 0, y: 40 });
  const [slideDir, setSlideDir] = useState<-1 | 1>(1);
  const activeIndexRef = useRef(0);
  const pauseAutoScrollRef = useRef<((durationMs?: number) => void) | null>(null);

  const TOUR_INTERVAL_MS = 4200;

  // Smooth touch-yielding auto-scroll on mobile/tablet when both inline showcase & modal are closed
  useMobileAutoScroll(railRef, {
    maxWidth: 1024,
    speedPxPerSec: 40,
    pauseAtEdgeMs: 950,
    resumeIdleMs: 2200,
    enabled: !showcaseOpen && !expandedId && !lightboxOpen,
    pauseRef: pauseAutoScrollRef,
  });

  // Desktop click-and-drag state (with movement threshold so drags never trigger click-to-open)
  const dragState = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startScrollLeft: number;
    moved: boolean;
  }>({
    active: false,
    pointerId: -1,
    startX: 0,
    startScrollLeft: 0,
    moved: false,
  });

  const activeDomain = TEAM_DOMAINS[activeIndex] ?? TEAM_DOMAINS[0];
  const isExpanded = expandedId === activeDomain.id;
  const activeTone = CARD_TONES[activeDomain.tone];

  // Real-time 3D coverflow transforms + front-card index detection
  const updateCoverflow = useCallback(() => {
    const rail = railRef.current;
    if (!rail) return;

    const railRect = rail.getBoundingClientRect();
    const railCenter = railRect.left + railRect.width / 2;
    const span = Math.max(260, Math.min(480, railRect.width * 0.42));

    let closestIdx = 0;
    let closestDist = Infinity;

    cardRefs.current.forEach((card, idx) => {
      if (!card) return;
      const r = card.getBoundingClientRect();
      const cardCenter = r.left + r.width / 2;
      const dist = cardCenter - railCenter;
      const absDist = Math.abs(dist);

      if (absDist < closestDist) {
        closestDist = absDist;
        closestIdx = idx;
      }

      if (prefersReduced) {
        card.style.transform = '';
        card.style.opacity = '';
        card.style.zIndex = String(100 - Math.round(absDist / 10));
        return;
      }

      const norm = Math.max(-2.1, Math.min(2.1, dist / span));
      const abs = Math.abs(norm);

      const scale = Math.max(0.76, 1 - abs * 0.13);
      const rotateY = -norm * 19;
      const rotateZ = norm * 1.4;
      const translateY = Math.min(28, abs * abs * 10);
      const translateZ = -Math.min(140, abs * abs * 62) + (abs < 0.25 ? 28 : 0);
      const opacity = Math.max(0.45, 1 - abs * 0.26);

      card.style.transform = `perspective(1200px) translate3d(0, ${translateY.toFixed(1)}px, ${translateZ.toFixed(1)}px) rotateY(${rotateY.toFixed(2)}deg) rotateZ(${rotateZ.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
      card.style.opacity = opacity.toFixed(3);
      card.style.zIndex = String(Math.round(100 - abs * 25));

      const outline = card.querySelector<HTMLElement>('.kf-domain-outline');
      if (outline) {
        outline.style.transform = `translate3d(${(norm * -18).toFixed(1)}px, 0, 0)`;
      }
    });

    if (closestIdx !== activeIndexRef.current && Date.now() >= ignoreScrollSyncUntilRef.current) {
      activeIndexRef.current = closestIdx;
      setActiveIndex(closestIdx);
    }
  }, [prefersReduced]);

  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;

    let raf = 0;
    const schedule = () => {
      if (!raf) {
        raf = requestAnimationFrame(() => {
          raf = 0;
          updateCoverflow();
        });
      }
    };

    updateCoverflow();
    rail.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });

    return () => {
      if (raf) cancelAnimationFrame(raf);
      rail.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [updateCoverflow]);

  const scrollToDomain = useCallback(
    (index: number, instant = false) => {
      const clamped = Math.max(0, Math.min(TEAM_DOMAINS.length - 1, index));
      const rail = railRef.current;
      const card = cardRefs.current[clamped];
      if (!rail || !card) return;

      // Always pause mobile auto-scroll when pills, arrows, keyboard, or clicks navigate the deck
      if (!instant) {
        pauseAutoScrollRef.current?.(4500);
        ignoreScrollSyncUntilRef.current = Date.now() + 720;
      }

      const targetLeft = card.offsetLeft - (rail.clientWidth - card.offsetWidth) / 2;
      rail.scrollTo({
        left: Math.max(0, targetLeft),
        behavior: instant || prefersReduced ? 'auto' : 'smooth',
      });
    },
    [prefersReduced, TEAM_DOMAINS.length],
  );

  // Support deep linking via /team?domain=cultural
  useEffect(() => {
    if (didInitDeepLink.current) return;
    const domainParam = searchParams.get('domain');
    if (!domainParam) {
      didInitDeepLink.current = true;
      return;
    }
    const targetIdx = TEAM_DOMAINS.findIndex(
      (d) => d.id.toLowerCase() === domainParam.toLowerCase(),
    );
    didInitDeepLink.current = true;
    if (targetIdx < 0) return;

    activeIndexRef.current = targetIdx;
    setActiveIndex(targetIdx);
    const domainId = TEAM_DOMAINS[targetIdx].id;

    const timer = window.setTimeout(() => {
      scrollToDomain(targetIdx, true);
      sectionRef.current?.scrollIntoView({
        behavior: prefersReduced ? 'auto' : 'smooth',
        block: 'start',
      });
      setExpandedId(domainId);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [searchParams, scrollToDomain, prefersReduced]);

  // Keep active domain pill gently visible inside the pill row on mobile
  useEffect(() => {
    const pill = pillRefs.current[activeIndex];
    const parent = pill?.parentElement;
    if (!pill || !parent) return;
    if (parent.scrollWidth <= parent.clientWidth) return;

    const pillLeft = pill.offsetLeft;
    const pillRight = pillLeft + pill.offsetWidth;
    const viewLeft = parent.scrollLeft;
    const viewRight = viewLeft + parent.clientWidth;

    if (pillLeft < viewLeft + 16 || pillRight > viewRight - 16) {
      parent.scrollTo({
        left: pillLeft - parent.clientWidth / 2 + pill.offsetWidth / 2,
        behavior: prefersReduced ? 'auto' : 'smooth',
      });
    }
  }, [activeIndex, prefersReduced]);

  // Lock background page scroll while the popup modal or photo lightbox is open
  useEffect(() => {
    if (!expandedId && !lightboxOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [expandedId, lightboxOpen]);

  // Escape closes lightbox/modal; ArrowLeft/ArrowRight flips domains right inside the open modal
  useEffect(() => {
    if (!expandedId && !lightboxOpen) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (lightboxOpen) {
          setLightboxOpen(false);
        } else {
          setExpandedId(null);
        }
      } else if (expandedId && !lightboxOpen && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
        e.preventDefault();
        const delta: -1 | 1 = e.key === 'ArrowRight' ? 1 : -1;
        setSlideDir(delta);
        const nextIdx = (activeIndexRef.current + delta + TEAM_DOMAINS.length) % TEAM_DOMAINS.length;
        activeIndexRef.current = nextIdx;
        setActiveIndex(nextIdx);
        setExpandedId(TEAM_DOMAINS[nextIdx].id);
        scrollToDomain(nextIdx);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [expandedId, lightboxOpen, scrollToDomain]);

  const jumpToDomainInModal = useCallback(
    (index: number) => {
      const wrapped = (index + TEAM_DOMAINS.length) % TEAM_DOMAINS.length;
      const diff = wrapped - activeIndexRef.current;
      setSlideDir(diff < 0 ? -1 : 1);
      activeIndexRef.current = wrapped;
      setActiveIndex(wrapped);
      setTourTick((t) => t + 1);
      setLightboxOpen(false);
      setExpandedId(TEAM_DOMAINS[wrapped].id);
      scrollToDomain(wrapped);
    },
    [TEAM_DOMAINS, scrollToDomain],
  );

  // Track section visibility so the domain lookbook auto-opens & cycles when scrolled into view
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    let openTimer = 0;

    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        const visible = Boolean(entry?.isIntersecting);
        setInView(visible);
        if (visible && !didAutoOpenTour.current && !prefersReduced) {
          didAutoOpenTour.current = true;
          openTimer = window.setTimeout(() => {
            setShowcaseOpen(true);
            setTourTick((t) => t + 1);
          }, 550);
        }
      },
      { threshold: 0.2 },
    );

    io.observe(el);
    return () => {
      if (openTimer) window.clearTimeout(openTimer);
      io.disconnect();
    };
  }, [prefersReduced]);

  // Auto-advance through all 8 domains in sync (inline showcase AND full modal), scrolling the deck behind it
  const tourActive =
    !prefersReduced &&
    autoTourPlaying &&
    !lightboxOpen &&
    !tourHovered &&
    TEAM_DOMAINS.length > 1 &&
    ((Boolean(expandedId)) || (showcaseOpen && inView));

  useEffect(() => {
    if (!tourActive) return;
    const timer = window.setTimeout(() => {
      const nextIdx = (activeIndexRef.current + 1) % TEAM_DOMAINS.length;
      setSlideDir(1);
      activeIndexRef.current = nextIdx;
      setActiveIndex(nextIdx);
      setTourTick((t) => t + 1);
      scrollToDomain(nextIdx);
      if (expandedId) {
        setExpandedId(TEAM_DOMAINS[nextIdx].id);
      }
    }, TOUR_INTERVAL_MS);
    return () => window.clearTimeout(timer);
  }, [tourActive, tourTick, activeIndex, expandedId, TEAM_DOMAINS, scrollToDomain]);

  // Notify parent (e.g., to refresh ScrollTrigger measurements below the deck)
  useEffect(() => {
    onDossierChange?.(expandedId ?? (showcaseOpen ? activeDomain.id : null));
  }, [expandedId, showcaseOpen, activeDomain.id, onDossierChange]);

  const navigateDomain = useCallback(
    (index: number, openInModal = false) => {
      const wrapped = (index + TEAM_DOMAINS.length) % TEAM_DOMAINS.length;
      const diff = wrapped - activeIndexRef.current;
      setSlideDir(diff < 0 ? -1 : 1);
      activeIndexRef.current = wrapped;
      setActiveIndex(wrapped);
      setTourTick((t) => t + 1);
      setLightboxOpen(false);
      if (openInModal) {
        setExpandedId(TEAM_DOMAINS[wrapped].id);
      }
      scrollToDomain(wrapped);
    },
    [TEAM_DOMAINS, scrollToDomain],
  );

  const handleCardClick = (index: number, domain: DomainProfile) => {
    if (dragState.current.moved) {
      dragState.current.moved = false;
      return;
    }

    // Capture the clicked card's exact screen coordinates (clamped so deep-links/edges stay crisp)
    const rect = cardRefs.current[index]?.getBoundingClientRect();
    if (rect) {
      const clamp = (v: number, limit: number) => Math.max(-limit, Math.min(limit, v));
      const originDx = rect.left + rect.width / 2 - window.innerWidth / 2;
      const originDy = rect.top + rect.height / 2 - window.innerHeight / 2;
      setOriginOffset({
        x: Math.round(clamp(originDx, 260)),
        y: Math.round(clamp(originDy, 220)),
      });
    } else {
      setOriginOffset({ x: 0, y: 40 });
    }

    // Center the tapped card smoothly behind the popup modal and open its info immediately
    if (index !== activeIndexRef.current) {
      setSlideDir(index > activeIndexRef.current ? 1 : -1);
      activeIndexRef.current = index;
      setActiveIndex(index);
      scrollToDomain(index);
    }

    setTourTick((t) => t + 1);
    setLightboxOpen(false);
    setExpandedId(domain.id);
  };

  const handleCopyDomainLink = async (domainId: string) => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('domain', domainId);
    setSearchParams(nextParams, { replace: true });
    const shareUrl = `${window.location.origin}${window.location.pathname}?domain=${encodeURIComponent(domainId)}#domains`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedId(domainId);
      window.setTimeout(() => {
        setCopiedId((curr) => (curr === domainId ? null : curr));
      }, 1800);
    } catch {
      setCopiedId(null);
    }
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    const rail = railRef.current;
    if (!rail) return;
    dragState.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startScrollLeft: rail.scrollLeft,
      moved: false,
    };
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragState.current.active || e.pointerType !== 'mouse') return;
    const rail = railRef.current;
    if (!rail) return;
    const deltaX = e.clientX - dragState.current.startX;
    if (Math.abs(deltaX) > 6) {
      dragState.current.moved = true;
      rail.style.scrollSnapType = 'none';
      rail.scrollLeft = dragState.current.startScrollLeft - deltaX;
    }
  };

  const endPointerDrag = () => {
    if (!dragState.current.active) return;
    const rail = railRef.current;
    dragState.current.active = false;
    if (rail) {
      rail.style.scrollSnapType = '';
      if (dragState.current.moved) {
        scrollToDomain(activeIndex);
      }
    }
    window.setTimeout(() => {
      dragState.current.moved = false;
    }, 30);
  };

  const handleDeckKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      scrollToDomain(activeIndex + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      scrollToDomain(activeIndex - 1);
    }
  };

  return (
    <section
      id="domains"
      ref={sectionRef}
      aria-labelledby="domains-heading"
      className="scroll-mt-24 w-full overflow-x-clip border-y border-[#141414]/12 bg-[#ECE6D8] py-20 text-[#141414] lg:py-28"
    >
      {/* Header */}
      <div className="spread">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <p className="font-mono-label text-[13px] font-medium text-[#B3401F]">
              08 Domains · Tap any card
            </p>
            <h2
              id="domains-heading"
              className="mt-3 font-kf text-[clamp(2.5rem,5.6vw,4.6rem)] leading-[0.9] text-[#141414]"
            >
              Chapter
              <br />
              domains
            </h2>
          </div>
          <p className="max-w-[42ch] text-[16px] leading-relaxed text-[#5C5A55] lg:col-span-5 lg:justify-self-end">
            Swipe or scroll through Sponsorship, Creative, Cultural, Documentation, Technical, Events, Editorial, and Social Media. Tap any domain card to open its head, deputy head, team photo, description, and events conducted.
          </p>
        </div>

        {/* Scrollable domain filter/jump pills */}
        <div
          role="tablist"
          aria-label="Jump to domain"
          className="no-scrollbar mt-10 flex items-center gap-2 overflow-x-auto pb-1"
        >
          {TEAM_DOMAINS.map((domain, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={domain.id}
                ref={(el) => {
                  pillRefs.current[idx] = el;
                }}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => navigateDomain(idx)}
                className={cn(
                  'inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-full border px-4 font-mono-label text-[12.5px] font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#141414]',
                  isActive
                    ? 'border-[#141414] bg-[#141414] text-[#ECE6D8]'
                    : 'border-[#141414]/22 bg-[#F6F3EC] text-[#141414]/85 hover:border-[#FF4D1F] hover:text-[#141414]',
                )}
              >
                <span className={cn('text-[11px]', isActive ? 'text-[#FF4D1F]' : 'text-[#5C5A55]')}>
                  {domain.number}
                </span>
                <span>{domain.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Horizontal Scrollable 3D Domain Coverflow Deck */}
      <div
        className="relative mt-8 lg:mt-10"
        onKeyDown={handleDeckKeyDown}
        role="region"
        aria-roledescription="carousel"
        aria-label="TCET-EWT domains"
      >
        <div
          ref={railRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={endPointerDrag}
          onPointerLeave={endPointerDrag}
          onPointerCancel={endPointerDrag}
          className="kf-stage-3d no-scrollbar flex cursor-grab snap-x snap-mandatory items-center gap-4 overflow-x-auto px-[max(1.25rem,calc(50%-min(144px,39vw)))] py-8 active:cursor-grabbing sm:gap-6 sm:px-[calc(50%-160px)] lg:gap-8 lg:px-[calc(50%-178px)] lg:py-10"
          style={{ overscrollBehaviorX: 'contain', WebkitOverflowScrolling: 'touch' }}
        >
          {TEAM_DOMAINS.map((domain, idx) => {
            const tone = CARD_TONES[domain.tone];
            const isFront = idx === activeIndex;
            const isOpenCard = isFront && expandedId === domain.id;

            return (
              <button
                key={domain.id}
                ref={(el) => {
                  cardRefs.current[idx] = el;
                }}
                type="button"
                aria-expanded={isOpenCard}
                aria-controls={isOpenCard ? `domain-dossier-${domain.id}` : undefined}
                aria-label={`Open ${domain.name} domain details: head, deputy head, team photo, description, and events.`}
                onClick={() => handleCardClick(idx, domain)}
                className={cn(
                  'group relative flex aspect-[4/5] w-[min(288px,78vw)] shrink-0 snap-center flex-col justify-between overflow-hidden rounded-[22px] border p-5 text-left transition-shadow duration-300 will-change-transform focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF4D1F] sm:w-[320px] sm:p-6 lg:w-[356px] lg:p-7',
                  tone.surface,
                  tone.border,
                  isFront
                    ? 'shadow-[0_28px_56px_rgba(20,20,20,0.28)] ring-2 ring-[#141414]/85'
                    : 'shadow-[0_14px_30px_rgba(20,20,20,0.14)]',
                )}
              >
                {/* Top Meta Row */}
                <div className="relative z-10 flex w-full items-center justify-between gap-2">
                  <span className={cn('font-mono-label text-[13px] font-medium', tone.muted)}>
                    {domain.number} / {String(TEAM_DOMAINS.length).padStart(2, '0')}
                  </span>

                  <span
                    className={cn(
                      'inline-flex items-center rounded-full px-2.5 py-1 font-mono-label text-[11px] font-semibold uppercase tracking-[0.04em] transition-opacity duration-200',
                      isFront ? tone.badgeBg : cn(tone.subtleBg, tone.muted),
                    )}
                  >
                    {isOpenCard ? 'Open' : isFront ? 'Front' : 'Tap'}
                  </span>
                </div>

                {/* Centerpiece Hollow Outline Domain Word + Solid Display Name */}
                <div className="relative z-10 my-auto flex flex-col gap-3 py-4">
                  <div className="overflow-hidden">
                    <span
                      aria-hidden="true"
                      style={{ WebkitTextStroke: `1.5px ${tone.outlineStroke}` }}
                      className="kf-domain-outline kf-outline-card block select-none text-[clamp(2rem,4.2vw,2.9rem)] leading-[1.02] will-change-transform"
                    >
                      {domain.bgCode}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-kf text-[clamp(1.65rem,3vw,2.35rem)] leading-[0.94]">
                      {domain.name}
                    </h3>
                    <p className={cn('mt-2.5 text-[14.5px] leading-snug', tone.muted)}>
                      {domain.tagline}
                    </p>
                  </div>
                </div>

                {/* Bottom Action Strip (strictly hides head/deputy/photo/description/events until clicked) */}
                <div className="relative z-10 flex w-full items-center justify-between gap-3 border-t border-current/15 pt-4">
                  <div className="min-w-0">
                    <p className={cn('truncate font-mono-label text-[11.5px]', tone.muted)}>
                      {getMemberSummaryLabel(domain)}
                    </p>
                    <p className="mt-0.5 text-[13.5px] font-semibold leading-tight">
                      {isOpenCard ? 'Viewing details' : 'Tap to open details'}
                    </p>
                  </div>

                  <span
                    aria-hidden="true"
                    className={cn(
                      'flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-current/25 transition-transform duration-300',
                      isOpenCard
                        ? 'rotate-45 border-[#FF4D1F] bg-[#FF4D1F] text-[#141414]'
                        : isFront
                          ? 'group-hover:scale-105 group-hover:rotate-90'
                          : 'opacity-70',
                    )}
                  >
                    <Plus className="h-4 w-4" strokeWidth={2.2} />
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Navigation Controls + Live Position + Auto-tour Controls */}
        <div className="spread mt-2 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => navigateDomain(activeIndex - 1)}
              aria-label="Previous domain"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#141414]/25 bg-[#F6F3EC] text-[#141414] transition-colors hover:border-[#141414] hover:bg-[#141414] hover:text-[#ECE6D8]"
            >
              <ChevronLeft className="h-5 w-5" strokeWidth={2} />
            </button>

            <button
              type="button"
              onClick={() => navigateDomain(activeIndex + 1)}
              aria-label="Next domain"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#141414]/25 bg-[#F6F3EC] text-[#141414] transition-colors hover:border-[#141414] hover:bg-[#141414] hover:text-[#ECE6D8]"
            >
              <ChevronRight className="h-5 w-5" strokeWidth={2} />
            </button>

            <button
              type="button"
              onClick={() => {
                if (!showcaseOpen) {
                  setShowcaseOpen(true);
                  setAutoTourPlaying(true);
                  setTourTick((t) => t + 1);
                } else {
                  setAutoTourPlaying((p) => !p);
                  setTourTick((t) => t + 1);
                }
              }}
              aria-label={showcaseOpen && autoTourPlaying ? 'Pause automatic domain tour' : 'Play automatic domain tour'}
              className={cn(
                'inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-3.5 font-mono-label text-[12px] font-semibold transition-colors',
                showcaseOpen && autoTourPlaying
                  ? 'border-[#141414] bg-[#141414] text-[#ECE6D8]'
                  : 'border-[#141414]/25 bg-[#F6F3EC] text-[#141414] hover:border-[#FF4D1F]',
              )}
            >
              {showcaseOpen && autoTourPlaying ? (
                <>
                  <Pause className="h-3.5 w-3.5 text-[#FF4D1F]" aria-hidden="true" />
                  <span>Auto touring</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{showcaseOpen ? 'Resume tour' : 'Auto tour'}</span>
                </>
              )}
            </button>

            <p className="ml-0.5 font-mono-label text-[13px] text-[#5C5A55]">
              <span className="font-semibold text-[#141414]">{activeDomain.number}</span> /{' '}
              {String(TEAM_DOMAINS.length).padStart(2, '0')} · {activeDomain.name}
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setTourTick((t) => t + 1);
              setExpandedId(activeDomain.id);
            }}
            className="inline-flex min-h-[38px] items-center gap-1.5 font-mono-label text-[12.5px] font-medium text-[#141414] underline decoration-[#FF4D1F]/70 underline-offset-4 transition-colors hover:text-[#B3401F]"
          >
            <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Open full popup</span>
          </button>
        </div>

        {/* Auto-opening Inline Domain Showcase Popup (cycles through all 8 domains in sync with the scrolling cards) */}
        <AnimatePresence initial={false}>
          {showcaseOpen && (
            <motion.div
              key="domain-auto-showcase"
              initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 20, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.985 }}
              transition={{ type: 'spring', stiffness: 280, damping: 28, mass: 0.85 }}
              onMouseEnter={() => setTourHovered(true)}
              onMouseLeave={() => setTourHovered(false)}
              onTouchStart={() => setTourHovered(true)}
              onTouchEnd={() => {
                window.setTimeout(() => setTourHovered(false), 2600);
              }}
              className="spread mt-6"
            >
              <div
                className={cn(
                  'relative overflow-hidden rounded-[22px] border-2 bg-[#141414] text-[#ECE6D8] shadow-[0_24px_56px_rgba(20,20,20,0.22)] transition-colors duration-300',
                  activeTone.dossierBorder,
                )}
              >
                {/* Live progress bar showing time until next domain flip */}
                <div aria-hidden="true" className="relative h-[3px] w-full bg-[#141414]/25">
                  {tourActive && !expandedId ? (
                    <motion.div
                      key={`bar-${activeDomain.id}-${tourTick}`}
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: TOUR_INTERVAL_MS / 1000, ease: 'linear' }}
                      style={{ transformOrigin: '0% 50%' }}
                      className="h-full w-full bg-[#FF4D1F]"
                    />
                  ) : (
                    <div
                      className="h-full bg-[#FF4D1F]/70 transition-all duration-300"
                      style={{
                        width: `${((activeIndex + 1) / Math.max(1, TEAM_DOMAINS.length)) * 100}%`,
                      }}
                    />
                  )}
                </div>

                {/* Color-matched compact header strip */}
                <div
                  className={cn(
                    'flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3.5 transition-colors duration-200 sm:px-6 sm:py-4',
                    activeDomain.tone === 'orange'
                      ? 'border-[#141414]/15 bg-[#FF4D1F] text-[#141414]'
                      : activeDomain.tone === 'cream'
                        ? 'border-[#141414]/14 bg-[#F6F3EC] text-[#141414]'
                        : 'border-[#ECE6D8]/12 bg-[#1D1D1B] text-[#ECE6D8]',
                  )}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={cn(
                          'inline-flex items-center rounded-full px-2.5 py-0.5 font-mono-label text-[11px] font-semibold tabular-nums',
                          activeDomain.tone === 'black'
                            ? 'bg-[#FF4D1F] text-[#141414]'
                            : 'bg-[#141414] text-[#ECE6D8]',
                        )}
                      >
                        {activeDomain.number} / {String(TEAM_DOMAINS.length).padStart(2, '0')}
                      </span>
                      <span className={cn('font-mono-label text-[11px]', activeTone.muted)}>
                        Live domain preview
                      </span>
                    </div>
                    <h3 className="mt-1.5 truncate font-kf text-[clamp(1.35rem,3vw,2.1rem)] leading-[0.98]">
                      {activeDomain.name}
                    </h3>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setAutoTourPlaying((p) => !p);
                        setTourTick((t) => t + 1);
                      }}
                      aria-label={autoTourPlaying ? 'Pause slideshow' : 'Play slideshow'}
                      className={cn(
                        'inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-full border transition-colors',
                        activeDomain.tone === 'black'
                          ? 'border-[#ECE6D8]/25 bg-[#141414] text-[#ECE6D8] hover:border-[#FF4D1F]'
                          : 'border-[#141414]/25 bg-[#141414]/10 text-[#141414] hover:bg-[#141414] hover:text-[#ECE6D8]',
                      )}
                    >
                      {autoTourPlaying ? (
                        <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTourTick((t) => t + 1);
                        setExpandedId(activeDomain.id);
                      }}
                      aria-label={`Expand ${activeDomain.name} popup`}
                      className={cn(
                        'inline-flex min-h-[36px] items-center gap-1 rounded-full border px-3 font-mono-label text-[11.5px] font-semibold transition-colors',
                        activeDomain.tone === 'black'
                          ? 'border-[#ECE6D8]/25 bg-[#141414] text-[#ECE6D8] hover:border-[#FF4D1F]'
                          : 'border-[#141414]/25 bg-[#141414]/10 text-[#141414] hover:bg-[#141414] hover:text-[#ECE6D8]',
                      )}
                    >
                      <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Full</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowcaseOpen(false)}
                      aria-label="Hide live domain preview"
                      className={cn(
                        'inline-flex h-[36px] w-[36px] items-center justify-center rounded-full transition-colors',
                        activeDomain.tone === 'black'
                          ? 'bg-[#ECE6D8] text-[#141414] hover:bg-[#FF4D1F]'
                          : 'bg-[#141414] text-[#ECE6D8] hover:bg-[#2A2A28]',
                      )}
                    >
                      <X className="h-4 w-4" strokeWidth={2.2} />
                    </button>
                  </div>
                </div>

                {/* Compact Animated Body: Team Photo + Head/Deputy + Events */}
                <div className="p-4 sm:p-6">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={`showcase-${activeDomain.id}`}
                      initial={prefersReduced ? { opacity: 1 } : { opacity: 0, x: slideDir * 24 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={prefersReduced ? { opacity: 0 } : { opacity: 0, x: slideDir * -18 }}
                      transition={{ duration: prefersReduced ? 0.01 : 0.24, ease: [0.22, 1, 0.36, 1] }}
                      className="grid gap-4 lg:grid-cols-12 lg:items-center lg:gap-6"
                    >
                      {/* Team photo */}
                      <button
                        type="button"
                        onClick={() => {
                          setTourTick((t) => t + 1);
                          setExpandedId(activeDomain.id);
                        }}
                        className="group relative aspect-[16/10] w-full overflow-hidden rounded-[14px] bg-[#242422] ring-1 ring-[#ECE6D8]/12 lg:col-span-5"
                      >
                        <img
                          src={activeDomain.teamPhoto}
                          alt={activeDomain.teamPhotoAlt}
                          loading="lazy"
                          decoding="async"
                          className={cn(
                            'h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]',
                            activeDomain.teamPhotoPosition,
                          )}
                        />
                      </button>

                      {/* Summary + Heads + Quick Events */}
                      <div className="flex flex-col gap-3.5 lg:col-span-7">
                        <p className="line-clamp-3 text-[14.5px] leading-relaxed text-[#ECE6D8]/90 sm:line-clamp-none">
                          {activeDomain.description}
                        </p>

                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                          <div className="flex items-center gap-3 rounded-[12px] bg-[#1D1D1B] p-2.5 ring-1 ring-[#ECE6D8]/10">
                            <img
                              src={activeDomain.head.image}
                              alt={activeDomain.head.name}
                              loading="lazy"
                              decoding="async"
                              className="h-12 w-10 shrink-0 rounded-[8px] object-cover object-top"
                            />
                            <div className="min-w-0">
                              <p className="font-mono-label text-[11px] uppercase tracking-[0.04em] text-[#FF4D1F]">
                                {activeDomain.id === 'editorial' ? 'Magazine Head' : 'Head'}
                              </p>
                              <p className="truncate font-kf text-[15px] text-[#ECE6D8]">
                                {activeDomain.head.name}
                              </p>
                              <p className="truncate text-[12px] text-[#A7A194]">
                                {activeDomain.head.role}
                              </p>
                            </div>
                          </div>

                          {activeDomain.deputyHead ? (
                            <div className="flex items-center gap-3 rounded-[12px] bg-[#1D1D1B] p-2.5 ring-1 ring-[#ECE6D8]/10">
                              <img
                                src={activeDomain.deputyHead.image}
                                alt={activeDomain.deputyHead.name}
                                loading="lazy"
                                decoding="async"
                                className="h-12 w-10 shrink-0 rounded-[8px] object-cover object-top"
                              />
                              <div className="min-w-0">
                                <p className="font-mono-label text-[11px] uppercase tracking-[0.04em] text-[#FF4D1F]">
                                  Deputy
                                </p>
                                <p className="truncate font-kf text-[15px] text-[#ECE6D8]">
                                  {activeDomain.deputyHead.name}
                                </p>
                                <p className="truncate text-[12px] text-[#A7A194]">
                                  {activeDomain.deputyHead.role}
                                </p>
                              </div>
                            </div>
                          ) : activeDomain.additionalMembers?.[0] ? (
                            <div className="flex items-center gap-3 rounded-[12px] bg-[#1D1D1B] p-2.5 ring-1 ring-[#ECE6D8]/10">
                              <img
                                src={activeDomain.additionalMembers[0].image}
                                alt={activeDomain.additionalMembers[0].name}
                                loading="lazy"
                                decoding="async"
                                className="h-12 w-10 shrink-0 rounded-[8px] object-cover object-top"
                              />
                              <div className="min-w-0">
                                <p className="font-mono-label text-[11px] uppercase tracking-[0.04em] text-[#FF4D1F]">
                                  Editorial
                                </p>
                                <p className="truncate font-kf text-[15px] text-[#ECE6D8]">
                                  {activeDomain.additionalMembers[0].name}
                                </p>
                                <p className="truncate text-[12px] text-[#A7A194]">
                                  {activeDomain.additionalMembers[0].role}
                                </p>
                              </div>
                            </div>
                          ) : null}
                        </div>

                        {activeDomain.events.length > 0 && (
                          <div className="flex flex-wrap gap-2">
                            {activeDomain.events.slice(0, 3).map((ev) => (
                              <Link
                                key={`preview-${activeDomain.id}-${ev.route}-${ev.title}`}
                                to={ev.route}
                                className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[#ECE6D8]/20 bg-[#1D1D1B] px-3 font-mono-label text-[11.5px] text-[#ECE6D8] transition-colors hover:border-[#FF4D1F] hover:text-[#FF4D1F]"
                              >
                                <span>{ev.title}</span>
                                <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                              </Link>
                            ))}
                          </div>
                        )}
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </div>

                {/* Progress Dots Footer */}
                <div className="flex items-center justify-between gap-2 border-t border-[#ECE6D8]/10 bg-[#1A1A18] px-4 py-2.5 sm:px-6">
                  <div className="flex items-center gap-1.5" role="tablist" aria-label="Domain tour progress">
                    {TEAM_DOMAINS.map((d, i) => {
                      const current = i === activeIndex;
                      return (
                        <button
                          key={`dot-${d.id}`}
                          type="button"
                          role="tab"
                          aria-selected={current}
                          aria-label={`Jump to ${d.name}`}
                          onClick={() => navigateDomain(i)}
                          className={cn(
                            'h-2 rounded-full transition-all duration-200',
                            current ? 'w-6 bg-[#FF4D1F]' : 'w-2 bg-[#ECE6D8]/28 hover:bg-[#ECE6D8]/60',
                          )}
                        />
                      );
                    })}
                  </div>
                  <span className="font-mono-label text-[11px] text-[#A7A194]">
                    {autoTourPlaying ? 'Auto-cycling all teams' : 'Paused'}
                  </span>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Editorial Lookbook Modal (desktop) / Swipe-to-dismiss Sheet (mobile) */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            key="domain-modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby={`domain-modal-title-${activeDomain.id}`}
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReduced ? 0.01 : 0.2 }}
            onClick={() => setExpandedId(null)}
            className="fixed inset-0 z-50 flex items-end justify-center bg-[#0C0C0B]/88 p-0 sm:items-center sm:p-5 lg:p-6"
          >
            <motion.div
              key="domain-modal-shell"
              id={`domain-dossier-${activeDomain.id}`}
              drag="y"
              dragControls={dragControls}
              dragListener={false}
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.45 }}
              dragMomentum={false}
              onDragEnd={(_, info) => {
                if (info.offset.y > 90 || info.velocity.y > 420) {
                  setExpandedId(null);
                }
              }}
              initial={
                prefersReduced
                  ? { opacity: 1 }
                  : {
                      opacity: 0,
                      x: originOffset.x,
                      y: originOffset.y,
                      scale: 0.34,
                      rotate: originOffset.x < -80 ? -3.2 : originOffset.x > 80 ? 3.2 : 0,
                    }
              }
              animate={{ opacity: 1, x: 0, y: 0, scale: 1, rotate: 0 }}
              exit={
                prefersReduced
                  ? { opacity: 0 }
                  : {
                      opacity: 0,
                      x: originOffset.x * 0.65,
                      y: originOffset.y * 0.65,
                      scale: 0.52,
                      transition: { duration: 0.24, ease: [0.32, 0, 0.67, 0] },
                    }
              }
              transition={{ type: 'spring', stiffness: 310, damping: 27, mass: 0.85 }}
              onClick={(e) => e.stopPropagation()}
              style={{ willChange: 'transform, opacity' }}
              className={cn(
                'relative flex max-h-[92svh] w-full max-w-5xl flex-col overflow-hidden rounded-t-[26px] border-2 bg-[#141414] text-[#ECE6D8] shadow-[0_36px_96px_rgba(0,0,0,0.72)] sm:max-h-[89svh] sm:rounded-[26px]',
                activeTone.dossierBorder,
              )}
            >
              {/* Color-matched Domain Header Band with watermark outline word (drag down on mobile to close) */}
              <div
                onPointerDown={(e) => {
                  if (e.pointerType === 'mouse' && window.innerWidth >= 640) return;
                  if ((e.target as HTMLElement).closest('button, a')) return;
                  dragControls.start(e);
                }}
                className={cn(
                  'relative z-20 shrink-0 touch-none border-b px-5 pb-4 pt-3 transition-colors duration-200 sm:touch-auto sm:px-7 sm:pb-5 sm:pt-5',
                  activeDomain.tone === 'orange'
                    ? 'border-[#141414]/15 bg-[#FF4D1F] text-[#141414]'
                    : activeDomain.tone === 'cream'
                      ? 'border-[#141414]/14 bg-[#F6F3EC] text-[#141414]'
                      : 'border-[#ECE6D8]/12 bg-[#1D1D1B] text-[#ECE6D8]',
                )}
              >
                {/* Dedicated clipped watermark layer so SourceChip footnote popover is NEVER clipped */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 overflow-hidden rounded-t-[24px]"
                >
                  <span
                    style={{ WebkitTextStroke: `1.5px ${activeTone.outlineStroke}` }}
                    className="kf-outline-card absolute -bottom-2 right-6 hidden select-none text-[clamp(2.8rem,4.8vw,4.4rem)] leading-none opacity-25 sm:block"
                  >
                    {activeDomain.bgCode}
                  </span>
                </div>

                {/* Mobile sheet grab handle */}
                <div aria-hidden="true" className="relative z-10 mx-auto mb-2.5 h-1 w-10 rounded-full bg-current/30 sm:hidden" />

                <div className="relative z-10 flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={cn(
                        'inline-flex items-center rounded-full px-3 py-1 font-mono-label text-[11.5px] font-semibold tabular-nums',
                        activeDomain.tone === 'black'
                          ? 'bg-[#FF4D1F] text-[#141414]'
                          : 'bg-[#141414] text-[#ECE6D8]',
                      )}
                    >
                      Domain {activeDomain.number} / {String(TEAM_DOMAINS.length).padStart(2, '0')}
                    </span>
                    <SourceChip
                      tone={
                        activeDomain.tone === 'orange'
                          ? 'orange'
                          : activeDomain.tone === 'cream'
                            ? 'paper'
                            : 'dark'
                      }
                      source={activeDomain.source}
                      label={`[p.${activeDomain.epiphanyPage}]`}
                      epiphanyPage={activeDomain.epiphanyPage}
                      note={`${activeDomain.name} domain activity recorded in ${activeDomain.source}.`}
                    />
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopyDomainLink(activeDomain.id)}
                      aria-label={`Copy shareable link to ${activeDomain.name} domain`}
                      className={cn(
                        'inline-flex min-h-[38px] min-w-[38px] items-center justify-center gap-1.5 rounded-full border px-2.5 font-mono-label text-[12px] font-medium transition-colors sm:min-h-[40px] sm:px-3.5',
                        activeDomain.tone === 'black'
                          ? 'border-[#ECE6D8]/25 bg-[#141414] text-[#ECE6D8] hover:border-[#FF4D1F] hover:text-[#FF4D1F]'
                          : 'border-[#141414]/25 bg-[#141414]/8 text-[#141414] hover:bg-[#141414] hover:text-[#ECE6D8]',
                      )}
                    >
                      {copiedId === activeDomain.id ? (
                        <>
                          <Check className="h-4 w-4" strokeWidth={2.2} />
                          <span className="hidden sm:inline">Copied</span>
                        </>
                      ) : (
                        <>
                          <Link2 className="h-4 w-4" strokeWidth={2} />
                          <span className="hidden sm:inline">Copy link</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setExpandedId(null)}
                      aria-label={`Close ${activeDomain.name} details`}
                      className={cn(
                        'inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3 font-mono-label text-[12px] font-semibold transition-colors sm:min-h-[40px] sm:px-3.5',
                        activeDomain.tone === 'black'
                          ? 'bg-[#ECE6D8] text-[#141414] hover:bg-[#FF4D1F]'
                          : 'bg-[#141414] text-[#ECE6D8] hover:bg-[#2A2A28]',
                      )}
                    >
                      <span>Close</span>
                      <X className="h-4 w-4" strokeWidth={2.2} />
                    </button>
                  </div>
                </div>

                <div className="relative z-10 mt-2.5">
                  <h3
                    id={`domain-modal-title-${activeDomain.id}`}
                    className="font-kf text-[clamp(1.6rem,3.6vw,2.7rem)] leading-[0.95]"
                  >
                    <motion.span
                      key={activeDomain.id}
                      initial={prefersReduced ? false : { opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.28, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
                      className="inline-block"
                    >
                      {activeDomain.name}
                    </motion.span>
                  </h3>
                  <p className={cn('mt-1 text-[13.5px] font-medium', activeTone.muted)}>
                    {activeDomain.tagline}
                  </p>
                </div>
              </div>

              {/* Scrollable Popup Body with crisp directional slide when flipping domains */}
              <div className="overlay-scroll flex-1 overflow-y-auto px-5 pb-7 pt-5 sm:px-7 sm:pb-8 sm:pt-6">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={activeDomain.id}
                  initial={prefersReduced ? { opacity: 1 } : { opacity: 0, x: slideDir * 30 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={prefersReduced ? { opacity: 0 } : { opacity: 0, x: slideDir * -22 }}
                  transition={{ duration: prefersReduced ? 0.01 : 0.22, ease: [0.22, 1, 0.36, 1] }}
                >
              {/* Dossier Body: Team Photo + Description + Head & Deputy Head */}
              <div className="grid gap-7 lg:grid-cols-12 lg:items-start lg:gap-8">
                {/* Left: Zoomable Team Photo with crisp shutter unclip + Domain Description */}
                <div className="lg:col-span-6">
                  <figure>
                    <motion.button
                      type="button"
                      onClick={() => setLightboxOpen(true)}
                      aria-label={`Zoom ${activeDomain.name} team photo`}
                      initial={
                        prefersReduced
                          ? false
                          : { clipPath: 'inset(14% 0% 0% 0% round 14px)', scale: 1.04, opacity: 0.8 }
                      }
                      animate={{ clipPath: 'inset(0% 0% 0% 0% round 14px)', scale: 1, opacity: 1 }}
                      transition={{ duration: prefersReduced ? 0.01 : 0.42, delay: 0.09, ease: [0.22, 1, 0.36, 1] }}
                      className="group relative block aspect-[16/10] w-full overflow-hidden rounded-[14px] bg-[#242422] text-left ring-1 ring-[#ECE6D8]/12 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4D1F]"
                    >
                      <img
                        src={activeDomain.teamPhoto}
                        alt={activeDomain.teamPhotoAlt}
                        width={960}
                        height={600}
                        decoding="async"
                        className={cn(
                          'h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]',
                          activeDomain.teamPhotoPosition,
                        )}
                      />
                      <span className="pointer-events-none absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-[#141414]/92 px-3 py-1.5 font-mono-label text-[11.5px] font-medium text-[#ECE6D8] ring-1 ring-[#ECE6D8]/22">
                        <ZoomIn className="h-3.5 w-3.5 text-[#FF4D1F]" aria-hidden="true" />
                        <span>Tap to zoom</span>
                      </span>
                    </motion.button>
                    <figcaption className="mt-3 flex flex-wrap items-center justify-between gap-2 font-mono-label text-[12.5px] text-[#A7A194]">
                      <span>{activeDomain.teamPhotoCaption}</span>
                      <Link
                        to={`/epiphany?page=${activeDomain.epiphanyPage}`}
                        className="inline-flex items-center gap-1 text-[#FF4D1F] underline decoration-[#FF4D1F]/60 underline-offset-4 transition-colors hover:text-[#ECE6D8]"
                      >
                        <span>View p.{activeDomain.epiphanyPage}</span>
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </figcaption>
                  </figure>

                  <div className="mt-6">
                    <p className="font-mono-label text-[12px] font-medium uppercase tracking-[0.04em] text-[#FF4D1F]">
                      About this domain
                    </p>
                    <p className="mt-2 max-w-[56ch] text-[15.5px] leading-relaxed text-[#ECE6D8]/90">
                      {activeDomain.description}
                    </p>

                    <div className="mt-4 flex flex-wrap gap-2">
                      {activeDomain.tags.map((tag) => (
                        <span
                          key={tag}
                          className="kf-tag border-[#ECE6D8]/25 text-[#ECE6D8]/85"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right: Domain Head & Deputy Head (or Editorial / Social Desk) */}
                <div className="lg:col-span-6">
                  <p className="mb-3 font-mono-label text-[12px] font-medium uppercase tracking-[0.04em] text-[#A7A194]">
                    {activeDomain.deputyHead
                      ? 'Domain head & deputy head'
                      : activeDomain.additionalMembers?.length
                        ? 'Magazine head & editorial team'
                        : 'Domain head & public desk'}
                  </p>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <LeaderMiniCard
                      label={activeDomain.id === 'editorial' ? 'Magazine Head' : 'Domain Head'}
                      person={activeDomain.head}
                      horizontal={Boolean(
                        activeDomain.additionalMembers && activeDomain.additionalMembers.length === 2,
                      )}
                    />

                    {activeDomain.deputyHead && (
                      <LeaderMiniCard label="Deputy Head" person={activeDomain.deputyHead} />
                    )}

                    {activeDomain.additionalMembers?.map((member) => (
                      <LeaderMiniCard
                        key={member.name}
                        label="Editorial Team"
                        person={member}
                      />
                    ))}

                    {activeDomain.deskLink && (
                      <article className="flex flex-col justify-between rounded-[14px] bg-[#1D1D1B] p-5 text-[#ECE6D8] ring-1 ring-[#ECE6D8]/12">
                        <div>
                          <span className="font-mono-label text-[11.5px] font-medium uppercase tracking-[0.04em] text-[#FF4D1F]">
                            Public Archive
                          </span>
                          <h4 className="mt-2 font-kf text-[22px] leading-[1.02] text-[#ECE6D8]">
                            {activeDomain.deskLink.label}
                          </h4>
                          <p className="mt-3 text-[14px] leading-relaxed text-[#A7A194]">
                            {activeDomain.deskLink.detail}
                          </p>
                        </div>

                        <a
                          href={activeDomain.deskLink.url}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-6 inline-flex min-h-[44px] w-fit items-center gap-2 rounded-full bg-[#FF4D1F] px-5 text-[14px] font-semibold text-[#141414] transition-colors hover:bg-[#E63E12]"
                        >
                          <span>Open Instagram</span>
                          <ArrowUpRight className="h-4 w-4" strokeWidth={2.2} />
                        </a>
                      </article>
                    )}
                  </div>
                </div>
              </div>

              {/* Events Conducted — clickable links directly to each event/story page */}
              {activeDomain.events.length > 0 && (
                <div className="mt-8 border-t border-[#ECE6D8]/15 pt-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-mono-label text-[12px] font-medium uppercase tracking-[0.04em] text-[#FF4D1F]">
                      {activeDomain.id === 'editorial'
                        ? 'Events & publications'
                        : 'Events conducted'}
                    </p>
                    <span className="font-mono-label text-[12px] text-[#A7A194]">
                      {String(activeDomain.events.length).padStart(2, '0')} linked{' '}
                      {activeDomain.events.length === 1 ? 'page' : 'pages'} · Click to open
                    </span>
                  </div>

                  <ul
                    className={cn(
                      'mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2',
                      activeDomain.events.length === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3',
                    )}
                  >
                    {activeDomain.events.map((event, idx) => (
                      <motion.li
                        key={`${activeDomain.id}-${event.route}-${event.title}`}
                        initial={prefersReduced ? false : { opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          duration: prefersReduced ? 0.01 : 0.3,
                          delay: prefersReduced ? 0 : 0.14 + idx * 0.045,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                      >
                        <Link
                          to={event.route}
                          className="group flex h-full min-h-[76px] items-center justify-between gap-4 rounded-[14px] border border-[#ECE6D8]/15 bg-[#1D1D1B] px-4 py-3.5 text-[#ECE6D8] transition-colors duration-200 hover:border-[#FF4D1F] hover:bg-[#242422] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4D1F]"
                        >
                          <div className="min-w-0">
                            <p className="font-mono-label text-[11.5px] font-medium text-[#FF4D1F]">
                              {event.date}
                            </p>
                            <p className="mt-1 font-kf text-[15px] leading-[1.1] text-[#ECE6D8] group-hover:text-white">
                              {event.title}
                            </p>
                          </div>

                          <span
                            aria-hidden="true"
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#ECE6D8]/22 bg-[#141414] text-[#ECE6D8] transition-colors duration-200 group-hover:border-[#FF4D1F] group-hover:bg-[#FF4D1F] group-hover:text-[#141414]"
                          >
                            <ArrowUpRight className="h-4 w-4" strokeWidth={2.2} />
                          </span>
                        </Link>
                      </motion.li>
                    ))}
                  </ul>
                </div>
              )}
                </motion.div>
              </AnimatePresence>
              </div>

              {/* Sticky Lookbook Footer: Prev / Auto-play / 01-08 dots / Next */}
              <div className="relative flex shrink-0 items-center justify-between gap-2 border-t border-[#ECE6D8]/12 bg-[#1A1A18] px-4 py-3 sm:px-7">
                {tourActive && expandedId && (
                  <motion.div
                    key={`modal-bar-${activeDomain.id}-${tourTick}`}
                    aria-hidden="true"
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: TOUR_INTERVAL_MS / 1000, ease: 'linear' }}
                    style={{ transformOrigin: '0% 50%' }}
                    className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-[#FF4D1F]"
                  />
                )}
                <button
                  type="button"
                  onClick={() => jumpToDomainInModal(activeIndex - 1)}
                  aria-label="Previous domain"
                  className="btn-press inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#ECE6D8]/20 px-3 font-mono-label text-[11.5px] font-medium text-[#ECE6D8] transition-colors hover:border-[#FF4D1F] hover:text-[#FF4D1F]"
                >
                  <ChevronLeft className="h-4 w-4" strokeWidth={2.2} />
                  <span className="hidden sm:inline">Prev</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setAutoTourPlaying((p) => !p);
                      setTourTick((t) => t + 1);
                    }}
                    aria-label={autoTourPlaying ? 'Pause automatic domain tour' : 'Play automatic domain tour'}
                    className="inline-flex h-[32px] w-[32px] shrink-0 items-center justify-center rounded-full border border-[#ECE6D8]/22 text-[#ECE6D8] transition-colors hover:border-[#FF4D1F] hover:text-[#FF4D1F]"
                  >
                    {autoTourPlaying ? (
                      <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </button>

                  <div className="flex items-center gap-1.5" role="tablist" aria-label="Switch domain">
                    {TEAM_DOMAINS.map((d, i) => {
                      const current = i === activeIndex;
                      return (
                        <button
                          key={d.id}
                          type="button"
                          role="tab"
                          aria-selected={current}
                          aria-label={`View ${d.name} domain`}
                          onClick={() => jumpToDomainInModal(i)}
                          className={cn(
                            'h-2 rounded-full transition-all duration-200',
                            current
                              ? 'w-6 bg-[#FF4D1F]'
                              : 'w-2 bg-[#ECE6D8]/28 hover:bg-[#ECE6D8]/60',
                          )}
                        />
                      );
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => jumpToDomainInModal(activeIndex + 1)}
                  aria-label="Next domain"
                  className="btn-press inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#ECE6D8] px-3.5 font-mono-label text-[11.5px] font-semibold text-[#141414] transition-colors hover:bg-[#FF4D1F]"
                >
                  <span className="hidden sm:inline">Next</span>
                  <ChevronRight className="h-4 w-4" strokeWidth={2.2} />
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Team Photo Zoom Lightbox */}
      <AnimatePresence>
        {lightboxOpen && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={`${activeDomain.name} team photograph`}
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0 }}
            transition={{ duration: prefersReduced ? 0.01 : 0.2 }}
            onClick={() => setLightboxOpen(false)}
            className="fixed inset-0 z-[60] flex items-center justify-center bg-[#141414]/96 p-4 sm:p-8"
          >
            <motion.div
              initial={prefersReduced ? { scale: 1 } : { scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={prefersReduced ? { opacity: 0 } : { scale: 0.97, opacity: 0 }}
              transition={{ duration: prefersReduced ? 0.01 : 0.24, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[92svh] w-full max-w-5xl flex-col overflow-hidden rounded-[20px] border border-[#ECE6D8]/20 bg-[#1B1B19] text-[#ECE6D8] shadow-[0_32px_80px_rgba(0,0,0,0.75)]"
            >
              <div className="flex items-center justify-between gap-4 border-b border-[#ECE6D8]/12 px-5 py-3.5">
                <div className="min-w-0">
                  <p className="font-mono-label text-[11.5px] text-[#FF4D1F]">
                    {activeDomain.number} · {activeDomain.name}
                  </p>
                  <p className="truncate text-[14px] text-[#ECE6D8]">
                    {activeDomain.teamPhotoCaption}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setLightboxOpen(false)}
                  aria-label="Close zoomed team photo"
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#ECE6D8]/25 bg-[#141414] text-[#ECE6D8] transition-colors hover:border-[#FF4D1F] hover:bg-[#FF4D1F] hover:text-[#141414]"
                >
                  <X className="h-4 w-4" strokeWidth={2.2} />
                </button>
              </div>

              <div className="flex items-center justify-center overflow-auto bg-[#0F0F0E] p-3 sm:p-5">
                <img
                  src={activeDomain.teamPhoto}
                  alt={activeDomain.teamPhotoAlt}
                  decoding="async"
                  className="max-h-[72svh] w-auto rounded-[10px] object-contain"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#ECE6D8]/12 px-5 py-3 font-mono-label text-[12px] text-[#A7A194]">
                <span>{activeDomain.source}</span>
                <Link
                  to={`/epiphany?page=${activeDomain.epiphanyPage}`}
                  onClick={() => setLightboxOpen(false)}
                  className="inline-flex items-center gap-1 text-[#FF4D1F] underline decoration-[#FF4D1F]/60 underline-offset-4 hover:text-[#ECE6D8]"
                >
                  <span>Open Epiphany p.{activeDomain.epiphanyPage}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
