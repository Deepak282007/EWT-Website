import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowDown,
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  CalendarCheck,
  CalendarPlus,
  Clock,
  Download,
  MapPin,
} from 'lucide-react';
import Timeline, { type TimelineMilestone } from '@/components/ui/timeline';
import { useSiteContent } from '@/lib/cms-store';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useLocalStorageState } from '@/hooks/useLocalStorageState';
import {
  buildGoogleCalendarUrl,
  cn,
  downloadIcsFile,
  parseEventDateRange,
} from '@/lib/utils';

const SAVED_EVENTS_KEY = 'ewt_upcoming_passes_v1';

const MONTH_FILTERS = ['All', 'Jan', 'Feb', 'Mar', 'Apr', 'TBA'] as const;
type MonthFilter = (typeof MONTH_FILTERS)[number];

const CATEGORY_FILTERS = ['All', 'School visits', 'Campus', 'City & online'] as const;
type CategoryFilter = (typeof CATEGORY_FILTERS)[number];

const MONTH_INDEX: Record<string, number> = {
  jan: 0,
  feb: 1,
  mar: 2,
  apr: 3,
  may: 4,
  jun: 5,
  jul: 6,
  aug: 7,
  sep: 8,
  oct: 9,
  nov: 10,
  dec: 11,
};

function getEventMonthKey(dateLabel: string): MonthFilter {
  const lower = dateLabel.toLowerCase();
  if (lower.includes('yet to be') || lower.includes('tba')) return 'TBA';
  if (lower.includes('jan')) return 'Jan';
  if (lower.includes('feb')) return 'Feb';
  if (lower.includes('mar')) return 'Mar';
  if (lower.includes('apr')) return 'Apr';
  return 'TBA';
}

function getShortDateLabel(dateLabel: string): string {
  const rangeMatch = dateLabel.match(
    /(\d{1,2})(?:st|nd|rd|th)?\s*(?:&|-)\s*(\d{1,2})(?:st|nd|rd|th)?\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/i,
  );
  if (rangeMatch) return `${rangeMatch[3]} ${rangeMatch[1]} - ${rangeMatch[2]}`;
  const match = dateLabel.match(/(\d{1,2})(?:st|nd|rd|th)?\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/i);
  if (match) return `${match[2]} ${match[1]}`;
  if (dateLabel.toLowerCase().includes('tba')) return 'TBA';
  if (dateLabel.toLowerCase().includes('yet to be')) return 'TBA';
  return dateLabel.split('·')[0].trim().slice(0, 12);
}

function parseFirstEventDate(dateLabel: string): Date | null {
  const match = dateLabel.match(/(\d{1,2})\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+(\d{4})/i);
  if (!match) return null;
  const day = Number(match[1]);
  const month = MONTH_INDEX[match[2].toLowerCase()];
  const year = Number(match[3]);
  if (Number.isNaN(day) || month === undefined || Number.isNaN(year)) return null;
  return new Date(year, month, day, 9, 0, 0);
}

function getCountdownParts(target: Date | null, nowMs: number) {
  if (!target) return null;
  const diff = Math.max(0, target.getTime() - nowMs);
  return {
    days: Math.floor(diff / 86400000),
    hours: Math.floor((diff % 86400000) / 3600000),
    mins: Math.floor((diff % 3600000) / 60000),
    secs: Math.floor((diff % 60000) / 1000),
  };
}

export default function UpcomingEventsPage() {
  const cms = useSiteContent();
  const scheduleListRef = useRef<HTMLUListElement>(null);
  const [savedIds, setSavedIds] = useLocalStorageState<string[]>(SAVED_EVENTS_KEY, []);
  const [monthFilter, setMonthFilter] = useState<MonthFilter>('All');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('All');
  const [savedOnly, setSavedOnly] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  usePageMeta(
    'Upcoming Events · Even Sem 2026-27',
    'Nothing pictured here yet because you will fill these frames. Add any Even Semester A.Y. 2026-27 drive to Google Calendar, Apple Calendar, or Outlook as an all-day event.',
  );

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(t);
  }, [toast]);

  const events = cms.upcomingEvents;
  const savedSet = useMemo(() => new Set(savedIds), [savedIds]);

  const nextEvent = useMemo(() => {
    const dated = events
      .map((ev) => ({ ev, d: parseFirstEventDate(ev.date) }))
      .filter((x): x is { ev: (typeof events)[number]; d: Date } => x.d !== null)
      .sort((a, b) => a.d.getTime() - b.d.getTime());
    return dated.find((x) => x.d.getTime() > nowMs) ?? dated[0] ?? null;
  }, [events, nowMs]);

  const countdown = useMemo(
    () => getCountdownParts(nextEvent?.d ?? null, nowMs),
    [nextEvent, nowMs],
  );

  // Pick 8 balanced flagship milestones chronologically for the pinned horizontal storyline
  const timelineMilestones = useMemo<TimelineMilestone[]>(() => {
    const dated = events.filter((ev) => parseFirstEventDate(ev.date) !== null);
    const chosen =
      dated.length <= 8
        ? dated
        : [
            dated[0],
            dated[2],
            dated[4],
            dated[6],
            dated[9],
            dated[11],
            dated[12],
            dated[dated.length - 1],
          ].filter((x, i, arr): x is (typeof events)[number] => Boolean(x) && arr.indexOf(x) === i);

    return chosen.map((ev) => ({
      id: ev.id.replace(/[^a-zA-Z0-9-]/g, ''),
      dateLabel: getShortDateLabel(ev.date),
      meta: `${ev.hours} hrs`,
      title: ev.title,
      content: ev.note,
      hours: ev.hours,
      category: ev.category,
    }));
  }, [events]);

  const visibleEvents = useMemo(() => {
    return events.filter((ev) => {
      if (savedOnly && !savedSet.has(ev.id)) return false;
      if (categoryFilter !== 'All' && ev.category !== categoryFilter) return false;
      if (monthFilter !== 'All' && getEventMonthKey(ev.date) !== monthFilter) return false;
      return true;
    });
  }, [events, savedOnly, savedSet, categoryFilter, monthFilter]);

  // Opposite of Team's "Four promises": charcoal base -> solid electric-orange scroll wipe inverting title to black
  useEffect(() => {
    const listEl = scheduleListRef.current;
    if (!listEl) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('.upcoming-ledger-row').forEach((row, i) => {
        const wipe = row.querySelector<HTMLElement>('.upcoming-title-wipe');
        if (!wipe) return;
        const fromRight = i % 2 === 1;
        gsap.fromTo(
          wipe,
          {
            clipPath: fromRight
              ? 'inset(0% 0% 0% 100% round 5px)'
              : 'inset(0% 100% 0% 0% round 5px)',
          },
          {
            clipPath: 'inset(0% 0% 0% 0% round 5px)',
            ease: 'none',
            scrollTrigger: {
              trigger: row,
              start: 'top 86%',
              end: 'center 52%',
              scrub: 0.45,
            },
          },
        );
      });
    }, listEl);

    return () => {
      ctx.revert();
    };
  }, [visibleEvents]);

  useEffect(() => {
    const t = window.setTimeout(() => ScrollTrigger.refresh(), 120);
    return () => window.clearTimeout(t);
  }, [visibleEvents.length]);

  const totalHours = useMemo(
    () => events.reduce((s, e) => s + (Number(e.hours) || 0), 0),
    [events],
  );

  const savedHours = useMemo(
    () => events.filter((e) => savedSet.has(e.id)).reduce((s, e) => s + (Number(e.hours) || 0), 0),
    [events, savedSet],
  );

  const markAdded = (id: string) => {
    setSavedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const toggleSave = (id: string, title: string) => {
    const exists = savedSet.has(id);
    setSavedIds((prev) => (exists ? prev.filter((x) => x !== id) : [...prev, id]));
    setToast(exists ? `Removed "${title}" from saved.` : `Saved "${title}" to your list.`);
  };

  const getEventCalendarPayload = (ev: (typeof events)[number]) => {
    const range = parseEventDateRange(ev.date);
    if (!range) return null;
    const isMultiDay = range.endIso !== range.startIso;
    const isRecurring = ev.date.toLowerCase().includes('every ');
    const descriptionParts = [
      ev.note,
      `Schedule: ${ev.date} (${ev.hours} hrs · ${ev.category}).`,
      isMultiDay ? 'Multi-day all-day event.' : isRecurring ? 'Recurring drive. First session added as an all-day event.' : 'Added as an all-day event.',
      'TCET-EWT Even Semester 2026-27.',
    ];
    return {
      title: ev.title,
      isoDate: range.startIso,
      endIsoDate: range.endIso,
      location: ev.location,
      description: descriptionParts.join(' '),
    };
  };

  const handleDownloadIcs = (ev: (typeof events)[number]) => {
    const payload = getEventCalendarPayload(ev);
    if (!payload) return;
    downloadIcsFile(payload);
    markAdded(ev.id);
    setToast(`Downloaded all-day .ics for "${ev.title}".`);
  };

  const handleGoogleCalendarAdd = (ev: (typeof events)[number]) => {
    markAdded(ev.id);
    setToast(`Opening Google Calendar (all-day) for "${ev.title}".`);
  };

  const scrollToSchedule = () => {
    document.getElementById('full-schedule')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="kf-surface min-h-svh overflow-x-clip bg-[#141414] text-[#ECE6D8]">
      {/* 1. OPENING STATEMENT — exact bold font-kf-sentence editorial style */}
      <section className="spread pb-14 pt-[108px] sm:pb-20 sm:pt-[136px] lg:pt-[156px]">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center rounded-full bg-[#FF4D1F] px-3.5 py-1 font-mono-label text-[11.5px] font-semibold uppercase tracking-[0.08em] text-[#141414]">
            Even Semester · 2026-27
          </span>
          <span className="inline-flex items-center rounded-full border border-[#ECE6D8]/20 px-3.5 py-1 font-mono-label text-[11.5px] text-[#A7A194]">
            {events.length} tentative rows · {totalHours} hrs
          </span>
        </div>

        <h1 className="mt-6 max-w-[20ch] font-kf-sentence text-[clamp(2rem,5.4vw,4.6rem)] leading-[0.98] text-[#ECE6D8]">
          Nothing pictured here yet. These frames are blank because you&apos;ll fill them.
        </h1>

        <div className="mt-8 flex flex-wrap items-center gap-4">
          <a
            href="#season-timeline"
            className="kf-cta-btn kf-cta-orange"
          >
            <span className="kf-cta-label">
              <span>Scroll the timeline</span>
              <span aria-hidden="true">Scroll the timeline</span>
            </span>
            <span className="kf-cta-circle" aria-hidden="true">
              <ArrowDown className="kf-cta-arrow kf-cta-arrow-out" strokeWidth={2.2} />
              <ArrowDown className="kf-cta-arrow kf-cta-arrow-in" strokeWidth={2.2} />
            </span>
          </a>

          <button
            type="button"
            onClick={scrollToSchedule}
            className="inline-flex min-h-[46px] items-center rounded-full border border-[#ECE6D8]/22 px-5 text-[14.5px] font-medium text-[#ECE6D8] transition-colors hover:border-[#FF4D1F] hover:text-[#FF4D1F]"
          >
            Jump to all {events.length} rows
          </button>
        </div>

        <p className="mt-10 flex items-center gap-2 font-mono-label text-[12px] uppercase tracking-[0.12em] text-[#A7A194]">
          <ArrowDown className="h-3.5 w-3.5 text-[#FF4D1F]" aria-hidden="true" />
          <span>Keep scrolling, the storyline pins and slides sideways</span>
        </p>
      </section>

      {/* 2. HYPERIUX PINNED HORIZONTAL SCROLL TIMELINE (zero photos — live orange poster lead card!) */}
      <Timeline
        items={timelineMilestones}
        title="Even Sem Storyline"
        periodLabel="Jan - Apr 2027"
        backgroundColor="#141414"
        textColor="#ECE6D8"
        mutedTextColor="#A7A194"
        activeColor="#FF4D1F"
        duration={1.15}
        onSelectItem={scrollToSchedule}
        leadSlot={
          <div className="flex h-full w-full flex-col justify-between rounded-[24px] bg-[#FF4D1F] p-6 text-[#141414] sm:p-8">
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full bg-[#141414] px-3 py-1 font-mono-label text-[11px] font-semibold uppercase tracking-[0.08em] text-[#ECE6D8]">
                Next Up
              </span>
              <span className="font-mono-label text-[12px] font-semibold uppercase tracking-[0.08em]">
                TCET-EWT
              </span>
            </div>

            {nextEvent && countdown ? (
              <div>
                <p className="font-mono-label text-[12px] font-semibold uppercase tracking-[0.08em] text-[#141414]/80">
                  {nextEvent.ev.date.split('·')[0].trim()}
                </p>
                <p className="mt-2 font-kf-sentence text-[clamp(1.65rem,3vw,2.55rem)] leading-[0.96] text-[#141414]">
                  {nextEvent.ev.title}
                </p>
                <p className="mt-2 flex items-center gap-1.5 font-mono-label text-[12px] text-[#141414]/80">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{nextEvent.ev.location} · {nextEvent.ev.hours} hrs</span>
                </p>

                <div className="mt-6 grid grid-cols-4 gap-2 border-t border-[#141414]/20 pt-4">
                  {[
                    { l: 'D', v: String(countdown.days).padStart(2, '0') },
                    { l: 'H', v: String(countdown.hours).padStart(2, '0') },
                    { l: 'M', v: String(countdown.mins).padStart(2, '0') },
                    { l: 'S', v: String(countdown.secs).padStart(2, '0') },
                  ].map((u) => (
                    <div key={u.l} className="rounded-[12px] bg-[#141414] py-2 text-center text-[#ECE6D8]">
                      <span className="block font-mega-num text-[22px] sm:text-[26px] tabular-nums">
                        {u.v}
                      </span>
                      <span className="font-mono-label text-[11px] text-[#A7A194]">{u.l}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="font-kf-sentence text-[32px] leading-none">
                Jan - Apr 2027
              </p>
            )}

            <div className="flex items-center justify-between border-t border-[#141414]/20 pt-3 font-mono-label text-[11.5px] font-semibold">
              <span>{events.length} events logged</span>
              <span>{savedIds.length} saved · {savedHours} hrs</span>
            </div>
          </div>
        }
      />

      {/* 3. COMPLETE 19-ROW SCHEDULE LEDGER (Family / Clay / Gumroad clean rows) */}
      <section id="full-schedule" className="scroll-mt-24 border-t border-[#ECE6D8]/12 bg-[#141414] py-16 sm:py-24">
        <div className="spread">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <p className="font-mono-label text-[12px] uppercase tracking-[0.12em] text-[#FF4D1F]">
                Complete Ledger · {visibleEvents.length} of {events.length}
              </p>
              <h2 className="mt-3 max-w-[16ch] font-kf-sentence text-[clamp(1.9rem,4.4vw,3.6rem)] leading-[0.98] text-[#ECE6D8]">
                Add any drive straight to your calendar.
              </h2>
            </div>

            <div className="flex flex-wrap gap-2 font-mono-label text-[12.5px]">
              <span className="rounded-full border border-[#ECE6D8]/18 bg-[#1E1E1D] px-4 py-2 text-[#ECE6D8]">
                Saved: <strong className="text-[#FF4D1F] tabular-nums">{savedIds.length}</strong>
              </span>
              <span className="rounded-full border border-[#ECE6D8]/18 bg-[#1E1E1D] px-4 py-2 text-[#ECE6D8]">
                Hours: <strong className="text-[#FF4D1F] tabular-nums">{savedHours}</strong> / {totalHours}
              </span>
            </div>
          </div>

          {/* Filter pills */}
          <div className="mt-8 flex flex-col gap-3 border-y border-[#ECE6D8]/12 py-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
              {MONTH_FILTERS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMonthFilter(m)}
                  className={cn(
                    'btn-press min-h-[38px] shrink-0 rounded-full px-4 font-mono-label text-[12px] font-medium transition-colors',
                    monthFilter === m
                      ? 'bg-[#ECE6D8] text-[#141414]'
                      : 'border border-[#ECE6D8]/16 text-[#A7A194] hover:border-[#ECE6D8]/40 hover:text-[#ECE6D8]',
                  )}
                >
                  {m}
                </button>
              ))}
            </div>

            <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
              {CATEGORY_FILTERS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCategoryFilter(c)}
                  className={cn(
                    'btn-press min-h-[38px] shrink-0 rounded-full px-3.5 text-[13px] font-medium transition-colors',
                    categoryFilter === c
                      ? 'bg-[#FF4D1F] text-[#141414]'
                      : 'border border-[#ECE6D8]/16 text-[#A7A194] hover:border-[#ECE6D8]/40 hover:text-[#ECE6D8]',
                  )}
                >
                  {c}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setSavedOnly((v) => !v)}
                className={cn(
                  'btn-press inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full border px-3.5 font-mono-label text-[12px] font-semibold transition-colors',
                  savedOnly
                    ? 'border-[#22c35d] bg-[#22c35d] text-[#141414]'
                    : 'border-[#ECE6D8]/20 text-[#ECE6D8] hover:border-[#ECE6D8]/50',
                )}
              >
                <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Saved ({savedIds.length})</span>
              </button>
            </div>
          </div>

          {/* Crisp editorial ledger rows */}
          {visibleEvents.length === 0 ? (
            <div className="mt-10 rounded-[22px] border border-dashed border-[#ECE6D8]/20 px-6 py-14 text-center">
              <p className="font-kf-sentence text-[24px] text-[#ECE6D8]">
                Nothing matches that filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setMonthFilter('All');
                  setCategoryFilter('All');
                  setSavedOnly(false);
                }}
                className="btn-press mt-5 rounded-full bg-[#FF4D1F] px-5 py-2.5 text-[14px] font-semibold text-[#141414]"
              >
                Show all {events.length} events
              </button>
            </div>
          ) : (
            <ul ref={scheduleListRef} className="divide-y divide-[#ECE6D8]/16 border-b border-[#ECE6D8]/16">
              {visibleEvents.map((ev) => {
                const isSaved = savedSet.has(ev.id);
                const calendarPayload = getEventCalendarPayload(ev);
                const googleCalUrl = calendarPayload ? buildGoogleCalendarUrl(calendarPayload) : null;
                return (
                  <li
                    key={ev.id}
                    className="upcoming-ledger-row group py-8 transition-colors hover:bg-[#ECE6D8]/[0.025] sm:px-3 sm:py-10 lg:py-11"
                  >
                    {/* Top row: crisp index/date metadata on the left, calendar actions on the right (desktop) */}
                    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 font-mono-label text-[12px] text-[#A7A194]">
                        <span className="font-semibold text-[#FF4D1F] tabular-nums">
                          {ev.code}
                        </span>
                        <span className="font-semibold text-[#ECE6D8]">
                          {getShortDateLabel(ev.date)}
                        </span>
                        <span>
                          {ev.tentative !== false ? 'Tentative' : 'Confirmed'} · {ev.hours} hrs
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-[#FF4D1F]" aria-hidden="true" />
                          {ev.location}
                        </span>
                        <span className="rounded-full border border-[#ECE6D8]/18 px-2.5 py-0.5 text-[11px] text-[#ECE6D8]/85">
                          {ev.category}
                        </span>
                      </div>

                      <div className="hidden shrink-0 sm:flex">
                        <div className="inline-flex items-center gap-1 rounded-full border border-[#ECE6D8]/18 bg-[#1E1E1C] p-1 shadow-[0_8px_22px_rgba(0,0,0,0.34)]">
                          {googleCalUrl ? (
                            <>
                              <button
                                type="button"
                                onClick={() => handleDownloadIcs(ev)}
                                title="Download all-day .ics for Apple Calendar, Outlook & other apps"
                                aria-label={`Download all-day .ics invite for ${ev.title}`}
                                className="btn-press inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3.5 font-mono-label text-[11.5px] font-medium text-[#ECE6D8]/90 transition-colors hover:bg-[#ECE6D8]/12 hover:text-[#ECE6D8]"
                              >
                                <Download className="h-3.5 w-3.5 text-[#ECE6D8]/75" aria-hidden="true" />
                                <span>Apple / .ics</span>
                              </button>

                              <a
                                href={googleCalUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() => handleGoogleCalendarAdd(ev)}
                                aria-label={`Add ${ev.title} to Google Calendar as an all-day event`}
                                className={cn(
                                  'group/cal btn-press inline-flex min-h-[36px] items-center gap-2 rounded-full pl-3.5 pr-1.5 font-mono-label text-[11.5px] font-semibold transition-all duration-150',
                                  isSaved
                                    ? 'bg-[#22c35d] text-[#141414] hover:bg-[#ECE6D8]'
                                    : 'bg-[#ECE6D8] text-[#141414] hover:-translate-y-px hover:bg-[#FF4D1F]',
                                )}
                              >
                                <span>{isSaved ? 'Added' : 'Google Calendar'}</span>
                                <span
                                  aria-hidden="true"
                                  className={cn(
                                    'flex h-6 w-6 items-center justify-center rounded-full transition-colors',
                                    isSaved
                                      ? 'bg-[#141414] text-[#22c35d] group-hover/cal:text-[#ECE6D8]'
                                      : 'bg-[#FF4D1F] text-[#141414] group-hover/cal:bg-[#141414] group-hover/cal:text-[#FF4D1F]',
                                  )}
                                >
                                  {isSaved ? (
                                    <CalendarCheck className="h-3.5 w-3.5" aria-hidden="true" />
                                  ) : (
                                    <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
                                  )}
                                </span>
                              </a>
                            </>
                          ) : (
                            <>
                              <span className="inline-flex min-h-[36px] items-center px-3.5 font-mono-label text-[11.5px] text-[#A7A194]">
                                Date TBA
                              </span>
                              <button
                                type="button"
                                onClick={() => toggleSave(ev.id, ev.title)}
                                aria-pressed={isSaved}
                                className={cn(
                                  'group/cal btn-press inline-flex min-h-[36px] items-center gap-2 rounded-full pl-3.5 pr-1.5 font-mono-label text-[11.5px] font-semibold transition-all duration-150',
                                  isSaved
                                    ? 'bg-[#22c35d] text-[#141414]'
                                    : 'bg-[#ECE6D8] text-[#141414] hover:bg-[#FF4D1F]',
                                )}
                              >
                                <span>{isSaved ? 'Saved' : 'Save TBA'}</span>
                                <span
                                  aria-hidden="true"
                                  className={cn(
                                    'flex h-6 w-6 items-center justify-center rounded-full transition-colors',
                                    isSaved
                                      ? 'bg-[#141414] text-[#22c35d]'
                                      : 'bg-[#FF4D1F] text-[#141414] group-hover/cal:bg-[#141414] group-hover/cal:text-[#FF4D1F]',
                                  )}
                                >
                                  {isSaved ? (
                                    <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
                                  ) : (
                                    <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                                  )}
                                </span>
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Centerpiece poster-scale title with opposite electric-orange scroll wipe */}
                    <div className="mt-4">
                      <div className="relative inline-block max-w-full align-top">
                        <h3 className="font-kf-sentence px-2.5 py-1.5 text-[clamp(1.55rem,3.6vw,3.05rem)] leading-[0.98] tracking-[-0.038em] text-[#ECE6D8] sm:px-3.5 sm:py-2">
                          {ev.title}
                        </h3>
                        <span
                          aria-hidden="true"
                          className="upcoming-title-wipe kf-title-wipe-orange pointer-events-none absolute inset-0 rounded-[6px] bg-[#FF4D1F] px-2.5 py-1.5 font-kf-sentence text-[clamp(1.55rem,3.6vw,3.05rem)] leading-[0.98] tracking-[-0.038em] text-[#141414] sm:px-3.5 sm:py-2"
                        >
                          {ev.title}
                        </span>
                      </div>
                    </div>

                    <p className="mt-3.5 max-w-[58ch] px-1 text-[15px] leading-relaxed text-[#A7A194] sm:px-1.5">
                      {ev.note}
                    </p>

                    {/* Mobile calendar actions directly beneath note for clean full-width thumb taps */}
                    <div className="mt-4 flex sm:hidden">
                      <div className="inline-flex max-w-full flex-wrap items-center gap-1 rounded-full border border-[#ECE6D8]/18 bg-[#1E1E1C] p-1 shadow-[0_8px_22px_rgba(0,0,0,0.34)]">
                        {googleCalUrl ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleDownloadIcs(ev)}
                              aria-label={`Download all-day .ics invite for ${ev.title}`}
                              className="btn-press inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 font-mono-label text-[11.5px] font-medium text-[#ECE6D8]/90 transition-colors hover:bg-[#ECE6D8]/12"
                            >
                              <Download className="h-3.5 w-3.5 text-[#ECE6D8]/75" aria-hidden="true" />
                              <span>Apple / .ics</span>
                            </button>

                            <a
                              href={googleCalUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() => handleGoogleCalendarAdd(ev)}
                              aria-label={`Add ${ev.title} to Google Calendar as an all-day event`}
                              className={cn(
                                'btn-press inline-flex min-h-[38px] items-center gap-2 rounded-full pl-3.5 pr-1.5 font-mono-label text-[11.5px] font-semibold transition-colors',
                                isSaved
                                  ? 'bg-[#22c35d] text-[#141414]'
                                  : 'bg-[#ECE6D8] text-[#141414]',
                              )}
                            >
                              <span>{isSaved ? 'Added' : 'Google Calendar'}</span>
                              <span
                                aria-hidden="true"
                                className={cn(
                                  'flex h-6 w-6 items-center justify-center rounded-full',
                                  isSaved
                                    ? 'bg-[#141414] text-[#22c35d]'
                                    : 'bg-[#FF4D1F] text-[#141414]',
                                )}
                              >
                                {isSaved ? (
                                  <CalendarCheck className="h-3.5 w-3.5" aria-hidden="true" />
                                ) : (
                                  <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
                                )}
                              </span>
                            </a>
                          </>
                        ) : (
                          <>
                            <span className="inline-flex min-h-[38px] items-center px-3.5 font-mono-label text-[11.5px] text-[#A7A194]">
                              Date TBA
                            </span>
                            <button
                              type="button"
                              onClick={() => toggleSave(ev.id, ev.title)}
                              aria-pressed={isSaved}
                              className={cn(
                                'btn-press inline-flex min-h-[38px] items-center gap-2 rounded-full pl-3.5 pr-1.5 font-mono-label text-[11.5px] font-semibold transition-colors',
                                isSaved
                                  ? 'bg-[#22c35d] text-[#141414]'
                                  : 'bg-[#ECE6D8] text-[#141414]',
                              )}
                            >
                              <span>{isSaved ? 'Saved' : 'Save TBA'}</span>
                              <span
                                aria-hidden="true"
                                className={cn(
                                  'flex h-6 w-6 items-center justify-center rounded-full',
                                  isSaved
                                    ? 'bg-[#141414] text-[#22c35d]'
                                    : 'bg-[#FF4D1F] text-[#141414]',
                                )}
                              >
                                {isSaved ? (
                                  <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
                                ) : (
                                  <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                                )}
                              </span>
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {/* Clean closing CTA */}
          <div className="mt-14 flex flex-col justify-between gap-6 rounded-[24px] bg-[#ECE6D8] p-7 text-[#141414] sm:flex-row sm:items-center sm:p-10">
            <div>
              <p className="font-mono-label text-[12px] uppercase tracking-[0.1em] text-[#5C5A55]">
                No photos yet · Shot list open
              </p>
              <h3 className="mt-2 max-w-[18ch] font-kf-sentence text-[clamp(1.6rem,3.4vw,2.6rem)] leading-[0.98] text-[#141414]">
                Show up to one Saturday. Fill the next issue.
              </h3>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link to="/join" className="kf-cta-btn kf-cta-dark">
                <span className="kf-cta-label">
                  <span>Join us</span>
                  <span aria-hidden="true">Join us</span>
                </span>
                <span className="kf-cta-circle" aria-hidden="true">
                  <ArrowUpRight className="kf-cta-arrow kf-cta-arrow-out" strokeWidth={2.2} />
                  <ArrowUpRight className="kf-cta-arrow kf-cta-arrow-in" strokeWidth={2.2} />
                </span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 z-50 w-[min(92vw,380px)] -translate-x-1/2 rounded-full border border-[#ECE6D8]/20 bg-[#ECE6D8] px-5 py-3 text-center font-mono-label text-[12.5px] font-medium text-[#141414] shadow-[0_14px_36px_rgba(0,0,0,0.45)]"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
