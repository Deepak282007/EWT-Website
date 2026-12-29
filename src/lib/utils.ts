import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { isLocalMediaUrl, resolveLocalMediaUrl } from '@/lib/local-media';

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/** Swaps an item with its neighbour at +dir, leaving the array untouched at boundaries. */
export function moveListItem<T>(list: T[], index: number, dir: -1 | 1): T[] {
  const target = index + dir;
  if (index < 0 || index >= list.length || target < 0 || target >= list.length) return list;
  const copy = [...list];
  [copy[index], copy[target]] = [copy[target], copy[index]];
  return copy;
}

/** Resolves local filenames/paths and absolute https:// or data: URLs into a usable href/src. */
export function resolveAssetUrl(value: string | null | undefined): string {
  const v = (value ?? '').trim();
  if (!v) return '';
  if (isLocalMediaUrl(v)) return resolveLocalMediaUrl(v);
  if (/^(https?:|data:|blob:|\/)/i.test(v)) return v;
  return `/${v}`;
}

export function safeGetStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function safeSetStorage(key: string, value: string): boolean {
  try {
    window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export function safeParseJson<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export interface IcsEventInput {
  title: string;
  isoDate: string | null;
  /** Optional inclusive end date (YYYY-MM-DD) for multi-day all-day events. */
  endIsoDate?: string | null;
  location: string;
  description: string;
}

const ICS_MONTH_MAP: Record<string, number> = {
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

function formatIsoDateUtc(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Shifts a YYYY-MM-DD date string by whole days in UTC without DST/timezone drift. */
export function addDaysToIsoDate(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, (d || 1) + days));
  return formatIsoDateUtc(dt);
}

/**
 * Parses human-readable EWT schedule labels into inclusive all-day YYYY-MM-DD bounds.
 * Returns null for TBA / unscheduled entries so users never get fake calendar dates.
 */
export function parseEventDateRange(
  dateLabel: string,
): { startIso: string; endIso: string } | null {
  const lower = dateLabel.toLowerCase();
  if (lower.includes('yet to be') || lower.includes('tba')) return null;

  // Multi-day same-month range, e.g. "Fri & Sat, 26 & 27 Feb 2027" or "Thu - Sat, 1st - 3rd Apr 2027"
  const rangeMatch = dateLabel.match(
    /(\d{1,2})(?:st|nd|rd|th)?\s*(?:&|-)\s*(\d{1,2})(?:st|nd|rd|th)?\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+(\d{4})/i,
  );
  if (rangeMatch) {
    const startDay = Number(rangeMatch[1]);
    const endDay = Number(rangeMatch[2]);
    const month = ICS_MONTH_MAP[rangeMatch[3].toLowerCase()];
    const year = Number(rangeMatch[4]);
    if (month !== undefined && !Number.isNaN(startDay) && !Number.isNaN(endDay) && !Number.isNaN(year)) {
      const startIso = formatIsoDateUtc(new Date(Date.UTC(year, month, startDay)));
      const endIso = formatIsoDateUtc(new Date(Date.UTC(year, month, Math.max(startDay, endDay))));
      return { startIso, endIso };
    }
  }

  // Recurring / cross-month label where the year is only on the range end: "23 Jan - 10 Apr 2027 · Every Sat & Sun"
  const crossMonthStart = dateLabel.match(
    /(\d{1,2})(?:st|nd|rd|th)?\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s*-\s*\d{1,2}(?:st|nd|rd|th)?\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+(\d{4})/i,
  );
  if (crossMonthStart) {
    const day = Number(crossMonthStart[1]);
    const month = ICS_MONTH_MAP[crossMonthStart[2].toLowerCase()];
    const year = Number(crossMonthStart[3]);
    if (month !== undefined && !Number.isNaN(day) && !Number.isNaN(year)) {
      const iso = formatIsoDateUtc(new Date(Date.UTC(year, month, day)));
      return { startIso: iso, endIso: iso };
    }
  }

  // Single explicit date
  const singleMatch = dateLabel.match(
    /(\d{1,2})(?:st|nd|rd|th)?\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+(\d{4})/i,
  );
  if (singleMatch) {
    const day = Number(singleMatch[1]);
    const month = ICS_MONTH_MAP[singleMatch[2].toLowerCase()];
    const year = Number(singleMatch[3]);
    if (month !== undefined && !Number.isNaN(day) && !Number.isNaN(year)) {
      const iso = formatIsoDateUtc(new Date(Date.UTC(year, month, day)));
      return { startIso: iso, endIso: iso };
    }
  }

  return null;
}

/** Builds a Google Calendar all-day event link (exclusive end date per Google Calendar spec). */
export function buildGoogleCalendarUrl(event: IcsEventInput): string | null {
  if (!event.isoDate) return null;
  const startClean = event.isoDate.replace(/-/g, '');
  const endInclusive = event.endIsoDate ?? event.isoDate;
  const endExclusive = addDaysToIsoDate(endInclusive, 1).replace(/-/g, '');
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${event.title} (TCET-EWT)`,
    dates: `${startClean}/${endExclusive}`,
    details: event.description,
    location: event.location,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

export function downloadIcsFile(event: IcsEventInput): void {
  const startIso = event.isoDate ?? '2026-10-24';
  const endInclusive = event.endIsoDate ?? startIso;
  const cleanDate = startIso.replace(/-/g, '');
  const cleanEndDate = addDaysToIsoDate(endInclusive, 1).replace(/-/g, '');
  const uid = `${cleanDate}-${event.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}@tcetewt`;
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//TCET-EWT//The Open Book//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${cleanDate}T090000Z`,
    `DTSTART;VALUE=DATE:${cleanDate}`,
    `DTEND;VALUE=DATE:${cleanEndDate}`,
    `SUMMARY:${escapeIcsText(`${event.title} (TCET-EWT)`)}`,
    `LOCATION:${escapeIcsText(event.location)}`,
    `DESCRIPTION:${escapeIcsText(event.description)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `ewt-${event.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.ics`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export function isInstagramWebView(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Instagram/i.test(navigator.userAgent);
}

/**
 * Checks whether an image path is explicitly safe and exists in our verified public bank.
 * Blocks blank paper textures, clipart scraps, and non-existent paths.
 */
const VERIFIED_SAFE_IMAGES = new Set<string>([
  '/images/brand/tcet-logo.png',
  '/images/brand/ewt-logo.png',
  '/images/hero.webp',
  '/images/hero-editorial.webp',
  '/images/avatar.jpg',
  '/images/epiphany_cover.webp',
  '/images/p28_x2806.webp',
  '/images/p30_x2814.webp',
  '/images/p30_x2815.webp',
  '/images/p31_x2827.webp',
  '/images/p33_x2847.webp',
  '/images/p33_x2848.webp',
  '/images/p34_x2850.webp',
  '/images/p34_x2851.webp',
  '/images/p35_x2858.webp',
  '/images/p35_x2859.webp',
  '/images/p36_x2868.webp',
  '/images/p36_x2869.webp',
  '/images/p36_x2870.webp',
  '/images/p37_x2873.webp',
  '/images/p38_swachhata_1.webp',
  '/images/p38_swachhata_2.webp',
  '/images/p39_x2888.webp',
  '/images/p40_x2892.webp',
  '/images/p41_x2896.webp',
  '/images/p42_x2900.webp',
  '/images/p43_x2901.webp',
  '/images/p45_x2905.webp',
  '/images/p46_x2911.webp',
  '/images/p46_x2913.webp',
  '/images/p46_x2914.webp',
  '/images/portraits/p46_x2911.webp',
  '/images/portraits/p46_x2913.webp',
  '/images/portraits/p46_x2914.webp',
  '/images/p06_x2742.webp',
  '/images/team/faculty-lochan-jolly.webp',
  '/images/team/faculty-nidhi-tiwari.webp',
  '/images/team/faculty-mahesh-biradar.webp',
  '/images/team/faculty-ela-agarkar.webp',
  '/images/team/faculty-b-k-mishra.webp',
  '/images/team/mgr-soumili-das.webp',
  '/images/team/mgr-harsh-singh.webp',
  '/images/team/mgr-vaishnavi-pathak.webp',
  '/images/team/mgr-daksh-jain.webp',
  '/images/team/mgr-rudra-mishra.webp',
  '/images/team/mgr-bhumi-sodagara.webp',
  '/images/team/lead-kirti-yadav.webp',
  '/images/team/lead-naveen-suthar.webp',
  '/images/team/lead-simran-chauhan.webp',
  '/images/team/lead-sneha-chaudhary.webp',
  '/images/team/lead-ansh-nakade.webp',
  '/images/team/lead-shubham-tivarekar.webp',
  '/images/team/lead-shruti-nale.webp',
  '/images/team/lead-aryan-gupta.webp',
  '/images/team/lead-diya-dinesh.webp',
  '/images/team/lead-pragya-tripathi.webp',
  '/images/team/group-chapter-faculty.webp',
  '/images/team/group-core-faculty.webp',
  '/images/team/group-core-managers.webp',
  '/images/team/group-working-committee.webp',
  '/images/team/group-domain-cultural.webp',
  '/images/team/group-domain-sponsorship.webp',
  '/images/team/group-domain-documentation.webp',
  '/images/team/group-domain-events.webp',
  '/images/team/group-domain-creative.webp',
  '/images/team/group-domain-technical.webp',
  '/images/team/group-managers-women.webp',
  '/images/team/group-managers-men.webp',
  '/images/drive/swachhata-group-wide.webp',
  '/images/drive/diwali-group-wide.webp',
  '/images/drive/cohort-blazers-wide.webp',
  '/images/drive/cohort-boys.webp',
  '/images/drive/anti-ragging-team.webp',
]);

export function getVerifiedImagePaths(): string[] {
  return [...VERIFIED_SAFE_IMAGES];
}

export function getSafePublicImage(path: string | null | undefined): string | null {
  if (!path) return null;
  const basePath = path.split('?')[0] ?? path;
  if (VERIFIED_SAFE_IMAGES.has(basePath)) return path;
  if (isLocalMediaUrl(path)) return resolveLocalMediaUrl(path) || null;
  if (/^\/images\/(drive|team|portraits|brand|epiphany)\/[A-Za-z0-9._/-]+\.(webp|png|jpg|jpeg)(\?v=[A-Za-z0-9_-]+)?$/i.test(path)) {
    return path;
  }
  if (/^https:\/\/[^\s"'<>]+$/i.test(path)) return path;
  if (/^blob:[^\s"'<>]+$/i.test(path)) return path;
  if (/^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(path)) return path;
  return null;
}
