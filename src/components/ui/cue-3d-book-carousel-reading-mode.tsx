/**
 * 3D Book Carousel Reading Mode (Cue cue074 physics, adapted for TCET-EWT Epiphany)
 * - Exact silky Cue two-phase rise-and-swing CSS 3D physics + momentum drag + smoothstep easing
 * - Frame-rate independent RAF loop with cached DOM refs (zero querySelector in RAF, locked 60/120fps)
 * - Zero layout shift: fixed stage height, GPU-only transforms, full multi-issue reading directly ON the open book
 * - Double-sided 3D leaf-turn animation across every printed page + crisp full-screen reading modal
 * - Zero extra dependencies. Pure CSS 3D transforms + RAF loop + lucide-react.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export interface BookChapterLink {
  label: string;
  page: number;
}

export interface Book {
  id?: string;
  title: string;
  volume?: string;
  year?: string;
  theme?: string;
  note?: string;
  badge?: string;
  pages?: number;
  /** URL template with `{nn}` zero-padded page token, e.g. `/epiphany/pages/page-{nn}.webp` */
  pagesTemplate?: string;
  pdfSizeMB?: number | null;
  pdfUrl?: string;
  editor?: string;
  color: string;
  accentColor?: string;
  textColor: string;
  spineW: number;
  h: number;
  rotZ?: number;
  img?: string;
  insideImg?: string;
  insideEyebrow?: string;
  chapters?: BookChapterLink[];
  isMain?: boolean;
}

export interface ShelfJumpRequest {
  key: number;
  bookId: string;
  page: number;
}

export interface BookCarousel3DProps {
  books?: Book[];
  initialIndex?: number;
  eyebrow?: string;
  heading?: string;
  subcopy?: string;
  jumpRequest?: ShelfJumpRequest | null;
  archiveFooter?: React.ReactNode;
  onOpenBook?: (index: number, book: Book) => void;
  className?: string;
}

const DEFAULT_BOOKS: Book[] = [
  {
    id: 'archive-2020-21',
    volume: '2020-21',
    title: 'Epiphany 2020-21',
    year: '2020-21',
    theme: 'The Turning Point',
    note: "Annual magazine AY 2020-21: 50 scanned pages themed \"The Turning Point\", opening with the Dean's Message by Dr. Lochan Jolly. Full PDF also lives on the TCET website.",
    badge: 'Archive · 2020-21',
    pages: 50,
    pagesTemplate: '/epiphany/archive/2020-21/page-{nn}.webp',
    pdfSizeMB: null,
    pdfUrl: 'https://www.tcetmumbai.in/E-Magazines/EPIPHANY%20EWT%202021.pdf',
    color: '#171C23',
    accentColor: '#F2C94C',
    textColor: '#F7EFE2',
    spineW: 44,
    h: 452,
    rotZ: -3.0,
    img: '/images/epiphany_2020_21_cover.webp',
    insideImg: '/epiphany/archive/2020-21/page-02.webp',
    insideEyebrow: 'Archive Issue · 2020-21',
  },
  {
    id: 'archive-2-1',
    volume: '2.1',
    title: 'Epiphany Vol. 2.1',
    year: 'Nov 2021',
    theme: 'A Whisper to a Roar',
    note: 'Volume 2, Issue 2.1 (November 2021): 54 scanned pages themed "A Whisper to a Roar", opening with About TCET-EWT.',
    badge: 'Archive · 2021-22',
    pages: 54,
    pagesTemplate: '/epiphany/archive/2-1/page-{nn}.webp',
    pdfSizeMB: null,
    pdfUrl: '',
    color: '#2C698D',
    accentColor: '#B8E0F6',
    textColor: '#F7EFE2',
    spineW: 46,
    h: 462,
    rotZ: 1.6,
    img: '/images/epiphany_2_1_cover.webp',
    insideImg: '/epiphany/archive/2-1/page-02.webp',
    insideEyebrow: 'Archive Issue · Nov 2021',
  },
  {
    id: 'archive-2022-23',
    volume: 'Ed. IV',
    title: 'Epiphany Edition IV',
    year: '2022-23',
    theme: 'Edition IV · Volume II',
    note: 'Annual magazine AY 2022-23 (Edition IV, Volume II): 56 scanned pages opening with About TCET-EWT.',
    badge: 'Archive · 2022-23',
    pages: 56,
    pagesTemplate: '/epiphany/archive/2022-23/page-{nn}.webp',
    pdfSizeMB: null,
    pdfUrl: '',
    color: '#C2521F',
    accentColor: '#F8D57E',
    textColor: '#F7EFE2',
    spineW: 48,
    h: 458,
    rotZ: -1.8,
    img: '/images/epiphany_2022_23_cover.webp',
    insideImg: '/epiphany/archive/2022-23/page-02.webp',
    insideEyebrow: 'Archive Issue · 2022-23',
  },
  {
    id: 'archive-1',
    volume: '7.1',
    title: 'Epiphany Vol. 7.1',
    year: '2025-26',
    theme: 'Turning Learning into Hope, and Hope into Action',
    note: 'First 2025-26 issue: 57 pages of essays, poems, interviews, events, and the EWT team.',
    badge: 'Archive · 2025-26',
    pages: 57,
    pagesTemplate: '/epiphany/archive/7-1/page-{nn}.webp',
    pdfSizeMB: 12.0,
    pdfUrl: '/epiphany/EWT_Epiphany_Vol7.1_web.pdf',
    color: '#2A231E',
    accentColor: '#DCB155',
    textColor: '#F7EFE2',
    spineW: 52,
    h: 468,
    rotZ: 2.0,
    img: '/images/epiphany_7_1_cover.webp',
    insideImg: '/epiphany/archive/7-1/page-02.webp',
    insideEyebrow: 'Archive Issue · 2025-26',
  },
  {
    id: 'archive-0',
    volume: '7.2',
    title: 'Epiphany Vol. 7.2',
    year: '2025-26',
    theme: 'Turning Learning into Hope, and Hope into Action',
    note: 'Second 2025-26 issue: 33 pages of articles, poems, event logs, meet the team, and the closing note.',
    badge: 'Archive · 2025-26',
    pages: 33,
    pagesTemplate: '/epiphany/archive/7-2/page-{nn}.webp',
    pdfSizeMB: 9.7,
    pdfUrl: '/epiphany/EWT_Epiphany_Vol7.2_web.pdf',
    color: '#151920',
    accentColor: '#F26B45',
    textColor: '#F7EFE2',
    spineW: 38,
    h: 454,
    rotZ: -1.4,
    img: '/images/epiphany_7_2_cover.webp',
    insideImg: '/epiphany/archive/7-2/page-02.webp',
    insideEyebrow: 'Archive Issue · 2025-26',
  },
  {
    id: 'current',
    volume: '8.1',
    title: 'Epiphany Vol. 8.1',
    year: '2026-27',
    theme: 'Education Today, Empowerment Tomorrow',
    note: 'Latest 50-page printed edition featuring weekend schools, Karnival, Pen & Pixel, and 16 core leaders.',
    badge: 'Current Issue · 2026-27',
    pages: 50,
    pagesTemplate: '/epiphany/pages/page-{nn}.webp',
    pdfSizeMB: 13.7,
    pdfUrl: '/EWT_Epiphany_8.1_web.pdf',
    editor: 'Bhumi Sodagara',
    color: '#556852',
    accentColor: '#DCB155',
    textColor: '#F7EFE2',
    spineW: 48,
    h: 482,
    isMain: true,
    img: '/images/epiphany_cover.webp',
    insideImg: '/epiphany/pages/page-02.webp',
    insideEyebrow: 'Current Issue · 2026-27',
  },
];

const DESKTOP_OPEN_W = 340;
const DESKTOP_GAP = 46;
const FLIP_DURATION_MS = 480;

const COUNT_WORDS = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'];

function formatVolumeLabel(book: Book): string {
  if (!book.volume) return book.title;
  if (/^(Ed\.|Edition|\d{4}-\d{2})/i.test(book.volume)) return book.volume;
  return `Vol. ${book.volume}`;
}

function isExternalUrl(url: string | undefined): boolean {
  return Boolean(url && /^https?:\/\//i.test(url));
}

const smoothstep = (t: number) => {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
};

/** Frame-rate independent exponential smoothing matched to original 60fps Cue lerp factors */
const damp = (current: number, target: number, factorAt60: number, dtSec: number) => {
  const alpha = 1 - Math.pow(1 - factorAt60, Math.min(dtSec * 60, 4));
  return current + (target - current) * alpha;
};

function pageUrl(template: string | undefined, pageNum: number): string | null {
  if (!template) return null;
  return template.replace('{nn}', String(pageNum).padStart(2, '0'));
}

function getSpreadCount(totalPages: number): number {
  if (totalPages <= 1) return 1;
  return Math.ceil((totalPages - 1) / 2);
}

function getSpreadPages(spreadIdx: number, totalPages: number): [number | null, number | null] {
  const left = 2 + spreadIdx * 2;
  const right = left + 1;
  return [left <= totalPages ? left : null, right <= totalPages ? right : null];
}

function pageToSpreadIdx(page: number, totalPages: number): number {
  if (page <= 2) return 0;
  const maxSpread = Math.max(0, getSpreadCount(totalPages) - 1);
  return Math.max(0, Math.min(maxSpread, Math.floor((page - 2) / 2)));
}

interface FlipAnim {
  dir: 'next' | 'prev';
  fromSpread: number;
  toSpread: number;
}

interface CachedBookNodes {
  wrapper: HTMLDivElement | null;
  inner: HTMLDivElement | null;
  hinge: HTMLDivElement | null;
  front: HTMLDivElement | null;
  inside: HTMLDivElement | null;
  back: HTMLDivElement | null;
  page: HTMLDivElement | null;
  spine: HTMLDivElement | null;
  pRight: HTMLDivElement | null;
  pTop: HTMLDivElement | null;
  pBot: HTMLDivElement | null;
  shadow: HTMLDivElement | null;
}

interface PageSurfaceProps {
  book: Book;
  pageNum: number | null;
  side: 'left' | 'right';
  onClose?: () => void;
  compact?: boolean;
}

function PageSurface({ book, pageNum, side, onClose, compact = false }: PageSurfaceProps) {
  const total = book.pages ?? 0;
  const url = pageNum ? pageUrl(book.pagesTemplate, pageNum) : null;
  const accent = book.accentColor ?? '#F26B45';

  if (pageNum && url) {
    return (
      <div
        className={cn(
          'relative flex h-full w-full items-center justify-center overflow-hidden bg-[#FDFBF7]',
          side === 'left' ? 'rounded-l-[3px]' : 'rounded-r-[3px]',
        )}
      >
        <img
          src={url}
          alt={`${book.title} page ${pageNum} of ${total}`}
          draggable={false}
          decoding="async"
          className="h-full w-full select-none object-contain"
        />
        {/* Crisp binding gutter shadow via pure box-shadow (zero CSS gradients) */}
        <div
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute inset-y-0 w-5',
            side === 'left'
              ? 'right-0 shadow-[inset_-12px_0_16px_rgba(31,11,8,0.12)]'
              : 'left-0 shadow-[inset_12px_0_16px_rgba(31,11,8,0.12)]',
          )}
        />
        {!compact && (
          <span
            className={cn(
              'pointer-events-none absolute bottom-2 rounded-full bg-cream/92 px-2 py-0.5 font-mono-label text-[10px] text-ink-2 tabular-nums',
              side === 'left' ? 'left-2.5' : 'right-2.5',
            )}
          >
            {pageNum}
          </span>
        )}
      </div>
    );
  }

  return (
    <div
      className={cn(
        'relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-[#F5EFE6] p-5 text-center',
        side === 'left' ? 'rounded-l-[3px]' : 'rounded-r-[3px]',
      )}
    >
      <span
        className="inline-block h-[2px] w-7 rounded-full"
        style={{ backgroundColor: accent }}
        aria-hidden="true"
      />
      <p className="mt-3 font-mono-label text-[10px] uppercase tracking-[0.14em] text-ink-2">
        End of issue
      </p>
      <h3 className="mt-1.5 font-album text-[18px] font-medium leading-tight text-espresso">
        {book.title}
      </h3>
      {book.editor && (
        <p className="mt-1 font-mono-label text-[10px] text-ink-2">Ed. {book.editor}</p>
      )}
      {!compact && (
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {book.pdfUrl && (
            <a
              href={book.pdfUrl}
              download={!isExternalUrl(book.pdfUrl)}
              target={isExternalUrl(book.pdfUrl) ? '_blank' : undefined}
              rel="noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="btn-press inline-flex min-h-[34px] items-center gap-1.5 rounded-full bg-espresso px-3.5 font-mono-label text-[11px] text-cream hover:bg-coral hover:text-espresso"
            >
              {isExternalUrl(book.pdfUrl) ? (
                <ExternalLink aria-hidden="true" className="h-3 w-3" />
              ) : (
                <Download aria-hidden="true" className="h-3 w-3" />
              )}
              <span>{isExternalUrl(book.pdfUrl) ? 'TCET PDF' : 'PDF'}</span>
            </a>
          )}
          {onClose && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onClose();
              }}
              className="btn-press inline-flex min-h-[34px] items-center rounded-full border border-espresso/20 bg-cream px-3.5 font-mono-label text-[11px] text-espresso hover:bg-oat"
            >
              Shelf
            </button>
          )}
        </div>
      )}
    </div>
  );
}

interface MobileFlipAnim {
  dir: 'next' | 'prev';
  fromPage: number;
  toPage: number;
}

interface MobileSinglePageReaderProps {
  book: Book;
  page: number;
  flip: MobileFlipAnim | null;
  flipPhase: 'ready' | 'active';
  onPrev: () => void;
  onNext: () => void;
  onClose: () => void;
  dark?: boolean;
}

/** Crisp single-page 3D leaf-turn reader built specifically for phone viewports (no duplicate spread). */
function MobileSinglePageReader({
  book,
  page,
  flip,
  flipPhase,
  onPrev,
  onNext,
  onClose,
  dark = false,
}: MobileSinglePageReaderProps) {
  const total = book.pages ?? 1;
  const swipeRef = useRef<{ x: number; y: number } | null>(null);
  const canPrev = page > 1;
  const canNext = page < total;

  // Base static page revealed underneath the turning leaf
  const basePage = flip ? (flip.dir === 'next' ? flip.toPage : flip.fromPage) : page;
  // Moving leaf page turning over the spine
  const leafPage = flip ? (flip.dir === 'next' ? flip.fromPage : flip.toPage) : page;

  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button, a')) return;
    swipeRef.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e: React.PointerEvent) => {
    if (!swipeRef.current) return;
    const dx = e.clientX - swipeRef.current.x;
    const dy = e.clientY - swipeRef.current.y;
    swipeRef.current = null;
    if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0 && canNext) onNext();
      else if (dx > 0 && canPrev) onPrev();
    }
  };

  return (
    <div
      className="flex h-full w-full items-center justify-center px-3"
      style={{ perspective: '1400px', touchAction: 'pan-y' }}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
    >
      <div
        className={cn(
          'relative aspect-[849/1200] h-full max-w-full rounded-[6px]',
          dark
            ? 'shadow-[0_24px_60px_rgba(0,0,0,0.6)]'
            : 'shadow-[0_18px_44px_rgba(31,11,8,0.28)]',
        )}
        style={{
          backgroundColor: book.color,
          padding: '4px 5px 5px 8px',
          transformStyle: 'preserve-3d',
        }}
      >
        {/* Subtle stacked page edge thickness on the right */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-[3px] top-[5px] bottom-[5px] w-[4px] rounded-r-[3px] bg-[#EFE8DB] shadow-[1px_0_0_rgba(31,11,8,0.18)]"
        />

        {/* Underlying crisp readable page */}
        <div className="relative h-full w-full overflow-hidden rounded-[3px] bg-[#FDFBF7]">
          <PageSurface book={book} pageNum={basePage} side="right" onClose={onClose} />

          {/* Invisible tap zones for effortless one-hand mobile reading */}
          <button
            type="button"
            onClick={onPrev}
            disabled={!canPrev}
            aria-label="Previous page"
            className="absolute inset-y-0 left-0 z-[10] w-[28%] cursor-w-resize focus:outline-none disabled:cursor-default"
          />
          <button
            type="button"
            onClick={onNext}
            disabled={!canNext}
            aria-label="Next page"
            className="absolute inset-y-0 right-0 z-[10] w-[28%] cursor-e-resize focus:outline-none disabled:cursor-default"
          />
        </div>

        {/* Real 3D turning leaf on top */}
        {flip && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-[4px] bottom-[5px] left-[8px] right-[5px] z-[20] origin-left"
            style={{
              transformStyle: 'preserve-3d',
              transition: `transform ${FLIP_DURATION_MS}ms cubic-bezier(0.24, 0.78, 0.22, 1), opacity ${FLIP_DURATION_MS}ms ease`,
              transform:
                flip.dir === 'next'
                  ? flipPhase === 'active'
                    ? 'rotateY(-112deg) translateZ(4px)'
                    : 'rotateY(0deg) translateZ(4px)'
                  : flipPhase === 'active'
                    ? 'rotateY(0deg) translateZ(4px)'
                    : 'rotateY(-112deg) translateZ(4px)',
              opacity:
                flip.dir === 'next'
                  ? flipPhase === 'active'
                    ? 0.08
                    : 1
                  : flipPhase === 'active'
                    ? 1
                    : 0.08,
            }}
          >
            <div
              className="absolute inset-0 overflow-hidden rounded-[3px] bg-[#FDFBF7] shadow-[10px_0_28px_rgba(20,10,6,0.34)]"
              style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}
            >
              <PageSurface book={book} pageNum={leafPage} side="right" compact />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

interface FullscreenSpreadProps {
  book: Book;
  spreadIdx: number;
  mobilePage: number;
  isNarrow: boolean;
  flipAnim: FlipAnim | null;
  mobileFlip: MobileFlipAnim | null;
  flipPhase: 'ready' | 'active';
  onPrev: () => void;
  onNext: () => void;
  onClose: () => void;
}

function FullscreenSpread({
  book,
  spreadIdx,
  mobilePage,
  isNarrow,
  flipAnim,
  mobileFlip,
  flipPhase,
  onPrev,
  onNext,
  onClose,
}: FullscreenSpreadProps) {
  const total = book.pages ?? 1;
  const spreadCount = getSpreadCount(total);
  const swipeRef = useRef<{ x: number; y: number } | null>(null);

  const [displayLeft, displayRight] = useMemo(() => {
    if (!flipAnim) return getSpreadPages(spreadIdx, total);
    const [fromL, fromR] = getSpreadPages(flipAnim.fromSpread, total);
    const [toL, toR] = getSpreadPages(flipAnim.toSpread, total);
    return flipAnim.dir === 'next' ? [fromL, toR] : [toL, fromR];
  }, [flipAnim, spreadIdx, total]);

  const flipFrontPage = useMemo(() => {
    if (!flipAnim) return null;
    const [fromL, fromR] = getSpreadPages(flipAnim.fromSpread, total);
    return flipAnim.dir === 'next' ? fromR : fromL;
  }, [flipAnim, total]);

  const flipBackPage = useMemo(() => {
    if (!flipAnim) return null;
    const [toL, toR] = getSpreadPages(flipAnim.toSpread, total);
    return flipAnim.dir === 'next' ? toL : toR;
  }, [flipAnim, total]);

  const canPrev = isNarrow ? mobilePage > 1 : spreadIdx > 0;
  const canNext = isNarrow ? mobilePage < total : spreadIdx < spreadCount - 1;

  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button, a')) return;
    swipeRef.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e: React.PointerEvent) => {
    if (!swipeRef.current) return;
    const dx = e.clientX - swipeRef.current.x;
    const dy = e.clientY - swipeRef.current.y;
    swipeRef.current = null;
    if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0 && canNext) onNext();
      else if (dx > 0 && canPrev) onPrev();
    }
  };

  if (isNarrow) {
    return (
      <MobileSinglePageReader
        book={book}
        page={mobilePage}
        flip={mobileFlip}
        flipPhase={flipPhase}
        onPrev={onPrev}
        onNext={onNext}
        onClose={onClose}
        dark
      />
    );
  }

  return (
    <div
      className="relative mx-auto flex h-full w-full items-center justify-center px-14 sm:px-20"
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
    >
      <button
        type="button"
        onClick={onPrev}
        disabled={!canPrev}
        aria-label="Previous spread"
        className="btn-press absolute left-4 top-1/2 z-[40] flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-cream/20 bg-[#1B100B] text-cream hover:bg-coral hover:text-espresso disabled:opacity-25"
      >
        <ChevronLeft aria-hidden="true" className="h-5 w-5" />
      </button>

      <button
        type="button"
        onClick={onNext}
        disabled={!canNext}
        aria-label="Next spread"
        className="btn-press absolute right-4 top-1/2 z-[40] flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-cream/20 bg-[#1B100B] text-cream hover:bg-coral hover:text-espresso disabled:opacity-25"
      >
        <ChevronRight aria-hidden="true" className="h-5 w-5" />
      </button>

      <div
        className="relative flex h-full aspect-[1.42/1] max-w-full items-stretch rounded-[10px] p-2"
        style={{
          backgroundColor: book.color,
          boxShadow:
            '0 32px 76px rgba(0, 0, 0, 0.56), inset 0 0 0 1px rgba(255,255,255,0.14)',
        }}
      >
        <div className="cue-spread relative grid h-full w-full grid-cols-2 rounded-[4px] bg-[#FDFBF7]">
          <div className="relative h-full w-full overflow-hidden rounded-l-[4px]">
            <PageSurface book={book} pageNum={displayLeft} side="left" onClose={onClose} />
            {canPrev && (
              <button
                type="button"
                onClick={onPrev}
                aria-label="Turn to previous spread"
                className="absolute inset-0 cursor-w-resize focus:outline-none"
              />
            )}
          </div>
          <div className="relative h-full w-full overflow-hidden rounded-r-[4px]">
            <PageSurface book={book} pageNum={displayRight} side="right" onClose={onClose} />
            {canNext && (
              <button
                type="button"
                onClick={onNext}
                aria-label="Turn to next spread"
                className="absolute inset-0 cursor-e-resize focus:outline-none"
              />
            )}
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-1/2 z-[15] w-[1px] -translate-x-1/2 bg-espresso/20"
          />

          {flipAnim && (
            <div
              aria-hidden="true"
              className={cn(
                'cue-flip-sheet pointer-events-none absolute inset-y-0 z-[25] w-1/2',
                flipAnim.dir === 'next' ? 'left-1/2 origin-left' : 'left-0 origin-right',
              )}
              style={{
                transform:
                  flipAnim.dir === 'next'
                    ? flipPhase === 'active'
                      ? 'rotateY(-180deg)'
                      : 'rotateY(0deg)'
                    : flipPhase === 'active'
                      ? 'rotateY(180deg)'
                      : 'rotateY(0deg)',
              }}
            >
              <div className="cue-flip-face absolute inset-0 overflow-hidden shadow-[0_14px_30px_rgba(31,11,8,0.28)]">
                <PageSurface
                  book={book}
                  pageNum={flipFrontPage}
                  side={flipAnim.dir === 'next' ? 'right' : 'left'}
                />
              </div>
              <div className="cue-flip-face cue-flip-back absolute inset-0 overflow-hidden shadow-[0_14px_30px_rgba(31,11,8,0.28)]">
                <PageSurface
                  book={book}
                  pageNum={flipBackPage}
                  side={flipAnim.dir === 'next' ? 'left' : 'right'}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function BookCarousel3D({
  books = DEFAULT_BOOKS,
  initialIndex = 5,
  eyebrow = 'Epiphany Archive Shelf',
  heading,
  subcopy = 'Drag the shelf, use arrows, or click a cover to lift it cleanly off the plinth and read every printed page.',
  jumpRequest = null,
  archiveFooter,
  onOpenBook,
  className,
}: BookCarousel3DProps) {
  const safeInitial = Math.max(0, Math.min(books.length - 1, initialIndex));
  const resolvedHeading =
    heading ??
    `${COUNT_WORDS[books.length] ?? books.length} ${books.length === 1 ? 'issue' : 'issues'}. Pick one off the shelf.`;
  const stageRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const headerTitleRef = useRef<HTMLSpanElement>(null);
  const bookNodesRef = useRef<Array<CachedBookNodes>>([]);
  const rafRef = useRef<number | null>(null);
  const flipTimerRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number>(0);
  const activeIdxRef = useRef(safeInitial);
  const metricsRef = useRef({
    openW: DESKTOP_OPEN_W,
    gap: DESKTOP_GAP,
    scale: 1,
    readScale: 1.42,
    isNarrow: false,
  });
  const reduceMotionRef = useRef(false);

  const [activeIndex, setActiveIndex] = useState(safeInitial);
  const [openedIndex, setOpenedIndex] = useState<number | null>(null);
  const [warmedIndices, setWarmedIndices] = useState<Set<number>>(() => new Set());
  const [isNarrow, setIsNarrow] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const warmBook = useCallback((idx: number) => {
    setWarmedIndices((prev) => {
      if (prev.has(idx)) return prev;
      const next = new Set(prev);
      next.add(idx);
      return next;
    });
  }, []);

  const [spreadIdx, setSpreadIdx] = useState(0);
  const [mobilePage, setMobilePage] = useState(2);
  const [flipAnim, setFlipAnim] = useState<FlipAnim | null>(null);
  const [mobileFlip, setMobileFlip] = useState<MobileFlipAnim | null>(null);
  const [flipPhase, setFlipPhase] = useState<'ready' | 'active'>('ready');

  const stateRef = useRef({
    target: safeInitial,
    current: safeInitial,
    dragging: false,
    moved: false,
    startX: 0,
    lastX: 0,
    lastTime: 0,
    velocityX: 0,
    scrollStart: safeInitial,
    opened: -1,
    openness: books.map(() => 0),
  });

  const getNode = (i: number): CachedBookNodes => {
    if (!bookNodesRef.current[i]) {
      bookNodesRef.current[i] = {
        wrapper: null,
        inner: null,
        hinge: null,
        front: null,
        inside: null,
        back: null,
        page: null,
        spine: null,
        pRight: null,
        pTop: null,
        pBot: null,
        shadow: null,
      };
    }
    return bookNodesRef.current[i];
  };

  useEffect(() => {
    stateRef.current.openness = books.map((_, idx) => (stateRef.current.opened === idx ? 1 : 0));
  }, [books]);

  useEffect(() => {
    return () => {
      if (flipTimerRef.current) window.clearTimeout(flipTimerRef.current);
    };
  }, []);

  // Smart preload of adjacent spreads for zero-flicker leaf turns
  const activeBook = books[openedIndex ?? activeIndex] ?? books[0];
  useEffect(() => {
    if (openedIndex === null || !activeBook.pagesTemplate || !activeBook.pages) return;
    const total = activeBook.pages;
    const pagesToWarm = isNarrow
      ? [mobilePage - 1, mobilePage, mobilePage + 1, mobilePage + 2]
      : [
          ...getSpreadPages(spreadIdx - 1, total),
          ...getSpreadPages(spreadIdx, total),
          ...getSpreadPages(spreadIdx + 1, total),
          ...getSpreadPages(spreadIdx + 2, total),
        ];
    pagesToWarm.forEach((p) => {
      if (!p || p < 1 || p > total) return;
      const src = pageUrl(activeBook.pagesTemplate, p);
      if (src) {
        const img = new Image();
        img.src = src;
      }
    });
  }, [openedIndex, activeBook, isNarrow, mobilePage, spreadIdx]);

  const openBook = useCallback(
    (idx: number, startPage?: number) => {
      const clamped = Math.max(0, Math.min(books.length - 1, idx));
      const book = books[clamped];
      const total = book.pages ?? 1;
      const targetPage = startPage ?? 2;

      if (flipTimerRef.current) {
        window.clearTimeout(flipTimerRef.current);
        flipTimerRef.current = null;
      }
      setFlipAnim(null);
      setMobileFlip(null);
      setFlipPhase('ready');
      setSpreadIdx(pageToSpreadIdx(targetPage, total));
      setMobilePage(Math.max(1, Math.min(total, targetPage)));
      setActiveIndex(clamped);
      activeIdxRef.current = clamped;

      stateRef.current.target = clamped;
      stateRef.current.opened = clamped;
      setOpenedIndex(clamped);

      if (reduceMotionRef.current) {
        stateRef.current.current = clamped;
        stateRef.current.openness[clamped] = 1;
      }
      onOpenBook?.(clamped, book);
    },
    [books, onOpenBook],
  );

  const closeReading = useCallback(() => {
    if (flipTimerRef.current) {
      window.clearTimeout(flipTimerRef.current);
      flipTimerRef.current = null;
    }
    setIsFullscreen(false);
    setFlipAnim(null);
    setMobileFlip(null);
    setFlipPhase('ready');
    stateRef.current.opened = -1;
    setOpenedIndex(null);
    if (reduceMotionRef.current) {
      stateRef.current.openness = books.map(() => 0);
    }
  }, [books]);

  const selectBook = useCallback(
    (idx: number) => {
      const clamped = Math.max(0, Math.min(books.length - 1, idx));
      stateRef.current.target = clamped;
      if (stateRef.current.opened !== -1 && stateRef.current.opened !== clamped) {
        closeReading();
      }
      if (reduceMotionRef.current) {
        stateRef.current.current = clamped;
        activeIdxRef.current = clamped;
        setActiveIndex(clamped);
      }
    },
    [books.length, closeReading],
  );

  // External deep-link / index row jump handler
  const lastJumpKeyRef = useRef<number | null>(null);
  useEffect(() => {
    if (!jumpRequest || jumpRequest.key === lastJumpKeyRef.current) return;
    lastJumpKeyRef.current = jumpRequest.key;
    const targetIdx = books.findIndex(
      (b) => b.id === jumpRequest.bookId || (b.volume && `Vol. ${b.volume}` === jumpRequest.bookId),
    );
    const resolvedIdx = targetIdx !== -1 ? targetIdx : safeInitial;
    const book = books[resolvedIdx];
    const total = book.pages ?? 1;
    const safePage = Math.max(1, Math.min(total, jumpRequest.page));

    if (openedIndex === resolvedIdx) {
      setFlipAnim(null);
      setSpreadIdx(pageToSpreadIdx(safePage, total));
      setMobilePage(safePage);
    } else {
      openBook(resolvedIdx, safePage);
    }
  }, [jumpRequest, books, safeInitial, openedIndex, openBook]);

  const triggerFlip = useCallback(
    (dir: 'next' | 'prev') => {
      if (openedIndex === null) return;
      const book = books[openedIndex];
      const total = book.pages ?? 1;

      if (isNarrow) {
        if (mobileFlip) return;
        const nextPage = dir === 'next' ? Math.min(total, mobilePage + 1) : Math.max(1, mobilePage - 1);
        if (nextPage === mobilePage) return;
        if (reduceMotionRef.current) {
          setMobilePage(nextPage);
          return;
        }
        setFlipPhase('ready');
        setMobileFlip({ dir, fromPage: mobilePage, toPage: nextPage });
        requestAnimationFrame(() => {
          requestAnimationFrame(() => setFlipPhase('active'));
        });
        if (flipTimerRef.current) window.clearTimeout(flipTimerRef.current);
        flipTimerRef.current = window.setTimeout(() => {
          setMobilePage(nextPage);
          setMobileFlip(null);
          setFlipPhase('ready');
        }, FLIP_DURATION_MS + 20);
        return;
      }

      if (flipAnim) return;
      const maxSpread = Math.max(0, getSpreadCount(total) - 1);
      const nextSpread = dir === 'next' ? spreadIdx + 1 : spreadIdx - 1;
      if (nextSpread < 0 || nextSpread > maxSpread) return;

      if (reduceMotionRef.current) {
        setSpreadIdx(nextSpread);
        return;
      }

      setFlipPhase('ready');
      setFlipAnim({ dir, fromSpread: spreadIdx, toSpread: nextSpread });
      requestAnimationFrame(() => {
        requestAnimationFrame(() => setFlipPhase('active'));
      });

      if (flipTimerRef.current) window.clearTimeout(flipTimerRef.current);
      flipTimerRef.current = window.setTimeout(() => {
        setSpreadIdx(nextSpread);
        setFlipAnim(null);
        setFlipPhase('ready');
      }, FLIP_DURATION_MS + 20);
    },
    [openedIndex, books, isNarrow, flipAnim, mobileFlip, mobilePage, spreadIdx],
  );

  const jumpInsideActiveBook = useCallback(
    (page: number) => {
      if (openedIndex === null) {
        openBook(activeIndex, page);
        return;
      }
      const total = books[openedIndex]?.pages ?? 1;
      const safePage = Math.max(1, Math.min(total, page));
      const targetSpread = pageToSpreadIdx(safePage, total);
      setMobilePage(safePage);

      if (isNarrow || targetSpread === spreadIdx || reduceMotionRef.current || flipAnim) {
        setSpreadIdx(targetSpread);
        return;
      }

      const dir: 'next' | 'prev' = targetSpread > spreadIdx ? 'next' : 'prev';
      setFlipPhase('ready');
      setFlipAnim({ dir, fromSpread: spreadIdx, toSpread: targetSpread });
      requestAnimationFrame(() => {
        requestAnimationFrame(() => setFlipPhase('active'));
      });
      if (flipTimerRef.current) window.clearTimeout(flipTimerRef.current);
      flipTimerRef.current = window.setTimeout(() => {
        setSpreadIdx(targetSpread);
        setFlipAnim(null);
        setFlipPhase('ready');
      }, FLIP_DURATION_MS + 20);
    },
    [openedIndex, activeIndex, books, isNarrow, spreadIdx, flipAnim, openBook],
  );

  const handleBookClick = useCallback(
    (idx: number) => {
      if (stateRef.current.moved) {
        stateRef.current.moved = false;
        return;
      }
      const s = stateRef.current;
      if (Math.round(s.current) === idx) {
        if (s.opened === idx) return;
        openBook(idx);
      } else {
        selectBook(idx);
      }
    },
    [openBook, selectBook],
  );

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

      if (e.key === 'Escape') {
        if (isFullscreen) setIsFullscreen(false);
        else if (openedIndex !== null) closeReading();
        return;
      }
      if (openedIndex !== null) {
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          triggerFlip('next');
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          triggerFlip('prev');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [openedIndex, isFullscreen, closeReading, triggerFlip]);

  useEffect(() => {
    if (!isFullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isFullscreen]);

  // Pure Cue cue074 buttery RAF loop with cached refs + dt independence + momentum drag
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    reduceMotionRef.current = mq.matches;
    const onMq = (e: MediaQueryListEvent) => {
      reduceMotionRef.current = e.matches;
    };
    mq.addEventListener('change', onMq);

    const stage = stageRef.current;
    const updateMetrics = () => {
      const w = stage ? stage.clientWidth : window.innerWidth;
      const narrow = window.innerWidth < 640;
      setIsNarrow(narrow);
      if (w < 460) {
        metricsRef.current = { openW: 196, gap: 40, scale: 0.62, readScale: 1.0, isNarrow: true };
      } else if (w < 680) {
        metricsRef.current = { openW: 236, gap: 48, scale: 0.72, readScale: 1.0, isNarrow: true };
      } else if (w < 960) {
        metricsRef.current = { openW: 288, gap: 58, scale: 0.85, readScale: 1.0, isNarrow: false };
      } else {
        metricsRef.current = {
          openW: DESKTOP_OPEN_W,
          gap: DESKTOP_GAP,
          scale: 1,
          readScale: 1.0,
          isNarrow: false,
        };
      }
    };
    updateMetrics();
    const ro = stage ? new ResizeObserver(updateMetrics) : null;
    if (stage && ro) ro.observe(stage);

    const spineWidths = books.map((b) => b.spineW || 44);
    const rotZs = books.map((b) => b.rotZ || 0);
    const positions = new Array<number>(books.length);
    const scaledSpines = new Array<number>(books.length);

    let inView = typeof IntersectionObserver === 'undefined';
    let lastDrawnKey = '';
    const wake = () => {
      if (!rafRef.current && inView && !document.hidden) {
        lastFrameRef.current = performance.now();
        rafRef.current = requestAnimationFrame(step);
      }
    };

    lastFrameRef.current = performance.now();

    const step = (now: number) => {
      rafRef.current = 0;
      if (!inView || document.hidden) return;
      const dtSec = Math.max(0.001, Math.min(0.05, (now - lastFrameRef.current) / 1000));
      lastFrameRef.current = now;

      const s = stateRef.current;
      const { openW, gap, scale, readScale, isNarrow: narrowStage } = metricsRef.current;

      // Exact Cue viscous feel (0.08 scroll glide, 0.06 rise-and-swing)
      if (reduceMotionRef.current) {
        s.current = s.target;
      } else {
        s.current = damp(s.current, s.target, 0.085, dtSec);
        if (Math.abs(s.target - s.current) < 0.0004) s.current = s.target;
      }

      let isAnimating = Math.abs(s.target - s.current) >= 0.0004 || s.dragging;

      let left = 0;
      for (let i = 0; i < books.length; i++) {
        scaledSpines[i] = Math.round(spineWidths[i] * scale);
        positions[i] = left;
        const diff = i - s.current;
        const eo = smoothstep(Math.max(0, 1 - Math.abs(diff)));
        const w = scaledSpines[i] + eo * (openW - scaledSpines[i]);
        left += w + gap;
      }

      const getCenter = (i: number) => {
        const d = i - s.current;
        const eo = smoothstep(Math.max(0, 1 - Math.abs(d)));
        const w = scaledSpines[i] + eo * (openW - scaledSpines[i]);
        return positions[i] + w / 2;
      };

      const prev = Math.max(0, Math.min(books.length - 1, Math.floor(s.current)));
      const next = Math.min(books.length - 1, prev + 1);
      const frac = s.current - prev;
      const cameraX = getCenter(prev) * (1 - frac) + getCenter(next) * frac;

      const nextActive = Math.max(0, Math.min(books.length - 1, Math.round(s.current)));
      if (nextActive !== activeIdxRef.current) {
        activeIdxRef.current = nextActive;
        if (headerTitleRef.current) {
          headerTitleRef.current.textContent = books[nextActive].title;
        }
        setActiveIndex(nextActive);
      }

      let maxOpen = 0;
      for (let i = 0; i < books.length; i++) {
        const targetOpen = s.opened === i ? 1 : 0;
        if (reduceMotionRef.current) {
          s.openness[i] = targetOpen;
        } else {
          s.openness[i] = damp(s.openness[i], targetOpen, 0.072, dtSec);
          if (Math.abs(targetOpen - s.openness[i]) < 0.0004) s.openness[i] = targetOpen;
          else isAnimating = true;
        }
        if (s.openness[i] > maxOpen) maxOpen = s.openness[i];
      }
      const easeGlobalOpen = smoothstep(maxOpen);

      const frameKey = `${s.current.toFixed(4)}|${s.opened}|${openW}|${scale}|${maxOpen.toFixed(4)}`;
      if (frameKey !== lastDrawnKey) {
        lastDrawnKey = frameKey;
        for (let i = 0; i < books.length; i++) {
          const nodes = bookNodesRef.current[i];
          if (!nodes?.wrapper) continue;

          const diff = i - s.current;
          const eo = smoothstep(Math.max(0, 1 - Math.abs(diff)));
          const cOpen = s.openness[i];

          // Exact two-phase Cue choreography:
          const riseP = Math.min(1, cOpen * 2);
          const swingP = Math.max(0, (cOpen - 0.4) / 0.6);
          const easeRise = smoothstep(riseP);
          const easeSwing = smoothstep(swingP);

          const sW = scaledSpines[i];
          let x = positions[i] - cameraX + (1 - eo) * (sW / 2);
          let z = eo * (narrowStage ? 26 : 56);
          let y = eo * -6;

          if (s.opened !== i && easeGlobalOpen > 0.001) {
            const side = i < (s.opened === -1 ? nextActive : s.opened) ? -1 : 1;
            x += side * easeGlobalOpen * (narrowStage ? 210 : 380);
            z -= easeGlobalOpen * 180;
            nodes.wrapper.style.opacity = String(Math.max(0, 1 - easeGlobalOpen * 1.45));
          } else {
            nodes.wrapper.style.opacity = '1';
          }

          x += easeSwing * (openW / 2);
          z += easeRise * (narrowStage ? 28 : 42);
          y += easeRise * (narrowStage ? -28 : -44);

          const baseRotY = (1 - eo) * 90;
          const zIndex = s.opened === i ? 200 : Math.round(100 - Math.abs(diff) * 14);
          const bookScale = 1 + eo * 0.02 + easeSwing * (readScale - 1.02);
          const rotZ = rotZs[i] * (1 - eo) * (1 - easeRise);

          nodes.wrapper.style.zIndex = String(zIndex);
          nodes.wrapper.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, ${z.toFixed(2)}px) scale(${bookScale.toFixed(4)}) rotateZ(${rotZ.toFixed(2)}deg)`;

          if (nodes.inner) {
            nodes.inner.style.width = `${openW}px`;
            nodes.inner.style.height = `${Math.round(books[i].h * scale)}px`;
            nodes.inner.style.transform = `rotateY(${baseRotY.toFixed(2)}deg)`;
          }

          if (nodes.hinge) {
            nodes.hinge.style.width = `${openW}px`;
            nodes.hinge.style.transform = `translateZ(${sW / 2}px) rotateY(${(easeSwing * -180).toFixed(2)}deg)`;
          }

          if (nodes.front) nodes.front.style.width = `${openW}px`;
          if (nodes.inside) nodes.inside.style.width = `${openW}px`;
          if (nodes.back) {
            nodes.back.style.width = `${openW}px`;
            nodes.back.style.transform = `rotateY(180deg) translateZ(${sW / 2}px)`;
          }
          if (nodes.page) {
            nodes.page.style.width = `${openW - 2}px`;
            nodes.page.style.transform = `translateZ(${sW / 2 - 1}px)`;
          }
          if (nodes.spine) {
            nodes.spine.style.width = `${sW}px`;
            nodes.spine.style.left = `${-sW / 2}px`;
            nodes.spine.style.filter = `brightness(${(0.76 + eo * 0.24).toFixed(3)})`;
          }
          if (nodes.pRight) {
            nodes.pRight.style.width = `${sW}px`;
            nodes.pRight.style.left = `${openW - sW / 2}px`;
          }
          if (nodes.pTop) {
            nodes.pTop.style.width = `${openW}px`;
            nodes.pTop.style.height = `${sW}px`;
            nodes.pTop.style.top = `${-sW / 2}px`;
          }
          if (nodes.pBot) {
            nodes.pBot.style.width = `${openW}px`;
            nodes.pBot.style.height = `${sW}px`;
            nodes.pBot.style.bottom = `${-sW / 2}px`;
          }
          if (nodes.shadow) {
            const shadowW = sW + eo * (openW * 0.88 - sW) + easeSwing * openW * 1.1;
            const shadowCenter =
              x + (1 - easeSwing) * eo * (openW / 2) + (1 - eo) * (sW * 0.35);
            nodes.shadow.style.width = `${shadowW.toFixed(1)}px`;
            nodes.shadow.style.transform = `translate3d(${shadowCenter.toFixed(1)}px, 0, 0)`;
            nodes.shadow.style.opacity = String(
              Math.max(
                0.08,
                (0.42 - easeRise * 0.22) * (s.opened !== -1 && s.opened !== i ? 0.12 : 1),
              ),
            );
          }
        }

        if (progressRef.current && books.length > 1) {
          progressRef.current.style.width = `${(s.current / (books.length - 1)) * 100}%`;
        }
      }

      if (isAnimating) {
        rafRef.current = requestAnimationFrame(step);
      }
    };

    const wakeIo =
      stage && typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            ([entry]) => {
              inView = Boolean(entry?.isIntersecting);
              if (inView) wake();
              else if (rafRef.current) {
                cancelAnimationFrame(rafRef.current);
                rafRef.current = 0;
              }
            },
            { rootMargin: '250px 0px' },
          )
        : null;
    if (wakeIo && stage) wakeIo.observe(stage);

    const onVisibility = () => {
      if (document.hidden && rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      } else if (!document.hidden) {
        wake();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    // Keep external button/jump updates reactive even when loop sleeps
    const origTargetCheck = window.setInterval(() => {
      if (
        inView &&
        !document.hidden &&
        !rafRef.current &&
        (Math.abs(stateRef.current.target - stateRef.current.current) >= 0.0004 ||
          stateRef.current.openness.some((v, i) =>
            Math.abs((stateRef.current.opened === i ? 1 : 0) - v) >= 0.0004,
          ))
      ) {
        wake();
      }
    }, 120);

    rafRef.current = requestAnimationFrame(step);

    // Stage-scoped silky drag + flick velocity + horizontal wheel (never hijacks vertical page scroll)
    const clamp = (v: number) => Math.max(0, Math.min(books.length - 1, v));

    const onWheel = (e: WheelEvent) => {
      if (stateRef.current.opened !== -1) return;
      const isHorizontal = Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey;
      if (!isHorizontal) return;
      e.preventDefault();
      const delta = e.shiftKey && Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      stateRef.current.target = clamp(stateRef.current.target + delta * 0.0055);
      wake();
    };

    const onPointerDown = (e: PointerEvent) => {
      if (stateRef.current.opened !== -1) return;
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if ((e.target as HTMLElement).closest('button, a')) return;
      const now = performance.now();
      stateRef.current.dragging = true;
      stateRef.current.moved = false;
      stateRef.current.startX = e.clientX;
      stateRef.current.lastX = e.clientX;
      stateRef.current.lastTime = now;
      stateRef.current.velocityX = 0;
      stateRef.current.scrollStart = stateRef.current.target;
      wake();
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!stateRef.current.dragging || stateRef.current.opened !== -1) return;
      const now = performance.now();
      const dx = e.clientX - stateRef.current.startX;
      const dt = Math.max(8, now - stateRef.current.lastTime);
      stateRef.current.velocityX = (e.clientX - stateRef.current.lastX) / dt;
      stateRef.current.lastX = e.clientX;
      stateRef.current.lastTime = now;
      if (Math.abs(dx) > 6) stateRef.current.moved = true;
      stateRef.current.target = clamp(stateRef.current.scrollStart + dx * -0.0058);
      wake();
    };

    const onPointerUp = () => {
      if (!stateRef.current.dragging) return;
      stateRef.current.dragging = false;
      // Add gentle flick inertia before settling softly onto the nearest spine/cover
      const inertia = stateRef.current.velocityX * -0.45;
      stateRef.current.target = clamp(Math.round(stateRef.current.target + inertia));
      wake();
    };

    if (stage) {
      stage.addEventListener('wheel', onWheel, { passive: false });
      stage.addEventListener('pointerdown', onPointerDown);
    }
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    window.addEventListener('pointercancel', onPointerUp, { passive: true });

    return () => {
      window.clearInterval(origTargetCheck);
      wakeIo?.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      mq.removeEventListener('change', onMq);
      if (ro) ro.disconnect();
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (stage) {
        stage.removeEventListener('wheel', onWheel);
        stage.removeEventListener('pointerdown', onPointerDown);
      }
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, [books]);

  const currentBook = books[activeIndex] ?? books[0];
  const isReading = openedIndex !== null;
  const openedBook = openedIndex !== null ? books[openedIndex] : null;
  const totalShelfPages = books.reduce((sum, b) => sum + (b.pages ?? 0), 0);

  const openedTotal = openedBook?.pages ?? 1;
  const openedSpreadCount = getSpreadCount(openedTotal);
  const [curLeft, curRight] = getSpreadPages(spreadIdx, openedTotal);
  const pageLabel = isNarrow
    ? `p.${mobilePage} / ${openedTotal}`
    : curLeft && curRight
      ? `p.${curLeft}-${curRight} / ${openedTotal}`
      : curLeft
        ? `p.${curLeft} / ${openedTotal}`
        : `End / ${openedTotal}`;

  const progressPct = isNarrow
    ? Math.round((mobilePage / openedTotal) * 100)
    : Math.round(((spreadIdx + 1) / Math.max(1, openedSpreadCount)) * 100);

  const canPrev = isNarrow ? mobilePage > 1 : spreadIdx > 0;
  const canNext = isNarrow ? mobilePage < openedTotal : spreadIdx < openedSpreadCount - 1;
  const liveOpenW = metricsRef.current.openW;

  // Live spread leaves rendered DIRECTLY on the 3D book faces during & after swing!
  const getLeavesForBook = (b: Book, i: number) => {
    const total = b.pages ?? 1;
    const isTarget = openedIndex === i;
    if (!isTarget) {
      return {
        leftPage: b.pagesTemplate ? 2 : null,
        rightPage: b.pagesTemplate ? 3 : null,
        flipFront: null as number | null,
        flipBack: null as number | null,
      };
    }
    if (!flipAnim) {
      const [l, r] = getSpreadPages(spreadIdx, total);
      return { leftPage: l, rightPage: r, flipFront: null, flipBack: null };
    }
    const [fromL, fromR] = getSpreadPages(flipAnim.fromSpread, total);
    const [toL, toR] = getSpreadPages(flipAnim.toSpread, total);
    return {
      leftPage: flipAnim.dir === 'next' ? fromL : toL,
      rightPage: flipAnim.dir === 'next' ? toR : fromR,
      flipFront: flipAnim.dir === 'next' ? fromR : fromL,
      flipBack: flipAnim.dir === 'next' ? toL : toR,
    };
  };

  return (
    <section
      id="epiphany-shelf"
      aria-labelledby="epiphany-shelf-heading"
      className={cn(
        'relative w-full overflow-x-clip border-t border-[#DCD0BE] bg-[#ECE2D2] text-espresso',
        className,
      )}
    >
      <style>{SHELF_CSS}</style>

      {/* Quiet, rich editorial header */}
      <div className="spread pb-5 pt-14 lg:pb-7 lg:pt-20">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div className="max-w-[640px]">
            <p className="font-mono-label text-[12px] uppercase tracking-[0.12em] text-ink-2">
              {eyebrow}
            </p>
            <h2
              id="epiphany-shelf-heading"
              className="mt-2.5 font-kf text-[clamp(1.85rem,3.6vw,3.1rem)] leading-[0.98] text-espresso"
            >
              {resolvedHeading}
            </h2>
            <p className="mt-2.5 max-w-[52ch] text-[15px] leading-relaxed text-ink-2">
              {subcopy}
            </p>
          </div>

          <div
            className="flex flex-wrap items-center gap-1.5 lg:flex-nowrap"
            role="tablist"
            aria-label="Select Epiphany volume"
          >
            {books.map((book, idx) => {
              const selected = idx === activeIndex;
              return (
                <button
                  key={book.id ?? book.title}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onMouseEnter={() => warmBook(idx)}
                  onFocus={() => warmBook(idx)}
                  onClick={() => {
                    warmBook(idx);
                    selectBook(idx);
                  }}
                  className={cn(
                    'btn-press inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 font-mono-label text-[12px] transition-colors',
                    selected
                      ? 'border-espresso bg-espresso text-cream'
                      : 'border-espresso/16 bg-cream text-espresso hover:border-espresso/45',
                  )}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{
                      backgroundColor: selected ? (book.accentColor ?? '#F26B45') : book.color,
                    }}
                    aria-hidden="true"
                  />
                  <span>{formatVolumeLabel(book)}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Fixed-height 3D Stage (native 1:1 rasterization, ZERO layout shift!) */}
      <div className="spread pb-14 lg:pb-20">
        <div
          ref={stageRef}
          className={cn(
            'ep-bc-stage relative overflow-hidden rounded-[24px] border border-espresso/14 bg-[#EDE5D7] shadow-[0_28px_64px_rgba(31,11,8,0.12)] transition-[height] duration-300 sm:h-[640px] sm:rounded-[28px] lg:h-[700px]',
            isNarrow && isReading ? 'h-[580px]' : 'h-[450px]',
          )}
          data-reading={isReading ? 'true' : 'false'}
          role="region"
          aria-label="Interactive 3D Epiphany magazine shelf and reader"
          tabIndex={0}
          onKeyDown={(e) => {
            if (isReading) return;
            if (e.key === 'ArrowRight') {
              e.preventDefault();
              selectBook(activeIndex + 1);
            } else if (e.key === 'ArrowLeft') {
              e.preventDefault();
              selectBook(activeIndex - 1);
            } else if ((e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) {
              e.preventDefault();
              openBook(activeIndex);
            }
          }}
        >
          {/* Crisp architectural wainscot wall frame behind shelf */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-5 top-5 bottom-[74px] rounded-[16px] border border-espresso/8 bg-[#F6F0E6] sm:inset-x-8 sm:top-6 sm:bottom-[82px]"
          />

          {/* Floating minimalist centered title (exact Cue cue074 signature) */}
          <div
            className={cn(
              'pointer-events-none absolute inset-x-0 top-9 z-[30] text-center transition-[opacity,transform] duration-500 sm:top-11',
              isReading ? '-translate-y-2 opacity-0' : 'translate-y-0 opacity-100',
            )}
          >
            <span
              ref={headerTitleRef}
              className="font-mono-label text-[12px] uppercase tracking-[0.26em] text-espresso/75 sm:text-[13px]"
            >
              {currentBook.title}
            </span>
          </div>

          {/* Signature Cue circular rotating-X close button */}
          <button
            type="button"
            onClick={closeReading}
            aria-label="Close open magazine and return to shelf"
            className={cn(
              'cue-close absolute right-5 top-5 z-[260] flex h-11 w-11 items-center justify-center rounded-full border border-espresso/15 bg-cream text-espresso shadow-[0_8px_22px_rgba(31,11,8,0.12)] sm:right-7 sm:top-6',
              isReading ? 'visible' : '',
            )}
          >
            <span className="cue-close-wrap">
              <span className="cue-line cue-line-1" />
              <span className="cue-line cue-line-2" />
            </span>
          </button>

          {/* Subtle Expand button when reading */}
          {isReading && (
            <button
              type="button"
              onClick={() => setIsFullscreen(true)}
              aria-label="Expand full-screen reading view"
              className="btn-press absolute left-5 top-5 z-[260] inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-espresso/14 bg-cream px-4 font-mono-label text-[12px] text-espresso shadow-[0_8px_22px_rgba(31,11,8,0.1)] hover:bg-espresso hover:text-cream sm:left-7 sm:top-6"
            >
              <Maximize2 aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2} />
              <span>Expand</span>
            </button>
          )}

          {/* Subtle reading-room back wall (zero muddy wash over plinth or spines) */}
          <div
            aria-hidden="true"
            onClick={closeReading}
            className={cn(
              'absolute inset-x-0 top-0 bottom-[62px] z-[10] bg-[#1E1510]/8 transition-opacity duration-500 sm:bottom-[68px]',
              isReading ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0',
            )}
          />

          {/* Shelf arrows (closed mode, anchored cleanly at outer edge) */}
          <button
            type="button"
            onClick={() => selectBook(activeIndex - 1)}
            disabled={activeIndex <= 0 || isReading}
            aria-label="Previous magazine on shelf"
            className={cn(
              'btn-press absolute left-2 top-1/2 z-[150] flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-espresso/18 bg-cream/95 text-espresso shadow-[0_8px_22px_rgba(31,11,8,0.12)] transition-opacity hover:bg-espresso hover:text-cream disabled:opacity-25 sm:left-3.5 sm:h-11 sm:w-11',
              isReading && 'pointer-events-none opacity-0',
            )}
          >
            <ChevronLeft aria-hidden="true" className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={() => selectBook(activeIndex + 1)}
            disabled={activeIndex >= books.length - 1 || isReading}
            aria-label="Next magazine on shelf"
            className={cn(
              'btn-press absolute right-2 top-1/2 z-[150] flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-espresso/18 bg-cream/95 text-espresso shadow-[0_8px_22px_rgba(31,11,8,0.12)] transition-opacity hover:bg-espresso hover:text-cream disabled:opacity-25 sm:right-3.5 sm:h-11 sm:w-11',
              isReading && 'pointer-events-none opacity-0',
            )}
          >
            <ChevronRight aria-hidden="true" className="h-5 w-5" />
          </button>

          {/* True continuous 3D Bookshelf Scene (fades away on narrow phones when single-page reader opens) */}
          <div
            className={cn(
              'ep-bc-scene transition-opacity duration-300',
              isNarrow && isReading && 'pointer-events-none opacity-0',
            )}
          >
            <div className="ep-bc-track">
              {books.map((b, i) => {
                const sW = b.spineW || 44;
                const accent = b.accentColor ?? '#F26B45';
                const isActive = i === activeIndex;
                const isOpen = openedIndex === i;
                const leaves = getLeavesForBook(b, i);
                const nodes = getNode(i);

                return (
                  <div
                    key={b.id ?? `${b.title}-${i}`}
                    ref={(el) => {
                      nodes.wrapper = el;
                    }}
                    className="ep-bc-wrapper"
                    onMouseEnter={() => warmBook(i)}
                    onFocus={() => warmBook(i)}
                    onClick={() => {
                      warmBook(i);
                      handleBookClick(i);
                    }}
                    role="button"
                    tabIndex={isReading ? -1 : 0}
                    aria-label={
                      isOpen
                        ? `${b.title} reading spread`
                        : isActive
                          ? `Open and read ${b.title}`
                          : `Focus ${b.title} on shelf`
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        e.stopPropagation();
                        handleBookClick(i);
                      }
                    }}
                  >
                    <div
                      ref={(el) => {
                        nodes.inner = el;
                      }}
                      className="ep-bc-book"
                      style={{ height: `${b.h}px` }}
                    >
                      {/* Hinged Front Cover + LIVE Readable Left Leaf */}
                      <div
                        ref={(el) => {
                          nodes.hinge = el;
                        }}
                        className="ep-bc-face ep-bc-hinge"
                        style={{ transform: `translateZ(${sW / 2}px)` }}
                      >
                        <div
                          ref={(el) => {
                            nodes.front = el;
                          }}
                          className="ep-bc-face ep-bc-front"
                          style={{ background: b.color }}
                        >
                          {b.img ? (
                            <img
                              src={b.img}
                              alt={`${b.title} front cover`}
                              decoding="async"
                              className="ep-bc-cover-img"
                              draggable={false}
                            />
                          ) : (
                            <div className="ep-bc-cover-text" style={{ color: b.textColor }}>
                              {b.title}
                            </div>
                          )}
                          <div className="ep-bc-cover-crease" aria-hidden="true" />
                        </div>

                        {/* Inside Front Cover = LIVE Left Page (lazy-loaded only when opened or warmed) */}
                        <div
                          ref={(el) => {
                            nodes.inside = el;
                          }}
                          className="ep-bc-face ep-bc-inside"
                        >
                          {(isOpen || warmedIndices.has(i)) && (
                            <PageSurface
                              book={b}
                              pageNum={isOpen && isNarrow ? mobilePage : leaves.leftPage}
                              side="left"
                              onClose={closeReading}
                              compact
                            />
                          )}
                          {isOpen && canPrev && (
                            <button
                              type="button"
                              aria-label="Turn to previous spread"
                              onClick={(e) => {
                                e.stopPropagation();
                                triggerFlip('prev');
                              }}
                              className="absolute inset-0 cursor-w-resize focus:outline-none"
                            />
                          )}
                        </div>
                      </div>

                      {/* Right Leaf = LIVE Right Page (lazy-loaded only when opened or warmed) */}
                      <div
                        ref={(el) => {
                          nodes.page = el;
                        }}
                        className="ep-bc-face ep-bc-page"
                        style={{ transform: `translateZ(${sW / 2 - 1}px)` }}
                      >
                        {(isOpen || warmedIndices.has(i)) && (
                          <PageSurface
                            book={b}
                            pageNum={isOpen && isNarrow ? mobilePage : leaves.rightPage}
                            side="right"
                            onClose={closeReading}
                            compact
                          />
                        )}
                        {isOpen && canNext && (
                          <button
                            type="button"
                            aria-label="Turn to next spread"
                            onClick={(e) => {
                              e.stopPropagation();
                              triggerFlip('next');
                            }}
                            className="absolute inset-0 cursor-e-resize focus:outline-none"
                          />
                        )}
                      </div>

                      {/* Live 3D turning leaf directly inside the open book! */}
                      {isOpen && !isNarrow && flipAnim && (
                        <div
                          aria-hidden="true"
                          className={cn(
                            'cue-flip-sheet pointer-events-none absolute top-[2px] bottom-[2px] z-[25]',
                            flipAnim.dir === 'next'
                              ? 'left-0 origin-left'
                              : 'left-0 origin-left',
                          )}
                          style={{
                            width: `${liveOpenW}px`,
                            transform:
                              flipAnim.dir === 'next'
                                ? flipPhase === 'active'
                                  ? `translateZ(${sW / 2 + 2}px) rotateY(-180deg)`
                                  : `translateZ(${sW / 2 + 2}px) rotateY(0deg)`
                                : flipPhase === 'active'
                                  ? `translateZ(${sW / 2 + 2}px) rotateY(0deg)`
                                  : `translateZ(${sW / 2 + 2}px) rotateY(-180deg)`,
                          }}
                        >
                          <div className="cue-flip-face absolute inset-0 overflow-hidden shadow-[0_12px_28px_rgba(31,11,8,0.22)]">
                            <PageSurface
                              book={b}
                              pageNum={flipAnim.dir === 'next' ? leaves.flipFront : leaves.flipBack}
                              side="right"
                              compact
                            />
                          </div>
                          <div className="cue-flip-face cue-flip-back absolute inset-0 overflow-hidden shadow-[0_12px_28px_rgba(31,11,8,0.22)]">
                            <PageSurface
                              book={b}
                              pageNum={flipAnim.dir === 'next' ? leaves.flipBack : leaves.flipFront}
                              side="left"
                              compact
                            />
                          </div>
                        </div>
                      )}

                      {/* Back Cover */}
                      <div
                        ref={(el) => {
                          nodes.back = el;
                        }}
                        className="ep-bc-face ep-bc-back"
                        style={{
                          background: b.color,
                          transform: `rotateY(180deg) translateZ(${sW / 2}px)`,
                        }}
                      />

                      {/* Cloth-Bound Spine with Foil Bands */}
                      <div
                        ref={(el) => {
                          nodes.spine = el;
                        }}
                        className="ep-bc-face ep-bc-spine"
                        style={{ width: sW, left: -sW / 2, background: b.color }}
                      >
                        <span
                          className="ep-bc-spine-band ep-bc-spine-band-top"
                          style={{ backgroundColor: accent }}
                          aria-hidden="true"
                        />
                        <div className="ep-bc-spine-text" style={{ color: b.textColor }}>
                          <span>{b.title.toUpperCase()}</span>
                        </div>
                        {b.pages && (
                          <span
                            className="ep-bc-spine-pages"
                            style={{ color: b.textColor }}
                            aria-hidden="true"
                          >
                            {b.pages}p
                          </span>
                        )}
                        <span
                          className="ep-bc-spine-band ep-bc-spine-band-bottom"
                          style={{ backgroundColor: accent }}
                          aria-hidden="true"
                        />
                      </div>

                      {/* Layered paper edges via inline SVG data URI */}
                      <div
                        ref={(el) => {
                          nodes.pRight = el;
                        }}
                        className="ep-bc-face ep-bc-pages ep-bc-pages-right"
                        style={{ width: sW, left: DESKTOP_OPEN_W - sW / 2 }}
                      />
                      <div
                        ref={(el) => {
                          nodes.pTop = el;
                        }}
                        className="ep-bc-face ep-bc-pages ep-bc-pages-top"
                        style={{ height: sW, top: -sW / 2 }}
                      />
                      <div
                        ref={(el) => {
                          nodes.pBot = el;
                        }}
                        className="ep-bc-face ep-bc-pages ep-bc-pages-bottom"
                        style={{ height: sW, bottom: -sW / 2 }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Dedicated crisp single-page 3D flip reader on phones (zero text overlap, zero duplicate spread) */}
          {isNarrow && isReading && openedBook && (
            <div className="absolute inset-x-0 top-[74px] bottom-[80px] z-[220] flex items-center justify-center">
              <MobileSinglePageReader
                book={openedBook}
                page={mobilePage}
                flip={mobileFlip}
                flipPhase={flipPhase}
                onPrev={() => triggerFlip('prev')}
                onNext={() => triggerFlip('next')}
                onClose={closeReading}
              />
            </div>
          )}

          {/* Grounded Deep Walnut Bookshelf Plinth (sits crisp ABOVE scrim, never washed out!) */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 z-[25]">
            <div className="relative mx-auto h-0 w-full">
              {books.map((b, i) => (
                <div
                  key={`shadow-${b.id ?? i}`}
                  ref={(el) => {
                    getNode(i).shadow = el;
                  }}
                  className="absolute bottom-[62px] left-1/2 h-[14px] -translate-x-1/2 rounded-full bg-[#140B07]/45 sm:bottom-[70px]"
                  style={{ filter: 'blur(8px)' }}
                />
              ))}
            </div>

            <div className="mx-3 h-[14px] rounded-t-[6px] border-t border-[#65483A] bg-[#3B251C] sm:mx-8 sm:h-[16px]" />
            <div className="relative flex h-[54px] items-center justify-center border-t border-[#4E3529] bg-[#21130D] px-6 shadow-[0_-6px_22px_rgba(18,9,5,0.22)] sm:h-[62px]">
              {/* Signature Cue minimal progress hairline when browsing */}
              <div
                className={cn(
                  'flex flex-col items-center gap-2 transition-opacity duration-300',
                  isReading && 'opacity-0',
                )}
              >
                <div className="h-[2px] w-[160px] overflow-hidden rounded-full bg-cream/18 sm:w-[200px]">
                  <div
                    ref={progressRef}
                    className="h-full bg-[#DCB155] will-change-[width]"
                    style={{ width: `${(safeInitial / Math.max(1, books.length - 1)) * 100}%` }}
                  />
                </div>
                <span className="font-mono-label text-[10px] uppercase tracking-[0.16em] text-[#DCB155]/90 tabular-nums">
                  {books.length} Volumes · {totalShelfPages} Printed Pages
                </span>
              </div>
            </div>
          </div>

          {/* Open-mode interactive reading bar centered cleanly inside the walnut plinth */}
          {isReading && openedBook && (
            <div className="absolute inset-x-3 bottom-[7px] z-[260] flex items-center justify-center gap-2 sm:inset-x-8 sm:bottom-[11px] sm:gap-3">
              <button
                type="button"
                onClick={() => triggerFlip('prev')}
                disabled={!canPrev}
                aria-label="Previous spread"
                className="btn-press inline-flex min-h-[38px] items-center gap-1 rounded-full border border-cream/20 bg-[#1A100B] px-3.5 font-mono-label text-[12px] text-cream hover:bg-coral hover:text-espresso disabled:opacity-30 sm:min-h-[40px] sm:px-4"
              >
                <ChevronLeft aria-hidden="true" className="h-4 w-4" />
                <span className="hidden sm:inline">Prev</span>
              </button>

              <div className="flex min-w-[136px] flex-col items-center gap-1 sm:min-w-[190px]">
                <span className="font-mono-label text-[11px] text-[#DCB155] tabular-nums sm:text-[12px]">
                  {pageLabel}
                </span>
                <div className="h-[2px] w-full overflow-hidden rounded-full bg-cream/18">
                  <div
                    className="h-full bg-coral transition-[width] duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={() => triggerFlip('next')}
                disabled={!canNext}
                aria-label="Next spread"
                className="btn-press inline-flex min-h-[38px] items-center gap-1 rounded-full bg-coral px-3.5 font-mono-label text-[12px] font-semibold text-espresso hover:bg-cream disabled:opacity-30 sm:min-h-[40px] sm:px-4"
              >
                <span className="hidden sm:inline">Next</span>
                <ChevronRight aria-hidden="true" className="h-4 w-4" />
              </button>

              {openedBook.pdfUrl && (
                <a
                  href={openedBook.pdfUrl}
                  download={!isExternalUrl(openedBook.pdfUrl)}
                  target={isExternalUrl(openedBook.pdfUrl) ? '_blank' : undefined}
                  rel="noreferrer"
                  className="btn-press hidden min-h-[40px] items-center gap-1.5 rounded-full border border-[#DCB155]/45 bg-[#1A100B] px-4 font-mono-label text-[12px] text-[#DCB155] hover:bg-[#DCB155] hover:text-espresso md:inline-flex"
                >
                  {isExternalUrl(openedBook.pdfUrl) ? (
                    <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
                  ) : (
                    <Download aria-hidden="true" className="h-3.5 w-3.5" />
                  )}
                  <span>{isExternalUrl(openedBook.pdfUrl) ? 'TCET PDF' : 'PDF'}</span>
                </a>
              )}
            </div>
          )}
        </div>

        {/* Clean Family/Clay-inspired dossier strip + chapter pills */}
        <div className="mt-5 rounded-[24px] border border-espresso/10 bg-cream p-6 shadow-[0_8px_28px_rgba(31,11,8,0.05)] lg:p-7">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div className="max-w-[660px]">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="inline-flex items-center rounded-full px-3 py-1 font-mono-label text-[11px] font-medium"
                  style={{ backgroundColor: currentBook.color, color: currentBook.textColor }}
                >
                  {formatVolumeLabel(currentBook)}
                  {currentBook.year && currentBook.year !== formatVolumeLabel(currentBook)
                    ? ` · ${currentBook.year}`
                    : ''}
                </span>
                {currentBook.pages && (
                  <span className="font-mono-label text-[12px] text-ink-2 tabular-nums">
                    {currentBook.pages} pages
                    {currentBook.pdfSizeMB ? ` · ${currentBook.pdfSizeMB} MB` : ''}
                    {currentBook.editor ? ` · Ed. ${currentBook.editor}` : ''}
                  </span>
                )}
              </div>
              <h3 className="mt-2.5 font-album text-[26px] font-medium leading-[1.12] tracking-[-0.02em] text-espresso sm:text-[32px]">
                {currentBook.title}
              </h3>
              {currentBook.note && (
                <p className="mt-1.5 text-[15px] leading-relaxed text-ink-2">
                  {currentBook.note}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() =>
                  isReading && openedIndex === activeIndex
                    ? closeReading()
                    : openBook(activeIndex)
                }
                className="btn-press inline-flex min-h-[46px] items-center gap-2 rounded-full bg-espresso px-6 text-[14px] font-medium text-cream hover:bg-coral hover:text-espresso"
              >
                <span>
                  {isReading && openedIndex === activeIndex ? 'Close book' : 'Open & read'}
                </span>
              </button>

              {currentBook.pdfUrl && (
                <a
                  href={currentBook.pdfUrl}
                  download={!isExternalUrl(currentBook.pdfUrl)}
                  target={isExternalUrl(currentBook.pdfUrl) ? '_blank' : undefined}
                  rel="noreferrer"
                  aria-label={
                    isExternalUrl(currentBook.pdfUrl)
                      ? `Open ${currentBook.title} PDF on TCET website`
                      : `Download ${currentBook.title} PDF`
                  }
                  className="btn-press inline-flex min-h-[46px] items-center gap-1.5 rounded-full bg-coral px-5 font-mono-label text-[12px] font-medium text-espresso hover:bg-coral-hover"
                >
                  {isExternalUrl(currentBook.pdfUrl) ? (
                    <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
                  ) : (
                    <Download aria-hidden="true" className="h-3.5 w-3.5" />
                  )}
                  <span>{isExternalUrl(currentBook.pdfUrl) ? 'TCET PDF' : 'PDF'}</span>
                </a>
              )}
            </div>
          </div>

          {currentBook.chapters && currentBook.chapters.length > 0 && (
            <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-espresso/10 pt-4">
              <span className="mr-1 font-mono-label text-[11px] uppercase tracking-[0.08em] text-ink-2">
                Jump
              </span>
              {currentBook.chapters.map((chip) => {
                const isCurrentChip =
                  isReading &&
                  openedIndex === activeIndex &&
                  (isNarrow
                    ? mobilePage === chip.page
                    : curLeft === chip.page || curRight === chip.page);
                return (
                  <button
                    key={`${currentBook.id}-chip-${chip.page}`}
                    type="button"
                    onClick={() => jumpInsideActiveBook(chip.page)}
                    className={cn(
                      'btn-press min-h-[34px] rounded-full px-3.5 font-mono-label text-[12px] transition-colors',
                      isCurrentChip
                        ? 'bg-espresso text-cream'
                        : 'bg-[#F4EEE4] text-espresso hover:bg-coral/35',
                    )}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {archiveFooter && <div className="mt-4">{archiveFooter}</div>}
      </div>

      {/* Full-screen focused reading overlay (same live 3D leaf flip, max legibility) */}
      {isFullscreen && openedBook && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${openedBook.title} full-screen reader`}
          data-lenis-prevent
          className="fixed inset-0 z-[500] flex flex-col bg-[#16100C] text-cream"
        >
          <div className="flex items-center justify-between gap-3 border-b border-cream/12 px-4 py-3 sm:px-8">
            <div className="flex items-center gap-3 overflow-hidden">
              <span className="truncate font-album text-[18px] text-cream sm:text-[22px]">
                {openedBook.title}
              </span>
              <span className="shrink-0 rounded-full bg-cream/12 px-3 py-1 font-mono-label text-[12px] text-[#DCB155] tabular-nums">
                {pageLabel}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setIsFullscreen(false)}
              aria-label="Exit full-screen reader"
              className="btn-press inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-cream/25 bg-[#241A14] px-3.5 font-mono-label text-[12px] text-cream hover:bg-cream hover:text-espresso"
            >
              <Minimize2 aria-hidden="true" className="h-4 w-4" />
              <span>Exit</span>
            </button>
          </div>

          <div className="relative flex flex-1 items-center justify-center overflow-hidden py-5 sm:py-8">
            <FullscreenSpread
              book={openedBook}
              spreadIdx={spreadIdx}
              mobilePage={mobilePage}
              isNarrow={isNarrow}
              flipAnim={flipAnim}
              mobileFlip={mobileFlip}
              flipPhase={flipPhase}
              onPrev={() => triggerFlip('prev')}
              onNext={() => triggerFlip('next')}
              onClose={closeReading}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-cream/12 bg-[#1D140F] px-4 py-3 sm:px-8">
            <div className="flex flex-wrap items-center gap-1.5">
              {openedBook.chapters?.slice(0, 6).map((chip) => (
                <button
                  key={`fs-chip-${chip.page}`}
                  type="button"
                  onClick={() => jumpInsideActiveBook(chip.page)}
                  className={cn(
                    'btn-press min-h-[32px] rounded-full px-3 font-mono-label text-[11px]',
                    (isNarrow
                      ? mobilePage === chip.page
                      : curLeft === chip.page || curRight === chip.page)
                      ? 'bg-coral text-espresso'
                      : 'border border-cream/18 text-cream/85 hover:bg-cream/12',
                  )}
                >
                  {chip.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => triggerFlip('prev')}
                disabled={!canPrev}
                className="btn-press inline-flex min-h-[36px] items-center gap-1 rounded-full border border-cream/25 px-3.5 font-mono-label text-[12px] text-cream hover:bg-cream hover:text-espresso disabled:opacity-30"
              >
                <ChevronLeft aria-hidden="true" className="h-4 w-4" />
                <span>Prev</span>
              </button>
              <button
                type="button"
                onClick={() => triggerFlip('next')}
                disabled={!canNext}
                className="btn-press inline-flex min-h-[36px] items-center gap-1 rounded-full bg-coral px-3.5 font-mono-label text-[12px] font-semibold text-espresso hover:bg-cream disabled:opacity-30"
              >
                <span>Next</span>
                <ChevronRight aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

const SHELF_CSS = `
.ep-bc-stage {
  cursor: grab;
  user-select: none;
  touch-action: pan-y;
}
.ep-bc-stage:active {
  cursor: grabbing;
}
.ep-bc-stage[data-reading="true"] {
  cursor: default;
}

/* Signature Cue cue074 rotating-X close button */
.cue-close {
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.4s ease, transform 0.4s cubic-bezier(0.16, 1, 0.3, 1), border-color 0.3s ease;
}
.cue-close:hover {
  transform: scale(1.06);
  border-color: rgba(31, 11, 8, 0.36);
}
.cue-close.visible {
  opacity: 1;
  pointer-events: auto;
}
.cue-close-wrap {
  position: relative;
  width: 14px;
  height: 14px;
}
.cue-line {
  position: absolute;
  top: 50%;
  left: 0;
  width: 100%;
  height: 1.5px;
  background: #1F0B08;
  transition: transform 0.4s cubic-bezier(0.16, 1, 0.3, 1);
}
.cue-close.visible .cue-line-1 {
  transform: translateY(-50%) rotate(45deg);
}
.cue-close.visible .cue-line-2 {
  transform: translateY(-50%) rotate(-45deg);
}
.cue-close:hover .cue-line-1 {
  transform: translateY(-50%) rotate(135deg);
}
.cue-close:hover .cue-line-2 {
  transform: translateY(-50%) rotate(45deg);
}

.ep-bc-scene {
  position: absolute;
  inset: 0;
  perspective: 3000px;
  perspective-origin: 50% 52%;
  overflow: hidden;
  z-index: 20;
}

.ep-bc-track {
  position: absolute;
  bottom: 78px;
  left: 50%;
  transform-style: preserve-3d;
  will-change: transform;
}

.ep-bc-wrapper {
  position: absolute;
  bottom: 0;
  transform-style: preserve-3d;
  will-change: transform, opacity;
  cursor: pointer;
  outline: none;
}

.ep-bc-wrapper:focus-visible .ep-bc-front,
.ep-bc-wrapper:focus-visible .ep-bc-spine {
  box-shadow: 0 0 0 3px #F26B45;
}

.ep-bc-book {
  position: relative;
  width: 340px;
  transform-style: preserve-3d;
  transform-origin: left center;
}

.ep-bc-face {
  position: absolute;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.ep-bc-hinge {
  position: absolute;
  width: 340px;
  height: 100%;
  top: 0;
  left: 0;
  transform-origin: left center;
  transform-style: preserve-3d;
  will-change: transform;
  overflow: visible;
}

.ep-bc-front {
  width: 100%;
  height: 100%;
  top: 0;
  left: 0;
  border-radius: 0 4px 4px 0;
  box-shadow:
    inset 0 0 0 1px rgba(31, 11, 8, 0.12),
    10px 18px 34px rgba(31, 11, 8, 0.2);
}

.ep-bc-cover-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
  display: block;
}

.ep-bc-cover-crease {
  position: absolute;
  inset: 0;
  pointer-events: none;
  box-shadow:
    inset 10px 0 16px rgba(0, 0, 0, 0.22),
    inset 13px 0 0 rgba(255, 255, 255, 0.14),
    inset -3px 0 8px rgba(0, 0, 0, 0.12);
}

.ep-bc-cover-text {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  box-sizing: border-box;
  font-family: "DM Sans Variable", sans-serif;
  font-size: 20px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  text-align: center;
}

.ep-bc-inside {
  width: 100%;
  height: 100%;
  top: 0;
  left: 0;
  background: #FDFBF7;
  border-radius: 3px 0 0 3px;
  transform: rotateY(180deg) translateZ(1px);
  box-shadow:
    inset -18px 0 24px rgba(31, 11, 8, 0.14),
    inset 0 0 0 1px rgba(31, 11, 8, 0.14),
    -4px 0 0 #EBE3D5,
    -5px 0 0 rgba(31, 11, 8, 0.12),
    -8px 18px 42px rgba(20, 11, 7, 0.24);
}

.ep-bc-page {
  width: 338px;
  height: calc(100% - 2px);
  top: 1px;
  left: 1px;
  background: #FDFBF7;
  box-sizing: border-box;
  border-radius: 0 3px 3px 0;
  box-shadow:
    inset 18px 0 24px rgba(31, 11, 8, 0.14),
    inset 0 0 0 1px rgba(31, 11, 8, 0.14),
    4px 0 0 #EBE3D5,
    5px 0 0 rgba(31, 11, 8, 0.12),
    8px 18px 42px rgba(20, 11, 7, 0.24);
}

.ep-bc-back {
  width: 340px;
  height: 100%;
  top: 0;
  left: 0;
  border-radius: 4px 0 0 4px;
}

.ep-bc-spine {
  height: 100%;
  top: 0;
  transform: rotateY(-90deg);
  border-left: 1px solid rgba(255, 255, 255, 0.14);
  border-right: 1px solid rgba(0, 0, 0, 0.2);
  box-shadow:
    inset 5px 0 10px rgba(255, 255, 255, 0.12),
    inset -5px 0 12px rgba(0, 0, 0, 0.3);
  flex-direction: column;
  justify-content: space-between;
  padding: 20px 0 18px;
}

.ep-bc-spine-band {
  display: block;
  width: 100%;
  height: 3px;
  opacity: 0.9;
}
.ep-bc-spine-band-top {
  position: absolute;
  top: 18px;
  left: 0;
}
.ep-bc-spine-band-bottom {
  position: absolute;
  bottom: 40px;
  left: 0;
}

.ep-bc-spine-text {
  writing-mode: vertical-rl;
  text-orientation: mixed;
  transform: rotate(180deg);
  font-family: "Chivo Mono", ui-monospace, monospace;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.14em;
  white-space: nowrap;
  margin-top: 22px;
  margin-bottom: auto;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 1;
}

.ep-bc-spine-pages {
  font-family: "Chivo Mono", ui-monospace, monospace;
  font-size: 11px;
  letter-spacing: 0.06em;
  opacity: 0.8;
  font-variant-numeric: tabular-nums;
}

/* Layered paper edge texture via pure SVG data URI (zero CSS gradients) */
.ep-bc-pages {
  background-color: #EFE8DB;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='6' height='6' viewBox='0 0 6 6'%3E%3Crect x='0' y='0' width='1' height='6' fill='%231F0B08' fill-opacity='0.09'/%3E%3Crect x='3' y='0' width='1' height='6' fill='%231F0B08' fill-opacity='0.05'/%3E%3C/svg%3E");
}
.ep-bc-pages-right {
  height: calc(100% - 4px);
  top: 2px;
  transform: rotateY(90deg);
}
.ep-bc-pages-top {
  left: 0;
  transform: rotateX(90deg);
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='6' height='6' viewBox='0 0 6 6'%3E%3Crect x='0' y='0' width='6' height='1' fill='%231F0B08' fill-opacity='0.09'/%3E%3Crect x='0' y='3' width='6' height='1' fill='%231F0B08' fill-opacity='0.05'/%3E%3C/svg%3E");
}
.ep-bc-pages-bottom {
  left: 0;
  transform: rotateX(-90deg);
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='6' height='6' viewBox='0 0 6 6'%3E%3Crect x='0' y='0' width='6' height='1' fill='%231F0B08' fill-opacity='0.09'/%3E%3Crect x='0' y='3' width='6' height='1' fill='%231F0B08' fill-opacity='0.05'/%3E%3C/svg%3E");
}

/* Integrated 3D leaf-turn sheet */
.cue-spread {
  perspective: 2200px;
}
.cue-flip-sheet {
  transform-style: preserve-3d;
  transition: transform ${FLIP_DURATION_MS}ms cubic-bezier(0.24, 0.76, 0.22, 1);
  will-change: transform;
}
.cue-flip-face {
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
}
.cue-flip-back {
  transform: rotateY(180deg);
}

@media (max-width: 639px) {
  .ep-bc-track {
    bottom: 66px;
  }
  .ep-bc-scene {
    perspective: 2000px;
  }
  .ep-bc-spine-text {
    font-size: 10px;
    letter-spacing: 0.1em;
  }
}

@media (prefers-reduced-motion: reduce) {
  .ep-bc-wrapper,
  .ep-bc-book,
  .ep-bc-hinge,
  .cue-close,
  .cue-line,
  .cue-flip-sheet {
    transition: none !important;
  }
}
`;

export default BookCarousel3D;
