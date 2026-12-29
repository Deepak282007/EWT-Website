import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion, useScroll, useSpring, useTransform, useVelocity } from 'motion/react';
import { ArrowDown, ArrowRight, ArrowUpRight, Plus } from 'lucide-react';
import { useSnapshot } from '@/hooks/useSnapshot';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useLocalStorageState } from '@/hooks/useLocalStorageState';
import { EwtMemoryTunnel } from '@/components/EwtMemoryTunnel';
import { ScrollBlurLine } from '@/components/HaloEffects';
import { YearChapterSpread } from '@/components/YearChapterSpread';
import { SourceChip } from '@/components/SourceChip';
import { HeroCarousel, type HeroCarouselItem } from '@/components/ui/hero-carousel';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useSiteContent } from '@/lib/cms-store';
import { YEAR_JOURNEY_CHAPTERS } from '@/data/yearJourney';
import type { EventItem, LocalRsvp, TentativeCalendarRow } from '@/types/snapshot';
import { cn, downloadIcsFile } from '@/lib/utils';

const KiboCalendarView = lazy(async () => {
  const mod = await import('@/components/kibo-ui/calendar');
  function EmbeddedCalendar({
    events,
    tentative,
  }: {
    events: EventItem[];
    tentative: TentativeCalendarRow[];
  }) {
    const features = useMemo(() => {
      const completed = events
        .filter((e) => e.isoDate)
        .map((e) => ({
          id: e.id,
          name: e.title,
          startAt: new Date(`${e.isoDate}T09:00:00`),
          endAt: new Date(`${e.isoDate}T12:00:00`),
          status: { id: 'completed', name: 'Odd-Sem Completed', color: '#F25C1F' },
        }));
      const upcoming = tentative
        .filter((r) => r.isoDate)
        .map((r, idx) => ({
          id: `even-${idx}-${r.title}`,
          name: r.title,
          startAt: new Date(`${r.isoDate}T09:00:00`),
          endAt: new Date(`${r.endIsoDate ?? r.isoDate}T17:00:00`),
          status: { id: 'even-tentative', name: 'Even-Sem Tentative', color: '#FFB300' },
        }));
      return [...upcoming, ...completed];
    }, [events, tentative]);

    return (
      <mod.CalendarProvider
        locale="en-IN"
        defaultMonth={0}
        defaultYear={2027}
        className="rounded-[22px] border border-[#F5EFE2]/20 bg-[#F7EFE2] p-5 text-[#1F0B08]"
      >
        <mod.CalendarDate>
          <mod.CalendarDatePicker>
            <mod.CalendarMonthPicker />
            <mod.CalendarYearPicker start={2026} end={2027} />
          </mod.CalendarDatePicker>
          <mod.CalendarDatePagination />
        </mod.CalendarDate>
        <div className="mt-3 flex flex-wrap gap-4 font-mono-label text-[11.5px] text-[#5c4a3d]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#FFB300]" aria-hidden="true" />
            Even-Sem 2026-27 (Tentative)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#F25C1F]" aria-hidden="true" />
            Odd-Sem 2026 (Completed)
          </span>
        </div>
        <mod.CalendarHeader className="mt-2 font-mono-label text-[13px]" />
        <mod.CalendarBody features={features}>
          {({ feature }) => <mod.CalendarItem feature={feature} key={feature.id} />}
        </mod.CalendarBody>
      </mod.CalendarProvider>
    );
  }
  return { default: EmbeddedCalendar };
});

const RIBBON_TOP = [
  'Karnival',
  'Membership Drive',
  'Trishool 3.0',
  'Orientation',
  'School Visits',
  'Pen & Pixel',
];

const RIBBON_BOTTOM = [
  'Tiranga Rally',
  'Anti-Ragging Week',
  'Rakhi Stall',
  'Swachhata Pakhwada',
  'Save Art Foundation',
  'Bhajan Sandhya',
  'Diwali Gifting',
  'SLP Samvardhan',
];

const IMPACT_ROWS = [
  {
    figure: '50-100',
    title: 'Children mentored each month',
    detail: 'Weekend homework, alphabet practice, sketching, and games at Vidya Vikas and Matrubhumi School. Published in Epiphany Vol. 8.1 p.3.',
  },
  {
    figure: '12+',
    title: 'Chapters on record this year',
    detail: 'From Karnival on 3 July through Gateway of India on 1 October, plus the SLP Samvardhan, Diwali, and 23 October Drive field archive.',
  },
  {
    figure: '6 reels',
    title: 'Real event videos, live in-page',
    detail: 'Lazy-streamed MP4 loops from weekend classrooms, Pen & Pixel, Seva Vivek Rakhi Stall, Tiranga Rally, team shoot, and Epiphany launch.',
  },
  {
    figure: '300 pg',
    title: 'Six Epiphany issues preserved',
    detail: '2020-21, Vol. 2.1, Edition IV, Vol. 7.1, Vol. 7.2, and current Vol. 8.1 open to read on /epiphany with page citations.',
  },
] as const;

const MONTH_STOPS = [
  { label: 'Prologue', target: 'prologue', month: 'PROLOGUE' },
  { label: 'Jul', target: 'ch-01-karnival', month: 'JUL' },
  { label: 'Aug', target: 'ch-05-school-visits', month: 'AUG' },
  { label: 'Sep', target: 'ch-09-swachhata', month: 'SEP' },
  { label: 'Oct', target: 'ch-11-bhajan-sandhya', month: 'OCT' },
  { label: 'Calendar', target: 'drops', month: 'CALENDAR' },
] as const;

const PROGRAMME_IMAGES: Record<string, [string, string]> = {
  'vidya-vikas': ['/images/drive/school-aug1-group.webp', '/images/p35_x2859.webp'],
  'ashram-visit': ['/images/drive/slp-day2-samvardhan.webp', '/images/p34_x2850.webp'],
  'awareness-outreach': ['/images/drive/worli-tiranga-1.webp', '/images/p41_x2896.webp'],
};

const SATURDAY_NOTES = [
  { label: 'Morning briefing', value: '9:00 AM · TCET A Block' },
  { label: 'Partner schools', value: 'Vidya Vikas & Matrubhumi' },
  { label: 'Ashram rhythm', value: '2nd & 3rd Saturday precedent' },
  { label: 'Campus drives', value: 'Stalls, street plays & essays' },
  { label: 'Write to join', value: 'tcetewt@gmail.com', href: 'mailto:tcetewt@gmail.com' },
] as const;

const FAQ_ITEMS = [
  {
    q: 'Do I have to attend every single Saturday?',
    a: 'No. We publish the even-semester calendar early and confirm weekend slots beforehand so you can sign up around exams and labs.',
  },
  {
    q: 'How do RSVPs on the calendar work?',
    a: 'Every RSVP saves cleanly on this device and gives you an instant .ics download so the drive drops straight into your phone calendar.',
  },
  {
    q: 'Where do the achievement numbers and reels come from?',
    a: 'Every figure links back to Epiphany Vol. 8.1 (p.3 and p.30-41), the TCET EWT page, or our chapter Drive archive. Tentative rows stay clearly stamped until faculty confirm.',
  },
  {
    q: 'Can first-year students join mid-semester?',
    a: 'Yes. Start with a single Saturday school visit or lobby stall to meet the 16 core leads before committing to a full semester track.',
  },
] as const;

type CalendarFilter = 'all' | 'dated' | 'tentative' | 'recurring';
const RSVP_STORAGE_KEY = 'ewt_calendar_rsvps_v1';

interface WorkHubPageProps {
  initialSection?: 'process' | 'achievements' | 'programmes' | 'drops' | 'saturdays';
}

function KineticLine({
  text,
  delayBase = 0,
  className,
}: {
  text: string;
  delayBase?: number;
  className?: string;
}) {
  const reduced = Boolean(useReducedMotion());
  let charCursor = 0;
  const words = text.split(' ');
  return (
    <span className={cn('block', className)} aria-label={text}>
      {words.map((word, wIdx) => (
        <span key={`${text}-w-${wIdx}`} className="inline-block overflow-hidden whitespace-nowrap pb-[0.12em] pt-[0.04em] -mb-[0.12em] -mt-[0.04em]">
          {word.split('').map((ch, cIdx) => {
            const idx = charCursor++;
            return (
              <motion.span
                key={`${text}-${wIdx}-${cIdx}`}
                aria-hidden="true"
                className="inline-block origin-bottom-left"
                initial={reduced ? undefined : { opacity: 0, y: '112%', rotate: 7, filter: 'blur(10px)' }}
                animate={reduced ? undefined : { opacity: 1, y: '0%', rotate: 0, filter: 'blur(0px)' }}
                transition={
                  reduced
                    ? { duration: 0 }
                    : {
                        duration: 0.95,
                        delay: delayBase + idx * 0.026,
                        ease: [0.16, 1, 0.3, 1],
                      }
                }
              >
                {ch}
              </motion.span>
            );
          })}
          {wIdx < words.length - 1 && (
            <span aria-hidden="true" className="inline-block">
              {'\u00A0'}
            </span>
          )}
        </span>
      ))}
    </span>
  );
}

export default function WorkHubPage({ initialSection }: WorkHubPageProps) {
  const snapshot = useSnapshot();
  const cms = useSiteContent();
  const journeyChapters = cms.journeyChapters;
  const whCopy = cms.pages.workHub;
  const heroSlides: HeroCarouselItem[] = useMemo(
    () =>
      journeyChapters.slice(0, 11).map((ch) => ({
        id: ch.id,
        title: ch.title.includes(' ')
          ? `${ch.title.split(' ').slice(0, Math.ceil(ch.title.split(' ').length / 2)).join(' ')}\n${ch.title.split(' ').slice(Math.ceil(ch.title.split(' ').length / 2)).join(' ')}`
          : ch.title,
        image: ch.photos[0]?.src ?? '/images/hero-editorial.webp',
        alt: ch.photos[0]?.alt ?? ch.title,
        credit: `CH. ${ch.num} · ${ch.partner.toUpperCase()}`,
        meta: [ch.date.toUpperCase(), ch.month, 'MUMBAI'],
        href: ch.route,
        ctaLabel: ch.ctaLabel ?? 'Read chapter',
        accent: ch.accent,
      })),
    [journeyChapters],
  );
  const ribbonTop = whCopy.ribbonTop.length > 0 ? whCopy.ribbonTop : RIBBON_TOP;
  const ribbonBottom = whCopy.ribbonBottom.length > 0 ? whCopy.ribbonBottom : RIBBON_BOTTOM;
  const rootRef = useRef<HTMLDivElement>(null);
  const reduced = Boolean(useReducedMotion());

  const [activeChapterId, setActiveChapterId] = useState<string>(journeyChapters[0]?.id ?? YEAR_JOURNEY_CHAPTERS[0].id);
  const [navStage, setNavStage] = useState<string>('PROLOGUE');
  const [activeProgIdx, setActiveProgIdx] = useState(0);
  const [hoveredRow, setHoveredRow] = useState<number | null>(null);
  const [filter, setFilter] = useState<CalendarFilter>('all');
  const [showMonthGrid, setShowMonthGrid] = useState(false);
  const [rsvps, setRsvps] = useLocalStorageState<LocalRsvp[]>(RSVP_STORAGE_KEY, []);
  const [activeEvent, setActiveEvent] = useState<EventItem | null>(null);
  const [rsvpName, setRsvpName] = useState('');
  const [rsvpContact, setRsvpContact] = useState('');
  const [rsvpRole, setRsvpRole] = useState<'Volunteer' | 'Attendee' | 'Observer'>('Volunteer');
  const [rsvpDone, setRsvpDone] = useState(false);

  const activeChapter = useMemo(
    () => journeyChapters.find((c) => c.id === activeChapterId) ?? journeyChapters[0] ?? YEAR_JOURNEY_CHAPTERS[0],
    [journeyChapters, activeChapterId],
  );

  const { scrollY, scrollYProgress } = useScroll();
  const progressScale = useSpring(scrollYProgress, {
    stiffness: 140,
    damping: 30,
    restDelta: 0.001,
  });
  const scrollVelocity = useVelocity(scrollY);
  const smoothVelocity = useSpring(scrollVelocity, { stiffness: 120, damping: 24 });
  const marqueeSkew = useTransform(smoothVelocity, [-2400, 2400], reduced ? [0, 0] : [8, -8]);
  const heroParallaxY = useTransform(scrollY, [0, 900], reduced ? [0, 0] : [0, 52]);
  const heroOpacity = useTransform(scrollY, [0, 720], reduced ? [1, 1] : [1, 0.18]);

  usePageMeta(
    'Our Work, Stories & Calendar',
    'A 3D year-long journey through all 12 TCET-EWT chapters, 6 live video reels, Drive photo archives, recurring outreach, and the 2026-27 calendar.',
  );

  const handleChapterActive = useCallback((id: string) => {
    setActiveChapterId(id);
    const ch = journeyChapters.find((c) => c.id === id);
    if (ch) setNavStage(ch.month === 'BEYOND' ? 'OCT' : ch.month);
  }, [journeyChapters]);

  // Track prologue and calendar sections so the bottom month pill always matches the viewport
  useEffect(() => {
    const ids = [
      { id: 'prologue', stage: 'PROLOGUE' },
      { id: 'drops', stage: 'CALENDAR' },
    ];
    const observers: IntersectionObserver[] = [];
    for (const item of ids) {
      const el = document.getElementById(item.id);
      if (!el) continue;
      const obs = new IntersectionObserver(
        ([entry]) => {
          if (entry?.isIntersecting) {
            setNavStage(item.stage);
            if (item.id === 'prologue') {
              setActiveChapterId(YEAR_JOURNEY_CHAPTERS[0].id);
            }
          }
        },
        { rootMargin: '-35% 0px -35% 0px', threshold: 0 },
      );
      obs.observe(el);
      observers.push(obs);
    }
    return () => observers.forEach((o) => o.disconnect());
  }, []);

  // Honor /stories and /calendar initialSection shortcuts
  useEffect(() => {
    if (!initialSection) return;
    const t = window.setTimeout(() => {
      const el = document.getElementById(initialSection);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 160);
    return () => window.clearTimeout(t);
  }, [initialSection]);

  const scrollToId = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  function openRsvp(event: EventItem) {
    setActiveEvent(event);
    setRsvpDone(false);
    setRsvpName('');
    setRsvpContact('');
    setRsvpRole('Volunteer');
  }

  function handleRsvpSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!activeEvent || rsvpName.trim().length < 2 || rsvpContact.trim().length < 5) return;
    const record: LocalRsvp = {
      eventId: activeEvent.id,
      eventTitle: activeEvent.title,
      date: activeEvent.date,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setRsvps((prev) => [record, ...prev.filter((item) => item.eventId !== activeEvent.id)]);
    setRsvpDone(true);
  }

  const datedEvents = snapshot.events;
  const showDated = filter === 'all' || filter === 'dated';
  const showTentative = filter === 'all' || filter === 'tentative' || filter === 'recurring';
  const tentativeRows =
    filter === 'recurring'
      ? snapshot.calendarTentative.filter((row) => row.category === 'recurring')
      : snapshot.calendarTentative;
  const rsvpIds = new Set(rsvps.map((r) => r.eventId));
  const activeProg = snapshot.programmes[activeProgIdx] ?? snapshot.programmes[0];
  const progPair =
    cms.pageImages.programmeCards[activeProg?.slug ?? ''] ??
    PROGRAMME_IMAGES[activeProg?.slug ?? ''] ?? [
      '/images/drive/school-aug1-group.webp',
      '/images/p35_x2859.webp',
    ];

  return (
    <div
      ref={rootRef}
      style={{ backgroundColor: activeChapter.bgColor }}
      className="relative min-h-svh overflow-x-clip text-[#F5EFE2] transition-colors duration-700 ease-out"
    >
      {/* Top 3px live scroll progress indicator */}
      <motion.div
        aria-hidden="true"
        style={{ scaleX: progressScale, backgroundColor: activeChapter.accent }}
        className="fixed inset-x-0 top-0 z-50 h-[3px] origin-left"
      />

      {/* True Three.js WebGL 3D fly-through corridor (event-synced unique EWT photos + fog sync) */}
      <EwtMemoryTunnel bgColor={activeChapter.bgColor} accent={activeChapter.accent} />

      {/* Live chapter progress HUD on wide desktop during the 12-chapter fly-through */}
      {navStage !== 'PROLOGUE' && navStage !== 'CALENDAR' && (
        <div
          aria-live="polite"
          className="fixed bottom-5 left-6 z-30 hidden items-center gap-2.5 rounded-full border border-[#F5EFE2]/20 bg-[#12100E]/90 px-4 py-2 font-mono-label text-[11.5px] text-[#F5EFE2]/90 shadow-[0_12px_32px_rgba(0,0,0,0.4)] xl:flex"
        >
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: activeChapter.accent }}
            aria-hidden="true"
          />
          <span className="tabular-nums font-semibold">{activeChapter.num} / 12</span>
          <span className="text-[#F5EFE2]/45">·</span>
          <span className="uppercase tracking-[0.06em]">{activeChapter.title}</span>
        </div>
      )}

      {/* Desktop quick-jump month dock */}
      <nav
        aria-label="Year journey months"
        className="fixed bottom-5 left-1/2 z-30 hidden -translate-x-1/2 items-center gap-1 rounded-full border border-[#F5EFE2]/20 bg-[#12100E]/92 p-1.5 shadow-[0_14px_40px_rgba(0,0,0,0.45)] md:flex"
      >
        {MONTH_STOPS.map((stop) => {
          const isCurrent = navStage === stop.month;
          return (
            <button
              key={stop.label}
              type="button"
              onClick={() => scrollToId(stop.target)}
              className={cn(
                'whitespace-nowrap rounded-full px-3.5 py-1.5 font-mono-label text-[11.5px] font-medium uppercase tracking-[0.06em] transition-colors',
                isCurrent
                  ? 'text-[#141210]'
                  : 'text-[#F5EFE2]/75 hover:bg-[#F5EFE2]/12 hover:text-[#F5EFE2]',
              )}
              style={isCurrent ? { backgroundColor: activeChapter.accent } : undefined}
            >
              {stop.label}
            </button>
          );
        })}
      </nav>

      {/* Main content layer hovering cleanly above the 3D tunnel */}
      <div className="relative z-10">
        {/* ACT 0: HALO-STYLE GIANT KINETIC 3D OPENING */}
        <section
          id="prologue"
          aria-labelledby="journey-hero-title"
          className="relative flex min-h-svh flex-col justify-between pb-14 pt-[104px] sm:pb-24 sm:pt-[128px] lg:pt-[142px]"
        >
          <motion.div
            style={{ y: heroParallaxY, opacity: heroOpacity }}
            className="spread flex flex-1 flex-col justify-center"
          >
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="inline-flex min-h-[28px] items-center rounded-full px-3.5 font-mono-label text-[11.5px] font-semibold uppercase tracking-[0.08em] text-[#141210] sm:text-[12px]"
                style={{ backgroundColor: activeChapter.accent }}
              >
                Year in Motion · 2026-27
              </span>
              <span className="inline-flex min-h-[28px] items-center rounded-full border border-[#F5EFE2]/25 bg-[#0E0D0C]/55 px-3 font-mono-label text-[11px] text-[#F5EFE2]/90 sm:text-[12px]">
                12 chapters · 6 reels · Drive archive
              </span>
            </div>

            <h1
              id="journey-hero-title"
              className="mt-6 font-kf text-[clamp(2.2rem,7.2vw,6.8rem)] leading-[0.9] tracking-[-0.035em] text-[#F5EFE2]"
              style={{ perspective: '1000px' }}
            >
              <ScrollBlurLine>
                <KineticLine text={whCopy.prologueLine1} delayBase={0.04} />
              </ScrollBlurLine>
              <ScrollBlurLine>
                <KineticLine text={whCopy.prologueLine2} delayBase={0.22} />
              </ScrollBlurLine>
              <ScrollBlurLine>
                <span className="block font-serif-editorial text-[clamp(2.65rem,8.4vw,7.8rem)] font-medium italic normal-case leading-[0.95] tracking-[-0.025em] text-[#FF5A2A]">
                  {whCopy.prologueAccent}
                </span>
              </ScrollBlurLine>
            </h1>

            <div className="mt-10 flex flex-col justify-between gap-6 border-t border-[#F5EFE2]/20 pt-7 lg:flex-row lg:items-end">
              <p className="max-w-[52ch] rounded-[16px] border border-[#F5EFE2]/14 bg-[#0C0A09]/76 px-5 py-3.5 text-[16.5px] leading-[1.6] text-[#F5EFE2]/92 sm:text-[18px]">
                {whCopy.prologueSub}
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => scrollToId('process')}
                  className="inline-flex min-h-[50px] items-center gap-2 rounded-full bg-[#FF5A2A] px-6 text-[15px] font-semibold text-[#141210] transition-transform duration-200 hover:scale-[1.03] active:scale-[0.98]"
                >
                  <span>Start the journey</span>
                  <ArrowDown className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollToId('drops')}
                  className="inline-flex min-h-[50px] items-center gap-2 rounded-full border border-[#F5EFE2]/32 bg-[#12100E]/65 px-6 text-[15px] font-medium text-[#F5EFE2] transition-colors hover:bg-[#F5EFE2] hover:text-[#141210]"
                >
                  <span>Jump to calendar</span>
                </button>
              </div>
            </div>
          </motion.div>

          <div className="spread mt-10 flex items-center justify-between font-mono-label text-[12px] text-[#F5EFE2]/65">
            <span>Scroll down to fly through the archive ↓</span>
            <span className="hidden sm:inline">Jul 2026 → Oct 2026 &amp; Beyond</span>
          </div>
        </section>

        {/* TILTED DUAL KINETIC MARQUEE RIBBONS (Halo signature velocity skew!) */}
        <section
          aria-label="Chapter lineup ticker"
          className="journey-marquee-band relative overflow-hidden py-10 sm:py-14"
        >
          <motion.div
            style={{ skewX: marqueeSkew }}
            className="-mx-6 -rotate-[2deg] border-y border-[#F5EFE2]/18 bg-[#FF5A2A] py-3.5 text-[#141210] shadow-[0_12px_32px_rgba(0,0,0,0.3)] sm:py-4"
          >
            <div className="journey-marquee-track-left flex w-max items-center gap-10 whitespace-nowrap font-kf text-[clamp(1.1rem,2.4vw,1.9rem)] uppercase tracking-[-0.02em]">
              {[...ribbonTop, ...ribbonTop, ...ribbonTop, ...ribbonTop].map((item, i) => (
                <span key={`top-${i}`} className="inline-flex items-center gap-10">
                  <span>{item}</span>
                  <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-[#141210]" />
                </span>
              ))}
            </div>
          </motion.div>

          <motion.div
            style={{ skewX: marqueeSkew }}
            className="-mx-6 mt-3 rotate-[1.4deg] border-y border-[#F5EFE2]/22 bg-[#141210] py-3.5 text-[#F5EFE2] sm:py-4"
          >
            <div className="journey-marquee-track-right flex w-max items-center gap-10 whitespace-nowrap font-kf text-[clamp(1.05rem,2.2vw,1.7rem)] uppercase tracking-[-0.02em]">
              {[...ribbonBottom, ...ribbonBottom, ...ribbonBottom, ...ribbonBottom].map((item, i) => (
                <span key={`bot-${i}`} className="inline-flex items-center gap-10">
                  <span>{item}</span>
                  <span aria-hidden="true" className="h-2 w-2 rotate-45 bg-[#FF5A2A]" />
                </span>
              ))}
            </div>
          </motion.div>
        </section>

        {/* INTERACTIVE FILMSTRIP PREVIEW DECK (HeroCarousel 21st.dev showcase!) */}
        <section
          aria-label="Interactive chapter reel selector"
          className="relative my-10 border-y border-[#F5EFE2]/16 sm:my-14"
        >
          <div className="h-[78svh] min-h-[540px] max-h-[800px] w-full">
            <HeroCarousel
              items={heroSlides}
              defaultIndex={4}
              brand="CHAPTER REEL · 01 TO 11"
              autoplay
              autoplayDelay={5200}
            />
          </div>
        </section>

        {/* ACT I -> III: ALL 12 EVENTS ONE BY ONE */}
        <section id="process" aria-labelledby="chapters-intro-heading" className="relative">
          <div className="spread pb-6 pt-16 sm:pt-24">
            <p className="font-mono-label text-[13px]" style={{ color: activeChapter.accent }}>
              Chronological Documentary · 12 Chapters
            </p>
            <h2
              id="chapters-intro-heading"
              className="mt-3 max-w-[18ch] font-zine text-[clamp(2.3rem,5vw,4.5rem)] font-extrabold leading-[0.95] tracking-[-0.035em] text-[#F5EFE2]"
            >
              <ScrollBlurLine>From July kickoff</ScrollBlurLine>
              <ScrollBlurLine>
                to the{' '}
                <span className="font-brush font-normal tracking-[0.01em] text-[#FF5A2A]">
                  Gateway stage.
                </span>
              </ScrollBlurLine>
            </h2>
            <p className="mt-4 max-w-[54ch] text-[16px] leading-relaxed text-[#F5EFE2]/78">
              Every chapter below holds its own Drive photographs, live video reels, page citations, and click-to-zoom lightbox plates. Watch the room shift colour as you travel through the year.
            </p>
          </div>

          {journeyChapters.map((chapter) => (
            <YearChapterSpread
              key={chapter.id}
              chapter={chapter}
              onActive={handleChapterActive}
            />
          ))}
        </section>

        {/* HALO-STYLE FULL-BLEED GIANT KINETIC NUMBERS LEDGER (#achievements) */}
        <section
          id="achievements"
          aria-labelledby="achievements-heading"
          className="relative border-t border-[#F5EFE2]/18 py-20 sm:py-28 lg:py-32"
        >
          <div className="spread pb-12">
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
              <div>
                <p className="font-mono-label text-[13px] text-[#FF5A2A]">
                  Verified ledger · Epiphany Vol. 8.1
                </p>
                <h2
                  id="achievements-heading"
                  className="mt-3 font-zine text-[clamp(2.2rem,5vw,4.4rem)] font-extrabold leading-[0.95] tracking-[-0.035em] text-[#F5EFE2]"
                >
                  <ScrollBlurLine>Fewer promises.</ScrollBlurLine>
                  <ScrollBlurLine>
                    <span className="font-brush font-normal tracking-[0.01em] text-[#FF5A2A]">
                      More Saturdays.
                    </span>
                  </ScrollBlurLine>
                </h2>
              </div>
              <Link
                to="/epiphany"
                className="inline-flex min-h-[48px] w-fit items-center gap-2 rounded-full bg-[#F5EFE2] px-6 font-display text-[15px] font-bold text-[#141210] transition-transform hover:scale-[1.03]"
              >
                <span>Open Epiphany 8.1</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Full-bleed edge-to-edge Halo strips with massive ultra-wide extended sans numerals */}
          <div className="w-full divide-y divide-[#F5EFE2]/16 border-y border-[#F5EFE2]/18 bg-[#0C0A09]/76">
            {IMPACT_ROWS.map((row) => (
              <motion.article
                key={row.figure}
                tabIndex={0}
                initial={reduced ? undefined : { opacity: 0, y: 20 }}
                whileInView={reduced ? undefined : { opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.35 }}
                transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                className="group relative w-full transition-colors duration-300 ease-out hover:bg-[#F5EFE2] focus-visible:bg-[#F5EFE2] focus-visible:outline-none"
              >
                <div className="spread grid items-center gap-4 py-9 sm:py-12 lg:grid-cols-12 lg:gap-10">
                  <p className="whitespace-nowrap font-mega-num text-[clamp(2.9rem,6.4vw,6.2rem)] uppercase text-[#F5EFE2] transition-colors duration-300 group-hover:text-[#D63F14] group-focus-visible:text-[#D63F14] lg:col-span-6">
                    {row.figure}
                  </p>
                  <div className="relative lg:col-span-6">
                    <span
                      aria-hidden="true"
                      className="absolute -left-5 top-2.5 h-2.5 w-2.5 rounded-full bg-[#FF5A2A] opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100"
                    />
                    <h3 className="font-display text-[clamp(1.35rem,2.2vw,1.9rem)] font-bold leading-[1.18] tracking-[-0.025em] text-[#F5EFE2] transition-colors duration-300 group-hover:text-[#D63F14] group-focus-visible:text-[#D63F14]">
                      {row.title}
                    </h3>
                    <p className="mt-2 max-w-[52ch] font-sans text-[15.5px] leading-[1.58] text-[#F5EFE2]/80 transition-colors duration-300 group-hover:text-[#2B140E] group-focus-visible:text-[#2B140E]">
                      {row.detail}
                    </p>
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        </section>

        {/* RECURRING OUTREACH (#programmes) */}
        <section
          id="programmes"
          aria-labelledby="programmes-heading"
          className="relative border-t border-[#F5EFE2]/16 bg-[#14110E]/54 py-20 sm:py-28 lg:py-32"
        >
          <div className="spread grid items-center gap-12 lg:grid-cols-12">
            <div className="rounded-[24px] border border-[#F5EFE2]/14 bg-[#0D0B0A]/86 p-6 shadow-[0_20px_56px_rgba(0,0,0,0.42)] sm:p-8 lg:col-span-6">
              <p className="font-mono-label text-[13px] text-[#EBB736]">
                Recurring programmes
              </p>
              <h2
                id="programmes-heading"
                className="mt-3 font-zine text-[clamp(2.15rem,4.4vw,3.9rem)] font-extrabold leading-[0.96] tracking-[-0.035em] text-[#F5EFE2]"
              >
                {whCopy.recurringHeading}{' '}
                <span className="mt-1 inline-block text-[#EBB736]">
                  {whCopy.recurringSub}
                </span>
              </h2>

              <div className="mt-7 flex flex-wrap gap-2" role="tablist" aria-label="Recurring programmes">
                {snapshot.programmes.map((prog, idx) => {
                  const selected = idx === activeProgIdx;
                  return (
                    <button
                      key={prog.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setActiveProgIdx(idx)}
                      className={cn(
                        'min-h-[40px] rounded-full border px-4 text-[14px] font-medium transition-colors',
                        selected
                          ? 'border-[#FF5A2A] bg-[#FF5A2A] text-[#141210]'
                          : 'border-[#F5EFE2]/24 bg-[#0E0D0C]/50 text-[#F5EFE2]/82 hover:border-[#F5EFE2]/60',
                      )}
                    >
                      {prog.title}
                    </button>
                  );
                })}
              </div>

              {activeProg && (
                <div className="mt-7 space-y-4">
                  <p className="max-w-[48ch] text-[18px] leading-relaxed text-[#F5EFE2]/88">
                    {activeProg.purpose}
                  </p>
                  <div className="grid gap-3 border-t border-[#F5EFE2]/16 pt-5 sm:grid-cols-2">
                    <div>
                      <p className="font-mono-label text-[11.5px] uppercase tracking-[0.08em] text-[#F5EFE2]/55">
                        Partners
                      </p>
                      <p className="mt-1 text-[15px] text-[#F5EFE2]">{activeProg.partners}</p>
                    </div>
                    <div>
                      <p className="font-mono-label text-[11.5px] uppercase tracking-[0.08em] text-[#F5EFE2]/55">
                        Schedule
                      </p>
                      <p className="mt-1 text-[15px] text-[#F5EFE2]">{activeProg.schedule}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-4 pt-2">
                    <Link
                      to={
                        activeProg.slug === 'awareness-outreach'
                          ? '/stories/awareness'
                          : '/stories/school-visits'
                      }
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#F5EFE2]/35 px-5 text-[14.5px] font-medium text-[#F5EFE2] transition-colors hover:bg-[#F5EFE2] hover:text-[#141210]"
                    >
                      <span>Read field story</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                    <SourceChip
                      tone="dark"
                      source={activeProg.source}
                      note="Checked against the TCET EWT page and Epiphany Vol. 8.1."
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="relative lg:col-span-6">
              <div className="grid grid-cols-2 gap-4 sm:gap-5">
                <div className="overflow-hidden rounded-[20px] border border-[#F5EFE2]/18 bg-[#1B1714] p-2 -rotate-[2deg] transition-transform duration-300 hover:rotate-0">
                  <div className="aspect-[3/4] overflow-hidden rounded-[13px]">
                    <img
                      src={progPair[0]}
                      alt={`${activeProg?.title ?? 'Programme'} field photograph`}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover object-[50%_20%]"
                    />
                  </div>
                </div>
                <div className="mt-8 overflow-hidden rounded-[20px] border border-[#F5EFE2]/18 bg-[#1B1714] p-2 rotate-[2deg] transition-transform duration-300 hover:rotate-0">
                  <div className="aspect-[3/4] overflow-hidden rounded-[13px]">
                    <img
                      src={progPair[1]}
                      alt={`${activeProg?.title ?? 'Programme'} second field photograph`}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover object-[50%_20%]"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* INTERACTIVE EVENT CALENDAR (#drops) */}
        <section
          id="drops"
          aria-labelledby="calendar-heading"
          className="relative border-t border-[#F5EFE2]/16 bg-[#0D0B0A]/82 py-20 sm:py-28 lg:py-32"
        >
          <div className="spread grid items-start gap-12 lg:grid-cols-12">
            <div className="lg:sticky lg:top-28 lg:col-span-4">
              <p className="font-mono-label text-[13px] text-[#FF5A2A]">
                Even-Semester Plan · A.Y. 2026-27
              </p>
              <h2
                id="calendar-heading"
                className="mt-3 font-poster text-[clamp(3rem,5vw,4.6rem)] font-black uppercase leading-[0.88] tracking-[-0.015em] text-[#F5EFE2]"
              >
                Event
                <br />
                <span className="font-brush font-normal normal-case tracking-[0.01em] text-[#FF5A2A]">
                  calendar
                </span>
              </h2>
              <p className="mt-4 max-w-[36ch] text-[16px] leading-relaxed text-[#F5EFE2]/76">
                Nineteen tentative even-semester activities (Jan-Apr 2027) from the signed A.Y. 2026-27 calendar, plus twelve completed odd-semester drives from Epiphany Vol. 8.1.
              </p>

              <div className="mt-6 flex flex-wrap gap-1.5" role="group" aria-label="Filter calendar rows">
                {(
                  [
                    { key: 'all', label: 'All' },
                    { key: 'tentative', label: 'Even Sem' },
                    { key: 'recurring', label: 'Recurring' },
                    { key: 'dated', label: 'Odd Sem' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    aria-pressed={filter === tab.key}
                    onClick={() => setFilter(tab.key)}
                    className={cn(
                      'min-h-[38px] rounded-full border px-4 text-[13.5px] font-medium transition-colors',
                      filter === tab.key
                        ? 'border-[#F5EFE2] bg-[#F5EFE2] text-[#141210]'
                        : 'border-[#F5EFE2]/24 text-[#F5EFE2]/82 hover:border-[#FF5A2A] hover:text-[#FF5A2A]',
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                aria-pressed={showMonthGrid}
                onClick={() => setShowMonthGrid((v) => !v)}
                className="mt-5 inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[#F5EFE2]/30 bg-[#1B1714] px-5 font-mono-label text-[12.5px] text-[#F5EFE2] transition-colors hover:border-[#FF5A2A] hover:text-[#FF5A2A]"
              >
                <span>{showMonthGrid ? '− Hide month grid' : '+ Open month grid'}</span>
              </button>
            </div>

            <div className="min-w-0 lg:col-span-8">
              {showMonthGrid && (
                <div className="mb-10 overflow-x-auto">
                  <Suspense
                    fallback={
                      <div className="h-64 rounded-[22px] border border-[#F5EFE2]/18 bg-[#1A1613]" aria-busy="true" />
                    }
                  >
                    <KiboCalendarView events={snapshot.events} tentative={snapshot.calendarTentative} />
                  </Suspense>
                </div>
              )}

              {showTentative && (
                <div className="mb-12">
                  <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                    <div>
                      <h3 className="font-kf text-[22px] text-[#F5EFE2]">
                        Even Semester 2026-27 (Tentative)
                      </h3>
                      <p className="mt-1 font-mono-label text-[11.5px] text-[#F5EFE2]/60">
                        Dates may change as per EWT Field Co-ordinators · Faculty: Dr. Nidhi Tiwari, Mr. Mahesh Biradar
                      </p>
                    </div>
                    <SourceChip
                      tone="dark"
                      source="TCET-EWT Even Sem Calendar 2026-27"
                      label="[Signed PDF]"
                      note="Signed 15-17 Dec 2026 by Programme Officers, HoD (ES&H), Dean SSW, Vice Principal, and Principal."
                    />
                  </div>
                  <div className="divide-y divide-[#F5EFE2]/12 border-y border-[#F5EFE2]/16">
                    {tentativeRows.map((row, idx) => (
                      <div
                        key={`${row.title}-${idx}`}
                        className="grid grid-cols-12 items-center gap-x-3 gap-y-1 px-2 py-3.5 transition-colors hover:bg-[#F5EFE2]/6"
                      >
                        <div className="col-span-12 sm:col-span-3">
                          <span className="font-mono-label text-[12.5px] font-medium text-[#F5EFE2]/86 tabular-nums">
                            {row.date}
                          </span>
                          {row.dayTime && row.dayTime !== 'TBD' && (
                            <span className="block font-mono-label text-[11px] text-[#F5EFE2]/54">
                              {row.dayTime}
                            </span>
                          )}
                        </div>
                        <span className="col-span-12 text-[15px] font-medium text-[#F5EFE2] sm:col-span-5">
                          {row.title}
                        </span>
                        <span className="col-span-6 text-[13px] capitalize text-[#F5EFE2]/60 sm:col-span-2">
                          {row.category}
                        </span>
                        <span className="col-span-6 flex items-center justify-end gap-2.5 sm:col-span-2">
                          {row.isoDate && (
                            <button
                              type="button"
                              onClick={() =>
                                downloadIcsFile({
                                  title: `${row.title} (Tentative)`,
                                  isoDate: row.isoDate ?? null,
                                  endIsoDate: row.endIsoDate ?? null,
                                  location: 'TCET / Partner School (TBA)',
                                  description: `${row.dayTime ?? ''} · Faculty: ${row.faculty ?? 'Dr. Nidhi Tiwari, Mr. Mahesh Biradar'}. Source: ${row.source}`,
                                })
                              }
                              aria-label={`Download .ics file for ${row.title}`}
                              className="inline-flex min-h-[38px] min-w-[40px] items-center justify-center rounded-full px-2 font-mono-label text-[12px] text-[#F5EFE2]/80 underline underline-offset-4 transition-colors hover:bg-[#F5EFE2]/10 hover:text-[#F5EFE2]"
                            >
                              .ics
                            </button>
                          )}
                          <span className="inline-flex rounded-full border border-[#FF5A2A]/55 bg-[#FF5A2A]/12 px-2.5 py-0.5 font-mono-label text-[11px] font-medium text-[#FF8A65]">
                            Tentative
                          </span>
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {showDated && (
                <div>
                  <h3 className="mb-4 font-kf text-[22px] text-[#F5EFE2]">
                    Completed Odd-Semester Events (Jul-Oct 2026)
                  </h3>
                  <ol className="divide-y divide-[#F5EFE2]/16 border-y border-[#F5EFE2]/18">
                    {datedEvents.map((event, idx) => {
                      const hasRsvp = rsvpIds.has(event.id);
                      const isHot = hoveredRow === idx;
                      return (
                        <li
                          key={event.id}
                          onMouseEnter={() => setHoveredRow(idx)}
                          onMouseLeave={() => setHoveredRow(null)}
                          className={cn(
                            'grid grid-cols-12 items-center gap-x-4 gap-y-2 px-3 py-5 transition-colors duration-200 sm:min-h-[88px] sm:px-4',
                            isHot ? 'bg-[#FF5A2A] text-[#141210]' : 'bg-transparent text-[#F5EFE2]',
                          )}
                        >
                          <time
                            dateTime={event.isoDate ?? undefined}
                            className="col-span-12 font-mono-label text-[14px] font-medium tabular-nums sm:col-span-3"
                          >
                            {event.date}
                          </time>

                          <div className="col-span-12 sm:col-span-4">
                            <Link
                              to={event.route}
                              className="text-[18px] font-semibold leading-snug hover:underline"
                            >
                              {event.title}
                            </Link>
                            <p
                              className={cn(
                                'font-mono-label text-[12px]',
                                isHot ? 'text-[#141210]/78' : 'text-[#F5EFE2]/58',
                              )}
                            >
                              {event.partner}
                            </p>
                          </div>

                          <div className="col-span-5 sm:col-span-2">
                            <span
                              className={cn(
                                'inline-flex min-h-[26px] items-center rounded-full border px-3 font-mono-label text-[11px] font-semibold uppercase tracking-[0.04em]',
                                isHot
                                  ? 'border-[#141210]/45 text-[#141210]'
                                  : 'border-[#F5EFE2]/24 text-[#F5EFE2]/82',
                              )}
                            >
                              {hasRsvp ? 'Saved' : 'Completed'}
                            </span>
                          </div>

                          <div className="col-span-7 flex items-center justify-end gap-2 sm:col-span-3">
                            <button
                              type="button"
                              onClick={() => openRsvp(event)}
                              className="inline-flex min-h-[38px] items-center rounded-full px-2.5 font-mono-label text-[13px] font-medium underline underline-offset-4 hover:opacity-75"
                            >
                              {hasRsvp ? 'Saved' : 'Save'}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                downloadIcsFile({
                                  title: event.title,
                                  isoDate: event.isoDate,
                                  location: event.location,
                                  description: `${event.summary} Source: ${event.source}`,
                                })
                              }
                              aria-label={`Download .ics file for ${event.title}`}
                              className="inline-flex min-h-[38px] min-w-[40px] items-center justify-center rounded-full px-2 font-mono-label text-[12px] opacity-85 underline underline-offset-4 hover:opacity-100"
                            >
                              .ics
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* FAQ (#faq) */}
        <section
          id="faq"
          aria-labelledby="faq-heading"
          className="relative border-t border-[#F5EFE2]/16 bg-[#14110E]/58 py-20 sm:py-24"
        >
          <div className="spread grid items-start gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="font-mono-label text-[13px] text-[#63A4BC]">Questions</p>
              <h2
                id="faq-heading"
                className="mt-3 font-zine text-[clamp(2.2rem,4.2vw,3.6rem)] font-extrabold leading-[0.96] tracking-[-0.03em] text-[#F5EFE2]"
              >
                Ask us
                <br />
                <span className="font-puff font-bold tracking-[-0.015em] text-[#63A4BC]">
                  anything.
                </span>
              </h2>
              <a
                href={`mailto:${snapshot.site.email}`}
                className="mt-4 inline-block font-mono-label text-[14px] text-[#FF5A2A] underline underline-offset-4 hover:text-[#F5EFE2]"
              >
                {snapshot.site.email}
              </a>
            </div>

            <div className="space-y-3 lg:col-span-7">
              {FAQ_ITEMS.map((item) => (
                <details
                  key={item.q}
                  className="group rounded-[18px] border border-[#F5EFE2]/16 bg-[#0E0D0C]/75"
                >
                  <summary className="flex min-h-[68px] cursor-pointer list-none items-center justify-between gap-4 py-3 pl-6 pr-4 text-[17px] font-medium text-[#F5EFE2] [&::-webkit-details-marker]:hidden">
                    <span>{item.q}</span>
                    <span
                      aria-hidden="true"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#F5EFE2]/24 text-[#F5EFE2] transition-transform duration-200 group-open:rotate-45 group-open:bg-[#FF5A2A] group-open:border-[#FF5A2A] group-open:text-[#141210]"
                    >
                      <Plus className="h-4 w-4" strokeWidth={2.2} />
                    </span>
                  </summary>
                  <p className="max-w-[62ch] px-6 pb-6 text-[15.5px] leading-relaxed text-[#F5EFE2]/76">
                    {item.a}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* SATURDAYS FINALE (#saturdays) */}
        <section
          id="saturdays"
          aria-labelledby="saturdays-heading"
          className="relative border-t border-[#F5EFE2]/16 bg-[#0E0D0C]/68 pb-28 pt-20 sm:pt-24 lg:pb-32"
        >
          <div className="spread">
            <h2
              id="saturdays-heading"
              className="font-zine text-[clamp(2.6rem,9.2vw,8.4rem)] font-extrabold uppercase leading-[0.9] tracking-[-0.04em] text-[#F5EFE2]"
            >
              <ScrollBlurLine>
                Saturdays
                <span aria-hidden="true" className="ml-3 font-brush font-normal text-[#FF5A2A]">
                  ✦
                </span>
              </ScrollBlurLine>
            </h2>

            <div className="mt-10 grid items-center gap-10 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <ul className="space-y-3">
                  {SATURDAY_NOTES.map((note, idx) => (
                    <li
                      key={note.label}
                      className={cn(
                        'rounded-[16px] border border-[#F5EFE2]/18 bg-[#181512] px-5 py-4',
                        idx % 2 === 1 && 'sm:ml-8',
                      )}
                    >
                      <span className="block font-mono-label text-[11.5px] uppercase tracking-[0.06em] text-[#FF5A2A]">
                        {note.label}
                      </span>
                      {'href' in note ? (
                        <a
                          href={note.href}
                          className="mt-1 block text-[17px] font-semibold text-[#F5EFE2] hover:text-[#FF5A2A]"
                        >
                          {note.value}
                        </a>
                      ) : (
                        <span className="mt-1 block text-[17px] font-semibold text-[#F5EFE2]">
                          {note.value}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>

                <Link
                  to="/join"
                  className="mt-8 inline-flex min-h-[50px] items-center gap-2 rounded-full bg-[#FF5A2A] px-7 text-[15px] font-semibold text-[#141210] transition-transform hover:scale-[1.03]"
                >
                  <span>Join a Saturday</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>

              <div className="lg:col-span-6">
                <figure className="overflow-hidden rounded-[22px] border border-[#F5EFE2]/18 bg-[#181512] p-2.5 rotate-[1.5deg] transition-transform duration-300 hover:rotate-0">
                  <div className="aspect-[4/3] overflow-hidden rounded-[15px]">
                    <img
                      src={cms.pageImages.workHubFinale}
                      alt="TCET-EWT 2026-27 full chapter and faculty guides photographed together"
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover object-[50%_24%]"
                    />
                  </div>
                </figure>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* RSVP Dialog */}
      <Dialog open={activeEvent !== null} onOpenChange={(open) => { if (!open) setActiveEvent(null); }}>
        <DialogContent className="max-w-md rounded-[26px] border border-[#F5EFE2]/22 bg-[#161311] p-7 text-[#F5EFE2]">
          {activeEvent && (
            <>
              <DialogHeader className="text-left">
                <p className="inline-flex w-fit items-center rounded-full bg-[#FF5A2A] px-3 py-1 font-mono-label text-[12px] font-semibold text-[#141210]">
                  {activeEvent.date}
                </p>
                <DialogTitle className="mt-2 font-kf text-[26px] text-[#F5EFE2]">
                  {activeEvent.title}
                </DialogTitle>
                <DialogDescription className="text-[14px] text-[#F5EFE2]/70">
                  Three fields. Saved on this device with an instant .ics file.
                </DialogDescription>
              </DialogHeader>

              {rsvpDone ? (
                <div className="mt-3 space-y-5">
                  <p className="rounded-[16px] border border-[#F5EFE2]/16 bg-[#0E0D0C] p-4 text-[15px] leading-relaxed text-[#F5EFE2]">
                    Saved locally for <strong>{activeEvent.title}</strong> ({activeEvent.date} at {activeEvent.location}).
                  </p>
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        downloadIcsFile({
                          title: activeEvent.title,
                          isoDate: activeEvent.isoDate,
                          location: activeEvent.location,
                          description: activeEvent.summary,
                        })
                      }
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#FF5A2A] px-5 text-[14px] font-semibold text-[#141210]"
                    >
                      <span>Download .ics</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <Link
                      to="/passport"
                      className="font-mono-label text-[13px] text-[#F5EFE2] underline underline-offset-4 hover:text-[#FF5A2A]"
                    >
                      See passport →
                    </Link>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleRsvpSubmit} className="mt-2 space-y-4">
                  <div>
                    <label htmlFor="hub-rsvp-name" className="font-mono-label text-[12px] text-[#F5EFE2]/70">
                      Your name
                    </label>
                    <input
                      id="hub-rsvp-name"
                      required
                      type="text"
                      value={rsvpName}
                      onChange={(e) => setRsvpName(e.target.value)}
                      placeholder="Full name"
                      className="mt-1.5 min-h-[46px] w-full rounded-[12px] border border-[#F5EFE2]/22 bg-[#0E0D0C] px-4 text-[15px] text-[#F5EFE2] placeholder:text-[#F5EFE2]/35 focus:border-[#FF5A2A] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="hub-rsvp-contact" className="font-mono-label text-[12px] text-[#F5EFE2]/70">
                      Email or phone
                    </label>
                    <input
                      id="hub-rsvp-contact"
                      required
                      type="text"
                      value={rsvpContact}
                      onChange={(e) => setRsvpContact(e.target.value)}
                      placeholder="you@example.com or phone"
                      className="mt-1.5 min-h-[46px] w-full rounded-[12px] border border-[#F5EFE2]/22 bg-[#0E0D0C] px-4 text-[15px] text-[#F5EFE2] placeholder:text-[#F5EFE2]/35 focus:border-[#FF5A2A] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="hub-rsvp-role" className="font-mono-label text-[12px] text-[#F5EFE2]/70">
                      Joining as
                    </label>
                    <select
                      id="hub-rsvp-role"
                      value={rsvpRole}
                      onChange={(e) =>
                        setRsvpRole(e.target.value as 'Volunteer' | 'Attendee' | 'Observer')
                      }
                      className="mt-1.5 min-h-[46px] w-full rounded-[12px] border border-[#F5EFE2]/22 bg-[#0E0D0C] px-4 text-[15px] text-[#F5EFE2] focus:border-[#FF5A2A] focus:outline-none"
                    >
                      <option value="Volunteer">Volunteer</option>
                      <option value="Attendee">Attendee</option>
                      <option value="Observer">Observer</option>
                    </select>
                  </div>
                  <button
                    type="submit"
                    className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#FF5A2A] px-6 text-[15px] font-semibold text-[#141210] transition-opacity hover:opacity-90"
                  >
                    Save RSVP locally
                  </button>
                </form>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
