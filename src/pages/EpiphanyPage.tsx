import { useEffect, useMemo, useRef, useState } from 'react';
import '@fontsource/newsreader/400.css';
import '@fontsource/newsreader/500.css';
import '@fontsource/gochi-hand/400.css';
import { useSearchParams } from 'react-router-dom';
import { useSnapshot } from '@/hooks/useSnapshot';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useSiteContent } from '@/lib/cms-store';
import { resolveAssetUrl } from '@/lib/utils';
import { EpiphanyAlbumScroll } from '@/components/EpiphanyAlbumScroll';
import {
  MergeDriveStack,
  type MergeCategoryFilter,
  type MergeDriveItem,
  type MergePosterTone,
} from '@/components/MergeDriveStack';
import { OkoroFieldRoll } from '@/components/OkoroFieldRoll';
import {
  BookCarousel3D,
  type Book,
  type ShelfJumpRequest,
} from '@/components/ui/cue-3d-book-carousel-reading-mode';
import { Pause, Play } from 'lucide-react';
import {
  EdgeBlurMarqueeHero,
  type EdgeBlurMarqueeImage,
} from '@/components/ui/edge-blur-marquee-hero';

interface DriveMarqueeItem extends EdgeBlurMarqueeImage {
  pdfPages: string;
}

interface IndexEntryMeta {
  category: Exclude<MergeCategoryFilter, 'all' | 'reel'>;
  categoryLabel: string;
  tone: MergePosterTone;
  nestedTone: MergePosterTone;
  shortTitle: string;
  image: string;
  focusY?: string;
  videoSrc?: string;
  poster?: string;
}

const INDEX_ENTRY_META: Record<string, IndexEntryMeta> = {
  'p.31': {
    category: 'campus',
    categoryLabel: 'Campus',
    tone: 'red',
    nestedTone: 'amber',
    shortTitle: 'Karnival',
    image: '/images/p31_x2827.webp',
    focusY: '20%',
  },
  'p.32': {
    category: 'campus',
    categoryLabel: 'Campus',
    tone: 'amber',
    nestedTone: 'espresso',
    shortTitle: 'Trishool 3.0',
    image: '/images/p30_x2814.webp',
    focusY: '50%',
  },
  'p.33': {
    category: 'campus',
    categoryLabel: 'Campus',
    tone: 'sky',
    nestedTone: 'emerald',
    shortTitle: 'Membership',
    image: '/images/p33_x2847.webp',
    focusY: '35%',
  },
  'p.34': {
    category: 'campus',
    categoryLabel: 'Campus',
    tone: 'emerald',
    nestedTone: 'amber',
    shortTitle: 'Orientation',
    image: '/images/p34_x2850.webp',
    focusY: '35%',
  },
  'p.35': {
    category: 'schools',
    categoryLabel: 'Schools',
    tone: 'coral',
    nestedTone: 'amber',
    shortTitle: 'School Visits',
    image: '/images/drive/school-aug1-group.webp',
    focusY: '35%',
    videoSrc: '/videos/school-visit.mp4',
    poster: '/images/drive/poster-school-visit.webp',
  },
  'p.36': {
    category: 'campus',
    categoryLabel: 'Campus',
    tone: 'orchid',
    nestedTone: 'espresso',
    shortTitle: 'Pen & Pixel',
    image: '/images/drive/pen-pixel-lab.webp',
    focusY: '40%',
    videoSrc: '/videos/pen-and-pixel.mp4',
    poster: '/images/drive/poster-pen-and-pixel.webp',
  },
  'p.37': {
    category: 'campus',
    categoryLabel: 'Campus',
    tone: 'espresso',
    nestedTone: 'coral',
    shortTitle: 'Rakhi Stall',
    image: '/images/drive/rakhi-stall-lobby.webp',
    focusY: '40%',
    videoSrc: '/videos/rakhi-stall.mp4',
    poster: '/images/drive/poster-rakhi-stall.webp',
  },
  'p.38': {
    category: 'schools',
    categoryLabel: 'Schools',
    tone: 'amber',
    nestedTone: 'sky',
    shortTitle: 'Swachhata',
    image: '/images/drive/swachhata-drawings.webp',
    focusY: '40%',
  },
  'p.39': {
    category: 'schools',
    categoryLabel: 'Schools',
    tone: 'sky',
    nestedTone: 'coral',
    shortTitle: 'Save Art',
    image: '/images/p39_x2888.webp',
    focusY: '35%',
  },
  'p.40': {
    category: 'cultural',
    categoryLabel: 'Cultural',
    tone: 'red',
    nestedTone: 'emerald',
    shortTitle: 'Tiranga',
    image: '/images/drive/worli-tiranga-1.webp',
    focusY: '35%',
    videoSrc: '/videos/tiranga-rally.mp4',
    poster: '/images/drive/poster-tiranga-rally.webp',
  },
  'p.41': {
    category: 'cultural',
    categoryLabel: 'Cultural',
    tone: 'emerald',
    nestedTone: 'espresso',
    shortTitle: 'Bhajan',
    image: '/images/p41_x2896.webp',
    focusY: '35%',
    videoSrc: '/videos/epiphany-launch.mp4',
    poster: '/images/drive/poster-epiphany-launch.webp',
  },
};

const DRIVE_MARQUEE_ROWS: DriveMarqueeItem[][] = [
  [
    {
      src: '/images/drive/poster-pen-and-pixel.webp',
      videoSrc: '/videos/pen-and-pixel.mp4',
      alt: 'Pen & Pixel live reel, article writing and digital poster making',
      pdfPages: 'p.36',
    },
    {
      src: '/images/p31_x2827.webp',
      alt: 'Karnival pre-membership games, karaoke, and stand-up',
      pdfPages: 'p.31',
      focusY: 0.35,
    },
    {
      src: '/images/drive/school-aug1-group.webp',
      alt: 'Weekend school visit group photograph at Vidya Vikas School',
      pdfPages: 'p.35',
      focusY: 0.35,
    },
    {
      src: '/images/drive/poster-rakhi-stall.webp',
      videoSrc: '/videos/rakhi-stall.mp4',
      alt: 'Rakhi Stall live reel with Seva Vivek in the TCET lobby',
      pdfPages: 'p.37',
    },
    {
      src: '/images/drive/worli-tiranga-1.webp',
      alt: 'Worli Tiranga Rally volunteers carrying flags',
      pdfPages: 'p.40',
      focusY: 0.35,
    },
    {
      src: '/images/p34_x2850.webp',
      alt: 'EWT Orientation ceremony with faculty and chief guest',
      pdfPages: 'p.34',
      focusY: 0.35,
    },
    {
      src: '/images/drive/diwali-rows.webp',
      alt: 'Diwali gifting rows during school outreach',
      pdfPages: 'p.35',
      focusY: 0.4,
    },
  ],
  [
    {
      src: '/images/drive/poster-tiranga-rally.webp',
      videoSrc: '/videos/tiranga-rally.mp4',
      alt: 'Tiranga Rally live reel from campus awareness week',
      pdfPages: 'p.40',
      focusY: 0.35,
    },
    {
      src: '/images/p30_x2814.webp',
      alt: 'TCET-EWT core cohort photograph from Epiphany Vol. 8.1',
      pdfPages: 'p.32',
      focusY: 0.35,
    },
    {
      src: '/images/drive/swachhata-drawings.webp',
      alt: 'Swachhata Pakhwada student drawings at Matrubhumi School',
      pdfPages: 'p.38',
      focusY: 0.4,
    },
    {
      src: '/images/drive/poster-epiphany-launch.webp',
      videoSrc: '/videos/epiphany-launch.mp4',
      alt: 'Epiphany launch presentation live reel',
      pdfPages: 'p.41',
      focusY: 0.3,
    },
    {
      src: '/images/drive/rakhi-stall-lobby.webp',
      alt: 'Rakhi Stall set up inside the TCET lobby',
      pdfPages: 'p.37',
      focusY: 0.4,
    },
    {
      src: '/images/p39_x2888.webp',
      alt: 'Save Art Foundation sketching session at Vidya Vikas School',
      pdfPages: 'p.39',
      focusY: 0.35,
    },
    {
      src: '/images/drive/slp-day2-samvardhan.webp',
      alt: 'Student Leadership Program Samvardhan community training session',
      pdfPages: 'p.41',
      focusY: 0.35,
    },
  ],
  [
    {
      src: '/images/drive/poster-school-visit.webp',
      videoSrc: '/videos/school-visit.mp4',
      alt: 'Weekend school visit mentoring live reel',
      pdfPages: 'p.35',
      focusY: 0.35,
    },
    {
      src: '/images/p33_x2847.webp',
      alt: 'Membership Drive desk introducing students to EWT',
      pdfPages: 'p.33',
      focusY: 0.35,
    },
    {
      src: '/images/drive/pen-pixel-lab.webp',
      alt: 'Pen & Pixel digital poster making lab session',
      pdfPages: 'p.36',
      focusY: 0.4,
    },
    {
      src: '/images/drive/poster-team-photoshoot.webp',
      videoSrc: '/videos/team-photoshoot.mp4',
      alt: 'EWT cohort team photoshoot live reel',
      pdfPages: 'p.41',
      focusY: 0.28,
    },
    {
      src: '/images/p41_x2896.webp',
      alt: 'Bhajan Sandhya performance at the Gateway of India',
      pdfPages: 'p.41',
      focusY: 0.35,
    },
    {
      src: '/images/drive/matrubhumi-oct23-team.webp',
      alt: 'Matrubhumi School October outreach team group photo',
      pdfPages: 'p.35',
      focusY: 0.3,
    },
    {
      src: '/images/drive/diwali-gifts.webp',
      alt: 'Diwali gifts prepared for partner school students',
      pdfPages: 'p.35',
      focusY: 0.4,
    },
  ],
];

function pageUrl(template: string, pageNum: number): string {
  return template.replace('{nn}', String(pageNum).padStart(2, '0'));
}

function parseFirstPdfPage(spec: string, totalPages: number): number {
  const m = spec.match(/\d+/);
  if (!m) return 1;
  return Math.max(1, Math.min(totalPages, Number(m[0])));
}

function LaunchReelVideo() {
  const cms = useSiteContent();
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry?.isIntersecting) {
          el.play().catch(() => {});
        } else {
          el.pause();
        }
      },
      { rootMargin: '120px 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <video
      ref={ref}
      src={cms.pageImages.epiphanyLaunchVideo}
      poster={cms.pageImages.epiphanyLaunchPoster}
      muted
      loop
      playsInline
      controls
      preload="none"
      aria-label="Epiphany magazine presentation highlight clip"
      className="aspect-[9/14] max-h-[300px] w-full object-cover"
    />
  );
}

export default function EpiphanyPage() {
  const snapshot = useSnapshot();
  const { epiphany } = snapshot;
  const [searchParams] = useSearchParams();
  const queryPage = Number(searchParams.get('page') ?? '');

  const shelfBooks = useMemo<Book[]>(() => {
    const archiveStyles: Record<
      string,
      {
        id: string;
        order: number;
        badge: string;
        color: string;
        accentColor: string;
        textColor: string;
        spineW: number;
        h: number;
        rotZ: number;
        fallbackCover: string;
        fallbackInside: string;
        chapters: Array<{ label: string; page: number }>;
      }
    > = {
      '2020-21': {
        id: 'archive-2020-21',
        order: 1,
        badge: 'Archive · 2020-21',
        color: '#171C23',
        accentColor: '#F2C94C',
        textColor: '#F7EFE2',
        spineW: 44,
        h: 452,
        rotZ: -3.0,
        fallbackCover: '/images/epiphany_2020_21_cover.webp',
        fallbackInside: '/epiphany/archive/2020-21/page-02.webp',
        chapters: [
          { label: "Dean's Note p.2", page: 2 },
          { label: 'Midway p.25', page: 25 },
          { label: 'End p.50', page: 50 },
        ],
      },
      '2.1': {
        id: 'archive-2-1',
        order: 2,
        badge: 'Archive · 2021-22',
        color: '#2C698D',
        accentColor: '#B8E0F6',
        textColor: '#F7EFE2',
        spineW: 46,
        h: 462,
        rotZ: 1.6,
        fallbackCover: '/images/epiphany_2_1_cover.webp',
        fallbackInside: '/epiphany/archive/2-1/page-02.webp',
        chapters: [
          { label: 'About p.2', page: 2 },
          { label: 'Midway p.27', page: 27 },
          { label: 'End p.54', page: 54 },
        ],
      },
      'Ed. IV': {
        id: 'archive-2022-23',
        order: 3,
        badge: 'Archive · 2022-23',
        color: '#C2521F',
        accentColor: '#F8D57E',
        textColor: '#F7EFE2',
        spineW: 48,
        h: 458,
        rotZ: -1.8,
        fallbackCover: '/images/epiphany_2022_23_cover.webp',
        fallbackInside: '/epiphany/archive/2022-23/page-02.webp',
        chapters: [
          { label: 'About p.2', page: 2 },
          { label: 'Midway p.28', page: 28 },
          { label: 'End p.56', page: 56 },
        ],
      },
      '7.1': {
        id: 'archive-1',
        order: 4,
        badge: 'Archive · 2025-26',
        color: '#2A231E',
        accentColor: '#DCB155',
        textColor: '#F7EFE2',
        spineW: 52,
        h: 468,
        rotZ: 2.0,
        fallbackCover: '/images/epiphany_7_1_cover.webp',
        fallbackInside: '/epiphany/archive/7-1/page-02.webp',
        chapters: [
          { label: 'TOC p.2', page: 2 },
          { label: 'Editorial p.4', page: 4 },
          { label: 'Midway p.28', page: 28 },
          { label: 'End p.57', page: 57 },
        ],
      },
      '7.2': {
        id: 'archive-0',
        order: 5,
        badge: 'Archive · 2025-26',
        color: '#151920',
        accentColor: '#F26B45',
        textColor: '#F7EFE2',
        spineW: 38,
        h: 454,
        rotZ: -1.4,
        fallbackCover: '/images/epiphany_7_2_cover.webp',
        fallbackInside: '/epiphany/archive/7-2/page-02.webp',
        chapters: [
          { label: 'TOC p.2', page: 2 },
          { label: 'Midway p.16', page: 16 },
          { label: 'End p.33', page: 33 },
        ],
      },
    };

    const archivedBooks: Array<{ order: number; book: Book }> = epiphany.archive
      .filter((entry) => Boolean(entry.readerPages && entry.readerPageCount))
      .map((entry, idx) => {
        const volKey = entry.volume ?? entry.year;
        const style = archiveStyles[volKey];
        const totalPages = entry.pages ?? entry.readerPageCount ?? 1;
        const midPage = Math.max(2, Math.round(totalPages / 2));
        return {
          order: style?.order ?? 10 + idx,
          book: {
            id: style?.id ?? `archive-${volKey.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
            volume: entry.volume ?? entry.year,
            title: entry.title,
            year: entry.year,
            theme: entry.theme,
            note: entry.note,
            badge: style?.badge ?? `Archive · ${entry.year}`,
            pages: totalPages,
            pagesTemplate: entry.readerPages,
            pdfSizeMB: entry.pdfSizeMB ?? null,
            pdfUrl: entry.sourceUrl || undefined,
            color: style?.color ?? '#3B251C',
            accentColor: style?.accentColor ?? '#DCB155',
            textColor: style?.textColor ?? '#F7EFE2',
            spineW: style?.spineW ?? 44,
            h: style?.h ?? 456,
            rotZ: style?.rotZ ?? (idx % 2 === 0 ? -1.5 : 1.5),
            img: entry.coverImage ?? style?.fallbackCover,
            insideImg: entry.readerPages ? pageUrl(entry.readerPages, 2) : style?.fallbackInside,
            insideEyebrow: `Archive Issue · ${entry.year}`,
            chapters: style?.chapters ?? [
              { label: 'Page 2', page: 2 },
              { label: `Midway p.${midPage}`, page: midPage },
              { label: `End p.${totalPages}`, page: totalPages },
            ],
          },
        };
      });

    archivedBooks.sort((a, b) => a.order - b.order);

    const items = archivedBooks.map((item) => item.book);

    items.push({
      id: 'current',
      volume: epiphany.volume,
      title: `Epiphany Vol. ${epiphany.volume}`,
      year: epiphany.academicYear,
      theme: epiphany.theme,
      note: 'Latest 50-page printed edition featuring weekend schools, Karnival, Pen & Pixel, and 16 core leaders.',
      badge: `Current Issue · ${epiphany.academicYear}`,
      pages: epiphany.pages,
      pagesTemplate: '/epiphany/pages/page-{nn}.webp',
      pdfSizeMB: epiphany.pdfSizeMB,
      pdfUrl: resolveAssetUrl(epiphany.pdfFilename),
      editor: epiphany.author,
      color: '#556852',
      accentColor: '#DCB155',
      textColor: '#F7EFE2',
      spineW: 48,
      h: 482,
      isMain: true,
      img: epiphany.coverImage,
      insideImg: '/epiphany/pages/page-02.webp',
      insideEyebrow: `Current Issue · ${epiphany.academicYear}`,
      chapters: [
        { label: 'TOC p.2', page: 2 },
        { label: 'About p.3', page: 3 },
        { label: 'President p.28', page: 28 },
        { label: 'Karnival p.31', page: 31 },
        { label: 'Orientation p.34', page: 34 },
        { label: 'Rakhi p.37', page: 37 },
        { label: 'Bhajan p.41', page: 41 },
        { label: 'Team p.45', page: 45 },
      ],
    });

    return items;
  }, [epiphany]);

  const externalArchive = useMemo(
    () => epiphany.archive.filter((item) => !item.readerPages || !item.readerPageCount),
    [epiphany.archive],
  );

  const [jumpRequest, setJumpRequest] = useState<ShelfJumpRequest | null>(null);
  const [activeRowIndex, setActiveRowIndex] = useState(0);
  const [marqueePaused, setMarqueePaused] = useState(false);
  const [hasPickedFrame, setHasPickedFrame] = useState(false);
  const [indexFilter, setIndexFilter] = useState<MergeCategoryFilter>('all');

  usePageMeta(
    'Epiphany Vol. 8.1',
    'Education Today, Empowerment Tomorrow. An interactive 3D Epiphany bookshelf where you open and read all six editions (2020-21, Vol. 2.1, Edition IV, Vol. 7.1, Vol. 7.2, and Vol. 8.1) page by page, EWT Frames 35mm strip, and downloadable web PDFs.',
  );

  useEffect(() => {
    if (Number.isFinite(queryPage) && queryPage >= 1 && queryPage <= epiphany.pages) {
      setJumpRequest({ key: Date.now(), bookId: 'current', page: queryPage });
      const shelfEl = document.getElementById('epiphany-shelf');
      if (shelfEl) {
        window.setTimeout(() => {
          shelfEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 120);
      }
    }
  }, [queryPage, epiphany.pages]);

  function jumpToPage(pageNum: number, bookId = 'current') {
    const safe = Math.max(1, pageNum);
    setJumpRequest({ key: Date.now() + Math.random(), bookId, page: safe });
    const shelfEl = document.getElementById('epiphany-shelf');
    if (shelfEl) shelfEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  const mergeItems = useMemo<MergeDriveItem[]>(
    () =>
      epiphany.articleDriveIndex.map((row) => {
        const meta = INDEX_ENTRY_META[row.pdfPages] ?? {
          category: 'campus' as const,
          categoryLabel: 'Archive',
          tone: 'amber' as const,
          nestedTone: 'espresso' as const,
          shortTitle: row.title.split(' ')[0] ?? row.title,
          image: '/images/drive/school-aug1-group.webp',
          focusY: '40%',
        };
        return {
          id: `${row.pdfPages}-${row.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
          pdfPages: row.pdfPages,
          title: row.title,
          shortTitle: meta.shortTitle,
          date: row.date,
          note: row.note,
          route: row.route,
          category: meta.category,
          categoryLabel: meta.categoryLabel,
          tone: meta.tone,
          nestedTone: meta.nestedTone,
          image: meta.image,
          focusY: meta.focusY,
          videoSrc: meta.videoSrc,
          poster: meta.poster,
        };
      }),
    [epiphany.articleDriveIndex],
  );

  const indexCounts = useMemo(
    () => ({
      all: mergeItems.length,
      reel: mergeItems.filter((e) => Boolean(e.videoSrc)).length,
      campus: mergeItems.filter((e) => e.category === 'campus').length,
      schools: mergeItems.filter((e) => e.category === 'schools').length,
      cultural: mergeItems.filter((e) => e.category === 'cultural').length,
    }),
    [mergeItems],
  );

  const visibleMergeItems = useMemo(() => {
    if (indexFilter === 'all') return mergeItems;
    if (indexFilter === 'reel') return mergeItems.filter((e) => Boolean(e.videoSrc));
    return mergeItems.filter((e) => e.category === indexFilter);
  }, [mergeItems, indexFilter]);

  const activeRow =
    epiphany.articleDriveIndex[activeRowIndex] ?? epiphany.articleDriveIndex[0];

  const mainIndex = shelfBooks.findIndex((b) => b.isMain);

  return (
    <div className="overflow-x-clip bg-[#F8F5F1] text-espresso">
      {/* 1. Keepsake-inspired horizontal photo album scroll showcasing Epiphany Vol. 8.1 */}
      <EpiphanyAlbumScroll
        volume={epiphany.volume}
        pages={epiphany.pages}
        pdfFilename={epiphany.pdfFilename}
        pdfSizeMB={epiphany.pdfSizeMB}
        editor={epiphany.author}
        onJumpToPage={(pageNum) => jumpToPage(pageNum, 'current')}
      />

      {/* 2. Okoro Studio inspired 35mm waving filmstrip gallery for the remaining field photographs */}
      <OkoroFieldRoll onJumpToPage={(pageNum) => jumpToPage(pageNum, 'current')} />

      {/* 3. Interactive 3D Epiphany Bookshelf & integrated full-issue spread reader */}
      <BookCarousel3D
        books={shelfBooks}
        initialIndex={mainIndex !== -1 ? mainIndex : 0}
        jumpRequest={jumpRequest}
        archiveFooter={
          <div className="space-y-4">
            <div className="grid items-center gap-5 rounded-[24px] border border-espresso/12 bg-cream p-5 sm:grid-cols-12 sm:p-6">
              <div className="overflow-hidden rounded-[18px] bg-[#141414] sm:col-span-4 lg:col-span-3">
                <LaunchReelVideo />
              </div>
              <div className="sm:col-span-8 lg:col-span-9">
                <span className="inline-flex items-center rounded-full bg-coral px-3 py-1 font-mono-label text-[12px] font-medium text-espresso">
                  Launch Reel · From Drive
                </span>
                <h3 className="mt-3 font-album text-[26px] font-medium leading-tight text-espresso">
                  Epiphany magazine presentation
                </h3>
                <p className="mt-2 max-w-[54ch] text-[15px] leading-relaxed text-ink-2">
                  A short clip from our campus stage presentation introducing the printed student issue. Use the 3D bookshelf above to open and flip through all six editions page by page.
                </p>
              </div>
            </div>

            {externalArchive.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-espresso/12 bg-[#F5EDE0] px-5 py-4">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="rounded-full bg-espresso px-3 py-1 font-mono-label text-[12px] text-cream">
                    Earlier Archive
                  </span>
                  <p className="text-[14px] text-ink-2">
                    Looking for <strong className="font-medium text-espresso">{externalArchive[0].title}</strong>? {externalArchive[0].note}
                  </p>
                </div>
                <a
                  href={externalArchive[0].sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-press inline-flex min-h-[38px] items-center rounded-full border border-espresso/20 bg-cream px-4 font-mono-label text-[12px] font-medium text-espresso hover:bg-espresso hover:text-cream"
                >
                  Open 2021 PDF on TCET →
                </a>
              </div>
            )}
          </div>
        }
      />

      {/* 4. Scroll-driven WebGL event marquee with rotating EWT logo seal */}
      <section
        id="field-reel-marquee"
        aria-label="Event photos and live reels marquee"
        className="relative w-full bg-[#F7EFE2]"
      >
        <EdgeBlurMarqueeHero<DriveMarqueeItem>
          rowImages={DRIVE_MARQUEE_ROWS}
          rows={3}
          directions={['ltr', 'rtl', 'ltr']}
          speed={28}
          paused={marqueePaused}
          scrollSync
          scrollFactor={0.42}
          draggable
          dragMode="row"
          hoverPause={false}
          onCardClick={(item) => {
            const matchIdx = epiphany.articleDriveIndex.findIndex(
              (entry) => entry.pdfPages === item.pdfPages,
            );
            if (matchIdx !== -1) {
              setIndexFilter('all');
              setActiveRowIndex(matchIdx);
              setHasPickedFrame(true);
            }
          }}
          cardWidth={340}
          cardHeight={255}
          phoneCardWidth={168}
          phoneCardHeight={126}
          cardGap={24}
          rowGap={24}
          radius={22}
          sharp={52}
          curve={88}
          depth={68}
          blur={18}
          stretch={136}
          smear={52}
          rainbow={72}
          wobble={16}
          sideFade={5}
          edgeFade={10}
          backdrop={false}
          contentWidth={280}
          background="#F7EFE2"
          backdropColor="#F7EFE2"
          className="h-[400px] min-h-[380px] w-full sm:h-[600px] lg:h-[680px]"
        >
          <div className="mx-auto flex flex-col items-center justify-center">
            <a
              href="#article-drive-index"
              aria-label="Scroll to field index"
              className="group relative flex h-[188px] w-[188px] items-center justify-center rounded-full border border-espresso/12 bg-[#F7EFE2] shadow-[0_22px_56px_-18px_rgba(31,11,8,0.48)] transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-espresso sm:h-[224px] sm:w-[224px]"
            >
              {/* Circular typographic seal rotating automatically with scroll */}
              <svg
                viewBox="0 0 220 220"
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full will-change-transform"
                style={{ transform: 'rotate(var(--ebm-scroll-angle, 0deg))' }}
              >
                <defs>
                  <path
                    id="ewt-seal-ring-path"
                    d="M 110, 110 m -84, 0 a 84,84 0 1,1 168,0 a 84,84 0 1,1 -168,0"
                  />
                </defs>
                <circle
                  cx="110"
                  cy="110"
                  r="102"
                  fill="none"
                  stroke="#1F0B08"
                  strokeOpacity="0.1"
                  strokeWidth="1"
                />
                <text
                  fill="#1F0B08"
                  className="font-mono-label"
                  style={{ fontSize: 13, letterSpacing: '0.095em', fontWeight: 500 }}
                >
                  <textPath href="#ewt-seal-ring-path" startOffset="0%">
                    Epiphany Vol. 8.1 · Field Archive · 2026-27 · TCET-EWT ·
                  </textPath>
                </text>
              </svg>

              {/* Official full-color EWT emblem centered on a crisp tactile white plate */}
              <span className="relative flex h-[108px] w-[108px] items-center justify-center rounded-full border border-espresso/10 bg-[#FFFFFF] p-3 shadow-[0_8px_22px_-12px_rgba(31,11,8,0.28)] sm:h-[132px] sm:w-[132px] sm:p-4">
                <img
                  src="/images/brand/ewt-logo.png"
                  alt="TCET-EWT Extension Work Team"
                  width={168}
                  height={78}
                  decoding="async"
                  className="h-auto w-full object-contain"
                />
              </span>
            </a>

            <div className="mt-4 min-h-[32px] text-center">
              {hasPickedFrame && activeRow ? (
                <button
                  type="button"
                  onClick={() =>
                    jumpToPage(parseFirstPdfPage(activeRow.pdfPages, epiphany.pages))
                  }
                  className="btn-press inline-flex items-center gap-2 rounded-full border border-espresso/12 bg-[#F7EFE2] px-4 py-1.5 font-mono-label text-[13px] text-espresso shadow-[0_10px_24px_-12px_rgba(31,11,8,0.4)] hover:bg-coral"
                >
                  <span className="font-medium tabular-nums">{activeRow.pdfPages}</span>
                  <span>{activeRow.title}</span>
                  <span aria-hidden="true">→</span>
                </button>
              ) : (
                <span className="inline-flex items-center rounded-full border border-espresso/10 bg-[#F7EFE2] px-4 py-1 font-album text-[15px] text-espresso shadow-[0_10px_24px_-12px_rgba(31,11,8,0.38)]">
                  Vol. 8.1 · Scroll to spin
                </span>
              )}
            </div>
          </div>
        </EdgeBlurMarqueeHero>

        <button
          type="button"
          onClick={() => setMarqueePaused((prev) => !prev)}
          aria-label={marqueePaused ? 'Resume marquee and reels' : 'Pause marquee and reels'}
          aria-pressed={marqueePaused}
          className="btn-press absolute bottom-4 right-4 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full border border-espresso/15 bg-cream text-espresso shadow-[0_6px_18px_-10px_rgba(31,11,8,0.3)] hover:bg-espresso hover:text-cream sm:bottom-6 sm:right-6"
        >
          {marqueePaused ? (
            <Play className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Pause className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </section>

      {/* 5. Article-to-drive index: Merge-style bold overlapping poster stack */}
      <MergeDriveStack
        items={visibleMergeItems}
        allCount={mergeItems.length}
        counts={indexCounts}
        filter={indexFilter}
        activeIndex={Math.min(activeRowIndex, Math.max(0, visibleMergeItems.length - 1))}
        onFilterChange={(next) => {
          setIndexFilter(next);
          setActiveRowIndex(0);
        }}
        onActiveChange={(idx) => setActiveRowIndex(idx)}
        onOpenInBook={(pdfPages) => jumpToPage(parseFirstPdfPage(pdfPages, epiphany.pages))}
      />
    </div>
  );
}
