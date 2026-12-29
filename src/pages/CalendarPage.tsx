import { Suspense, lazy, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useSnapshot } from '@/hooks/useSnapshot';
import { useSiteContent } from '@/lib/cms-store';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useLocalStorageState } from '@/hooks/useLocalStorageState';
import { SourceChip } from '@/components/SourceChip';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { EventItem, LocalRsvp, TentativeCalendarRow } from '@/types/snapshot';
import { cn, downloadIcsFile } from '@/lib/utils';

gsap.registerPlugin(ScrollTrigger);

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
          status: { id: 'completed', name: 'Odd-Sem Completed', color: '#F26B45' },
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
        className="rounded-[28px] border border-rule bg-cream p-5 sm:p-6"
      >
        <mod.CalendarDate>
          <mod.CalendarDatePicker>
            <mod.CalendarMonthPicker />
            <mod.CalendarYearPicker start={2026} end={2027} />
          </mod.CalendarDatePicker>
          <mod.CalendarDatePagination />
        </mod.CalendarDate>
        <div className="mt-3 flex flex-wrap gap-4 font-mono-label text-[11.5px] text-ink-2">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#FFB300]" aria-hidden="true" />
            Even-Sem 2026-27 (Tentative)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#F26B45]" aria-hidden="true" />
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

type CalendarFilter = 'all' | 'dated' | 'tentative' | 'recurring';

const RSVP_STORAGE_KEY = 'ewt_calendar_rsvps_v1';

export default function CalendarPage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const snapshot = useSnapshot();
  const cms = useSiteContent();
  const [filter, setFilter] = useState<CalendarFilter>('all');

  // Merge live CMS upcoming events with signed calendar metadata (.ics / ISO dates)
  const liveTentativeRows = useMemo<TentativeCalendarRow[]>(() => {
    const metaByTitle = new Map(
      snapshot.calendarTentative.map((row) => [row.title.trim().toLowerCase(), row]),
    );
    return cms.upcomingEvents.map((ev) => {
      const meta = metaByTitle.get(ev.title.trim().toLowerCase());
      const normalizedCategory: TentativeCalendarRow['category'] =
        meta?.category ??
        (ev.category === 'School visits' ? 'recurring' : 'special');
      return {
        title: ev.title,
        date: ev.date,
        category: normalizedCategory,
        tentative: Boolean(ev.tentative),
        source: meta?.source ?? 'Admin Calendar Update',
        dayTime: meta?.dayTime,
        faculty: meta?.faculty,
        isoDate: meta?.isoDate,
        endIsoDate: meta?.endIsoDate,
      };
    });
  }, [cms.upcomingEvents, snapshot.calendarTentative]);
  const [showMonthGrid, setShowMonthGrid] = useState(false);
  const [rsvps, setRsvps] = useLocalStorageState<LocalRsvp[]>(RSVP_STORAGE_KEY, []);
  const [activeEvent, setActiveEvent] = useState<EventItem | null>(null);
  const [rsvpName, setRsvpName] = useState('');
  const [rsvpContact, setRsvpContact] = useState('');
  const [rsvpRole, setRsvpRole] = useState<'Volunteer' | 'Attendee' | 'Observer'>('Volunteer');
  const [rsvpDone, setRsvpDone] = useState(false);

  usePageMeta(
    'Calendar',
    '19 tentative even-semester A.Y. 2026-27 activities and 12 completed odd-semester Epiphany events, with a month grid, RSVP dialog, and .ics downloads.',
  );

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !rootRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from('.cal-hero-rise', {
        y: 22,
        opacity: 0,
        duration: 0.65,
        stagger: 0.08,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
      });
      gsap.utils.toArray<HTMLElement>('.cal-fixture-card').forEach((card, i) => {
        gsap.fromTo(
          card,
          { y: 24, x: i % 2 === 0 ? -12 : 12, opacity: 0.5, scale: 0.97 },
          {
            y: 0,
            x: 0,
            opacity: 1,
            scale: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: card,
              start: 'top 95%',
              end: 'top 66%',
              scrub: 0.5,
            },
          },
        );
      });
    }, rootRef);
    return () => ctx.revert();
  }, [filter]);

  const showDated = filter === 'all' || filter === 'dated';
  const showTentative = filter === 'all' || filter === 'tentative' || filter === 'recurring';
  const tentativeRows =
    filter === 'recurring'
      ? liveTentativeRows.filter((row) => row.category === 'recurring')
      : liveTentativeRows;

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

  const rsvpIds = new Set(rsvps.map((r) => r.eventId));

  return (
    <div ref={rootRef} className="overflow-x-clip bg-cream text-espresso">
      {/* Kilnfield Colts FC inspired dark matchday fixture header */}
      <section className="w-full bg-espresso py-14 text-cream lg:py-20">
        <div className="spread grid gap-8 lg:grid-cols-12 lg:items-end">
          <div className="cal-hero-rise lg:col-span-8">
            <span className="inline-flex items-center rounded-full bg-coral px-4 py-1.5 font-mono-label text-[13px] font-medium text-espresso">
              Even Sem 2026-27 · {liveTentativeRows.length} tentative · {snapshot.events.length} completed
            </span>
            <h1 className="mt-5 font-poster text-[clamp(3.2rem,6.8vw,5.4rem)] font-black uppercase leading-[0.88] tracking-[-0.015em] text-cream">
              2026-27{' '}
              <span className="font-brush font-normal normal-case tracking-[0.01em] text-coral">
                calendar
              </span>
            </h1>
            <p className="mt-4 max-w-[58ch] text-[16px] leading-relaxed text-cream/80">
              Nineteen tentative <span className="whitespace-nowrap">even-semester</span> activities from the signed A.Y. 2026-27 calendar (Jan-Apr 2027), plus twelve completed <span className="whitespace-nowrap">odd-semester</span> drives from Epiphany Vol. 8.1{' '}
              <SourceChip
                tone="dark"
                source="Epiphany 8.1 p.31-41"
                label="[p.31-41]"
                epiphanyPage={31}
                note="Completed odd-semester dates, partners, and locations from the 50-page issue."
              />.
            </p>
          </div>

          <div className="flex flex-col items-start gap-2 lg:col-span-4 lg:items-end">
            <div className="inline-flex rounded-full bg-cream/10 p-1" role="group" aria-label="Calendar view mode">
              <button
                type="button"
                aria-pressed={!showMonthGrid}
                onClick={() => setShowMonthGrid(false)}
                className={cn(
                  'min-h-[42px] rounded-full px-5 font-mono-label text-[13px] transition-colors duration-150',
                  !showMonthGrid ? 'bg-coral font-medium text-espresso' : 'text-cream hover:bg-cream/10',
                )}
              >
                Fixtures
              </button>
              <button
                type="button"
                aria-pressed={showMonthGrid}
                onClick={() => setShowMonthGrid(true)}
                className={cn(
                  'min-h-[42px] rounded-full px-5 font-mono-label text-[13px] transition-colors duration-150',
                  showMonthGrid ? 'bg-coral font-medium text-espresso' : 'text-cream hover:bg-cream/10',
                )}
              >
                Month grid
              </button>
            </div>
          </div>
        </div>
      </section>

      <div className="spread py-12 lg:py-16">
      {/* Pill filter strip */}
      <div
        className="flex flex-wrap gap-1.5 sm:gap-2"
        role="group"
        aria-label="Filter calendar rows"
      >
        {(
          [
            { key: 'all', label: 'All' },
            { key: 'tentative', label: 'Even Sem (Tentative)' },
            { key: 'recurring', label: 'Recurring' },
            { key: 'dated', label: 'Odd Sem (Completed)' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            aria-pressed={filter === tab.key}
            onClick={() => setFilter(tab.key)}
            className={cn(
              'min-h-[42px] rounded-full px-3.5 text-[13.5px] font-medium transition-colors duration-150 sm:px-5 sm:text-[14px]',
              filter === tab.key
                ? 'bg-espresso text-cream'
                : 'bg-oat text-espresso hover:bg-coral/25',
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {showMonthGrid && (
        <div className="mt-8 overflow-x-auto">
          <Suspense fallback={<div className="h-72 border border-rule bg-newsprint" aria-busy="true" />}>
            <KiboCalendarView events={snapshot.events} tentative={liveTentativeRows} />
          </Suspense>
        </div>
      )}

      {/* 19 tentative even-semester A.Y. 2026-27 rows (shown first as upcoming) */}
      {showTentative && (
        <section aria-labelledby="tentative-events-heading" className="mt-10">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 id="tentative-events-heading" className="font-display text-[28px] tracking-[-0.02em] text-espresso">
                Even Semester 2026-27 (Tentative)
              </h2>
              <p className="mt-1 text-[14px] text-ink-2">
                Note: Dates are tentative and may change as per the availability of EWT Field Co-ordinators. Faculty: Dr. Nidhi Tiwari, Mr. Mahesh Biradar.
              </p>
            </div>
            <SourceChip
              source="TCET-EWT Even Sem Calendar 2026-27"
              label="[Signed PDF]"
              note="Signed 15-17 Dec 2026 by Programme Officers, HoD (ES&H), Dean SSW, Vice Principal, and Principal."
            />
          </div>

          <div className="mt-5 space-y-2.5">
            {tentativeRows.map((row, idx) => (
              <div
                key={`${row.title}-${idx}`}
                className="grid grid-cols-12 items-center gap-x-4 gap-y-1.5 rounded-[20px] border border-rule bg-cream px-5 py-3.5 transition-colors duration-150 hover:bg-oat/60"
              >
                <div className="col-span-12 sm:col-span-3">
                  <span className="font-mono-label text-[13px] font-medium text-espresso tabular-nums">
                    {row.date}
                  </span>
                  {row.dayTime && row.dayTime !== 'TBD' && (
                    <span className="block font-mono-label text-[11.5px] text-ink-2">
                      {row.dayTime}
                    </span>
                  )}
                </div>
                <span className="col-span-12 text-[16px] font-medium text-espresso sm:col-span-5">
                  {row.title}
                </span>
                <span className="col-span-6 capitalize text-[14px] text-ink-2 sm:col-span-2">
                  {row.category}
                </span>
                <span className="col-span-6 flex items-center justify-end gap-3 sm:col-span-2">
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
                      className="inline-flex min-h-[36px] items-center font-mono-label text-[12px] text-espresso underline decoration-espresso/50 underline-offset-4 hover:text-brass-ink"
                    >
                      .ics
                    </button>
                  )}
                  <span className="stamp-tentative">Tentative</span>
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Completed Odd-Semester Epiphany events (Jul - Oct 2026) */}
      {showDated && (
        <section aria-labelledby="dated-events-heading" className="mt-14">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="dated-events-heading" className="font-display text-[28px] tracking-[-0.02em] text-espresso">
              Completed odd-semester events (Jul-Oct 2026)
            </h2>
            <SourceChip
              source="Epiphany 8.1 p.31-41"
              label="[p.31-41]"
              epiphanyPage={31}
              note="Completed drives documented in Epiphany Vol. 8.1."
            />
          </div>

          <div className="mt-5 space-y-3">
            {snapshot.events.map((event) => {
              const hasRsvp = rsvpIds.has(event.id);
              return (
                <div
                  key={event.id}
                  className="cal-fixture-card touch-card-spring grid grid-cols-12 items-center gap-x-4 gap-y-3 rounded-[24px] bg-oat px-5 py-4 transition-colors duration-150 hover:bg-[#E4D9C6] will-change-transform"
                >
                  <div className="col-span-12 sm:col-span-2">
                    <span className="inline-flex items-center rounded-full bg-cream px-3 py-1 font-mono-label text-[13px] font-medium text-espresso tabular-nums whitespace-nowrap">
                      {event.date}
                    </span>
                  </div>

                  <div className="col-span-12 sm:col-span-5">
                    <Link
                      to={event.route}
                      className="inline-block min-h-[36px] py-1 font-display text-[20px] leading-snug text-espresso hover:text-brass-ink hover:underline"
                    >
                      {event.title}
                    </Link>
                    <p className="mt-0.5 text-[14px] text-ink-2">
                      {event.partner} · {event.location}
                    </p>
                  </div>

                  <div className="col-span-4 sm:col-span-2">
                    <span className="inline-flex items-center gap-2 font-mono-label text-[13px] text-espresso">
                      <span aria-hidden="true" className="h-2 w-2 rounded-full bg-sage-chip" />
                      Completed
                    </span>
                  </div>

                  <div className="col-span-8 flex flex-wrap items-center justify-end gap-x-3 gap-y-2 sm:col-span-3">
                    <SourceChip source={event.source} note={event.summary} />
                    <button
                      type="button"
                      onClick={() => openRsvp(event)}
                      className={cn(
                        'btn-press inline-flex min-h-[40px] items-center rounded-full px-5 text-[14px] font-medium',
                        hasRsvp
                          ? 'bg-sage-chip text-espresso'
                          : 'bg-coral text-espresso hover:bg-coral-hover',
                      )}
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
                      className="inline-flex min-h-[40px] items-center font-mono-label text-[13px] text-espresso underline decoration-espresso/50 underline-offset-[5px] hover:text-brass-ink hover:decoration-brass-ink"
                    >
                      .ics
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Rounded cream RSVP Dialog */}
      <Dialog open={activeEvent !== null} onOpenChange={(open) => { if (!open) setActiveEvent(null); }}>
        <DialogContent className="max-w-md rounded-[32px] border-rule-strong bg-cream p-7 text-espresso">
          {activeEvent && (
            <>
              <DialogHeader className="text-left">
                <p className="inline-flex w-fit items-center rounded-full bg-coral px-3 py-1 font-mono-label text-[13px] font-medium text-espresso">
                  {activeEvent.date}
                </p>
                <DialogTitle className="mt-2 font-display text-[28px] font-medium leading-tight text-espresso">
                  {activeEvent.title}
                </DialogTitle>
                <DialogDescription className="text-[14px] text-ink-2">
                  Three fields. Saved on this device.
                </DialogDescription>
              </DialogHeader>

              {rsvpDone ? (
                <div className="mt-3 space-y-5">
                  <p className="rounded-[20px] bg-oat p-4 text-[15px] leading-relaxed text-espresso">
                    Saved on this device for <strong>{activeEvent.title}</strong>. Download the .ics file below, or copy the details: {activeEvent.date} at {activeEvent.location}.
                  </p>
                  <div className="flex flex-wrap items-center gap-4">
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
                      className="btn-arch-dark"
                    >
                      Download .ics
                    </button>
                    <Link
                      to="/passport"
                      className="inline-flex min-h-[44px] items-center text-[15px] font-medium text-espresso underline decoration-coral decoration-2 underline-offset-[5px] hover:text-brass-ink"
                    >
                      See passport →
                    </Link>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleRsvpSubmit} className="mt-2 space-y-5">
                  <div>
                    <label htmlFor="rsvp-name" className="font-mono-label text-[13px] text-ink-2">
                      Your name
                    </label>
                    <input
                      id="rsvp-name"
                      required
                      type="text"
                      value={rsvpName}
                      onChange={(e) => setRsvpName(e.target.value)}
                      placeholder="Full name"
                      className="register-input mt-1.5"
                    />
                  </div>
                  <div>
                    <label htmlFor="rsvp-contact" className="font-mono-label text-[13px] text-ink-2">
                      Email or phone
                    </label>
                    <input
                      id="rsvp-contact"
                      required
                      type="text"
                      value={rsvpContact}
                      onChange={(e) => setRsvpContact(e.target.value)}
                      placeholder="you@college.edu"
                      className="register-input mt-1.5"
                    />
                  </div>
                  <div>
                    <label htmlFor="rsvp-role" className="font-mono-label text-[13px] text-ink-2">
                      Joining as
                    </label>
                    <select
                      id="rsvp-role"
                      value={rsvpRole}
                      onChange={(e) => setRsvpRole(e.target.value as 'Volunteer' | 'Attendee' | 'Observer')}
                      className="register-input mt-1.5"
                    >
                      <option value="Volunteer">Volunteer</option>
                      <option value="Attendee">Attendee</option>
                      <option value="Observer">Observer</option>
                    </select>
                  </div>
                  <button
                    type="submit"
                    className="btn-arch-dark w-full"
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
    </div>
  );
}
