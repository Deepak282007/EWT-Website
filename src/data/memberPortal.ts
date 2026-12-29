import { SHEET_EVENT_COLUMNS, SEED_MEMBER_ROSTER, type SheetEventColumn } from '@/data/memberRosterSeed';
import { UPCOMING_MEMBER_EVENTS, type UpcomingMemberEvent } from '@/data/upcomingEvents';
import { generateSalt, hashMemberPassword } from '@/lib/auth-hash';
import { broadcastLocalUpdate, subscribeLocalUpdate } from '@/lib/local-sync';

export type ActivityCategory =
  | 'School Visits'
  | 'Campus Drives'
  | 'Awareness & City'
  | 'Editorial & Print'
  | 'Orientation & Core';

export type MemberRoleType = 'Core' | 'Working Committee' | 'Member';

export interface MemberActivity {
  id: string;
  title: string;
  category: ActivityCategory;
  date: string;
  hours: number;
  verified: boolean;
  source: string;
  eventColId?: string;
}

export interface MemberProfile {
  srNo?: number;
  username?: string;
  passwordSalt?: string;
  passwordHash?: string;
  name: string;
  email: string;
  rollNo: string;
  classDiv?: string;
  branchYear: string;
  roleType?: MemberRoleType;
  position?: string;
  dlleProject: string;
  previousAictePts: number; // points earned in prior semesters/years
  facultySignedOff?: boolean;
  reportSubmitted?: boolean;
  activities: MemberActivity[];
  updatedAt?: string;
  sessionToken?: string;
  source?: 'local';
}

export type { SheetEventColumn, UpcomingMemberEvent };
export { UPCOMING_MEMBER_EVENTS };

export const DLLE_TARGET_HOURS = 120;
export const DLLE_GRACE_MARKS = 10;
export const AICTE_TARGET_POINTS = 100;
export const HOURS_PER_AICTE_POINT = 4;

/** Exact AICTE conversion per chapter rule: 4 hours = 1 point. */
export function hoursToAictePoints(hours: number): number {
  return Math.round((hours / HOURS_PER_AICTE_POINT) * 100) / 100;
}

export function formatPts(pts: number): string {
  if (Number.isInteger(pts)) return `${pts}`;
  const rounded = Math.round(pts * 100) / 100;
  return Number.isInteger(rounded) ? `${rounded}` : String(rounded);
}

// v2 key automatically replaces the legacy 3-person demo cache with the 153-member Google Sheet roster
export const MEMBER_ROSTER_KEY = 'ewt_member_roster_v2';
export const EVENT_COLUMNS_KEY = 'ewt_event_columns_v1';
export const MEMBER_SESSION_KEY = 'ewt_member_session_v2';
export const ROSTER_UPDATED_EVENT = 'ewt-roster-updated';
export const ROSTER_BROADCAST_CHANNEL = 'ewt-roster-sync';

function broadcastRosterUpdate(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(ROSTER_UPDATED_EVENT));
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(ROSTER_BROADCAST_CHANNEL);
      ch.postMessage({ type: 'roster-updated', at: Date.now() });
      ch.close();
    }
  } catch {
    // ignore BroadcastChannel failures in restricted contexts
  }
}

export const DEFAULT_MEMBER_ROSTER: MemberProfile[] = SEED_MEMBER_ROSTER;
export const DEFAULT_EVENT_COLUMNS: SheetEventColumn[] = SHEET_EVENT_COLUMNS;

export function getMemberTotalHours(member: MemberProfile): number {
  const sum = member.activities.reduce((acc, a) => acc + (Number(a.hours) || 0), 0);
  return Math.round(sum * 100) / 100;
}

export function getMemberVerifiedHours(member: MemberProfile): number {
  const sum = member.activities
    .filter((a) => a.verified)
    .reduce((acc, a) => acc + (Number(a.hours) || 0), 0);
  return Math.round(sum * 100) / 100;
}

export function getMemberAictePts(member: MemberProfile): number {
  const ewtPts = hoursToAictePoints(getMemberTotalHours(member));
  return Math.round(((Number(member.previousAictePts) || 0) + ewtPts) * 100) / 100;
}

export function getMemberEventHours(member: MemberProfile, eventColId: string): number {
  return member.activities
    .filter((a) => a.eventColId === eventColId)
    .reduce((sum, a) => sum + (Number(a.hours) || 0), 0);
}

export function setMemberEventHours(
  member: MemberProfile,
  col: SheetEventColumn,
  hours: number,
): MemberProfile {
  const clean = Math.max(0, Math.round(hours * 100) / 100);
  const rest = member.activities.filter((a) => a.eventColId !== col.id);
  const updatedAt = new Date().toISOString();
  if (clean <= 0) {
    return { ...member, activities: rest, updatedAt };
  }
  const existing = member.activities.find((a) => a.eventColId === col.id);
  const nextEntry: MemberActivity = existing
    ? { ...existing, title: col.label, category: col.category, date: col.date, hours: clean }
    : {
        id: `col-${col.id}-${member.username ?? member.rollNo}`,
        title: col.label,
        category: col.category,
        date: col.date,
        hours: clean,
        verified: true,
        source: col.source,
        eventColId: col.id,
      };
  return { ...member, activities: [...rest, nextEntry], updatedAt };
}

export function findMemberByIdentity(
  roster: MemberProfile[],
  identifier: string,
  rollNo?: string,
): MemberProfile | undefined {
  const id = identifier.trim().toLowerCase();
  const r = (rollNo ?? '').trim().toLowerCase();
  return roster.find(
    (m) =>
      (id && m.username?.toLowerCase() === id) ||
      (id && m.email.toLowerCase() === id) ||
      (id && m.rollNo.toLowerCase() === id) ||
      (r && m.rollNo.toLowerCase() === r),
  );
}

/**
 * Resolves the freshest member record between the authenticated session and the local roster.
 */
export function resolveActiveMember(
  sessionMember: MemberProfile | null,
  roster: MemberProfile[],
): MemberProfile | null {
  if (!sessionMember) return null;
  const rosterMatch = findMemberByIdentity(
    roster,
    sessionMember.username ?? sessionMember.email,
    sessionMember.rollNo,
  );
  if (!rosterMatch) return sessionMember;

  const sessionTs = Date.parse(sessionMember.updatedAt ?? '') || 0;
  const rosterTs = Date.parse(rosterMatch.updatedAt ?? '') || 0;

  if (rosterTs > sessionTs) {
    return {
      ...rosterMatch,
      sessionToken: sessionMember.sessionToken ?? rosterMatch.sessionToken,
      source: sessionMember.source ?? rosterMatch.source,
    };
  }
  if (sessionTs > rosterTs) {
    return sessionMember;
  }
  if (Boolean(sessionMember.sessionToken)) {
    return sessionMember;
  }
  return rosterMatch;
}

/** Checks whether two member snapshots have identical display data (avoids needless localStorage churn). */
export function isSameMemberSnapshot(a: MemberProfile | null, b: MemberProfile): boolean {
  if (!a) return false;
  if (
    a.username !== b.username ||
    a.updatedAt !== b.updatedAt ||
    a.name !== b.name ||
    a.roleType !== b.roleType ||
    a.position !== b.position ||
    a.previousAictePts !== b.previousAictePts ||
    a.facultySignedOff !== b.facultySignedOff ||
    a.reportSubmitted !== b.reportSubmitted ||
    a.sessionToken !== b.sessionToken
  ) {
    return false;
  }
  return JSON.stringify(a.activities) === JSON.stringify(b.activities);
}

/** Merges two roster snapshots by updatedAt (newest wins). */
export function mergeRosterByTimestamp(
  remoteMembers: MemberProfile[],
  localMembers: MemberProfile[],
): { merged: MemberProfile[]; toPush: MemberProfile[] } {
  const keyOf = (m: MemberProfile) => (m.username ?? m.email).trim().toLowerCase();
  const remoteMap = new Map(remoteMembers.map((m) => [keyOf(m), m]));
  const mergedMap = new Map<string, MemberProfile>(remoteMap);
  const toPush: MemberProfile[] = [];

  for (const local of localMembers) {
    const k = keyOf(local);
    const remote = remoteMap.get(k);
    if (!remote) {
      mergedMap.set(k, local);
      toPush.push(local);
      continue;
    }
    const localTs = Date.parse(local.updatedAt ?? '') || 0;
    const remoteTs = Date.parse(remote.updatedAt ?? '') || 0;
    if (localTs > remoteTs) {
      mergedMap.set(k, local);
      toPush.push(local);
    }
  }

  return {
    merged: Array.from(mergedMap.values()).sort((a, b) => (a.srNo ?? 9999) - (b.srNo ?? 9999)),
    toPush,
  };
}

/** Authenticates a member against the local roster using the stored salted password hash. */
export async function authenticateMember(
  identifier: string,
  password: string,
  roster: MemberProfile[],
): Promise<{ ok: true; member: MemberProfile } | { ok: false; error: string }> {
  const cleanId = identifier.trim();
  const cleanPw = password.trim();
  if (!cleanId || !cleanPw) {
    return { ok: false, error: 'Enter both your username and password.' };
  }

  const localMatch = findMemberByIdentity(roster, cleanId);
  if (localMatch && localMatch.passwordHash && localMatch.passwordSalt) {
    const computed = await hashMemberPassword(cleanPw, localMatch.passwordSalt);
    if (computed === localMatch.passwordHash) {
      return { ok: true, member: localMatch };
    }
  }

  if (!localMatch) {
    return { ok: false, error: 'No member found with that username or email. Contact EWT Admin for your credentials.' };
  }
  return { ok: false, error: 'Incorrect password. Passwords are case-sensitive (format: Ewt-AB12-CD34).' };
}

/** Verifies the member's current password and rotates the local salted SHA-256 hash. */
export async function changeMemberPassword(
  identifier: string,
  currentPassword: string,
  newPassword: string,
  roster: MemberProfile[],
): Promise<{ ok: true; updatedRoster: MemberProfile[] } | { ok: false; error: string }> {
  const cleanId = identifier.trim();
  const cleanCurrent = currentPassword.trim();
  const cleanNext = newPassword.trim();

  if (!cleanCurrent || !cleanNext) {
    return { ok: false, error: 'Enter both your current password and a new password.' };
  }
  if (cleanNext.length < 8) {
    return { ok: false, error: 'New password must be at least 8 characters long.' };
  }
  if (cleanNext === cleanCurrent) {
    return { ok: false, error: 'Choose a new password different from your current one.' };
  }

  const localMatch = findMemberByIdentity(roster, cleanId);
  if (!localMatch || !localMatch.passwordHash || !localMatch.passwordSalt) {
    return { ok: false, error: 'Member record not found on this device. Ask an EWT Admin to reset your password.' };
  }

  const computedCurrent = await hashMemberPassword(cleanCurrent, localMatch.passwordSalt);
  if (computedCurrent !== localMatch.passwordHash) {
    return { ok: false, error: 'Your current password is incorrect.' };
  }

  const newSalt = generateSalt(12);
  const newHash = await hashMemberPassword(cleanNext, newSalt);

  const updatedRoster = roster.map((m) =>
    (m.username && localMatch.username && m.username === localMatch.username) ||
    m.rollNo === localMatch.rollNo
      ? { ...m, passwordSalt: newSalt, passwordHash: newHash, updatedAt: new Date().toISOString() }
      : m,
  );

  saveMemberRoster(updatedRoster);
  notifyMembersUpdatedLocal([cleanId]);
  return { ok: true, updatedRoster };
}

export function loadEventColumns(): SheetEventColumn[] {
  if (typeof window === 'undefined') return DEFAULT_EVENT_COLUMNS;
  try {
    const raw = window.localStorage.getItem(EVENT_COLUMNS_KEY);
    if (!raw) return DEFAULT_EVENT_COLUMNS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed as SheetEventColumn[];
    }
    return DEFAULT_EVENT_COLUMNS;
  } catch {
    return DEFAULT_EVENT_COLUMNS;
  }
}

export function saveEventColumns(
  columns: SheetEventColumn[],
): { ok: true } | { ok: false; error: string } {
  if (typeof window === 'undefined') return { ok: true };
  try {
    window.localStorage.setItem(EVENT_COLUMNS_KEY, JSON.stringify(columns));
    broadcastRosterUpdate();
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error && err.name === 'QuotaExceededError'
          ? 'Browser storage is full. Clear old uploaded media or CMS drafts so changes save.'
          : 'Could not save event columns locally.',
    };
  }
}

export function loadMemberRoster(): MemberProfile[] {
  if (typeof window === 'undefined') return DEFAULT_MEMBER_ROSTER;
  try {
    const raw = window.localStorage.getItem(MEMBER_ROSTER_KEY);
    if (!raw) return DEFAULT_MEMBER_ROSTER;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed as MemberProfile[];
    }
    return DEFAULT_MEMBER_ROSTER;
  } catch {
    return DEFAULT_MEMBER_ROSTER;
  }
}

export function saveMemberRoster(
  roster: MemberProfile[],
): { ok: true } | { ok: false; error: string } {
  if (typeof window === 'undefined') return { ok: true };
  try {
    window.localStorage.setItem(MEMBER_ROSTER_KEY, JSON.stringify(roster));
    broadcastRosterUpdate();
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error && err.name === 'QuotaExceededError'
          ? 'Browser storage is full: member hours were NOT saved locally. Free browser storage and try again.'
          : 'Could not save member roster locally.',
    };
  }
}

/** Broadcasts a lightweight non-PII ping so open member tabs refresh instantly after an Admin edit. */
export function notifyMembersUpdatedLocal(usernames: string[]): void {
  if (usernames.length === 0) return;
  broadcastLocalUpdate('member-updated', {
    usernames: usernames.map((u) => u.toLowerCase()),
    at: Date.now(),
  });
}

/** Subscribes to non-PII member update pings across open tabs. */
export function subscribeMemberUpdatesLocal(onUpdate: (usernames: string[]) => void): () => void {
  return subscribeLocalUpdate('member-updated', (payload) => {
    const list = (payload as { usernames?: unknown } | undefined)?.usernames;
    if (Array.isArray(list)) {
      onUpdate(list.map((v) => String(v).toLowerCase()));
    } else {
      onUpdate(['*']);
    }
  });
}

export const ROADMAP_LANES = [
  {
    num: '01',
    title: 'Enroll & orient',
    detail: 'Join TCET-EWT under MU Ordinance 229-A. Choose one extension project and confirm no NSS, NCC, or Sports overlap.',
    range: '4–8 hrs',
    minHours: 4,
    color: '#ec3b41',
    text: '#0e0e10',
  },
  {
    num: '02',
    title: 'Weekend schools',
    detail: 'Show up at Vidya Vikas and Matrubhumi School for steady mentoring, alphabet practice, and creative mornings.',
    range: '40–60 hrs',
    minHours: 40,
    color: '#ffb300',
    text: '#0e0e10',
  },
  {
    num: '03',
    title: 'Campus drives',
    detail: 'Host Karnival, Pen & Pixel, the Seva Vivek rakhi stall, TSDW awareness plays, and magazine editing sprints.',
    range: '30–40 hrs',
    minHours: 80,
    color: '#22c35d',
    text: '#0e0e10',
  },
  {
    num: '04',
    title: '120 hrs · +10 marks',
    detail: 'Hit 120 verified hours with attendance proof and final report annexures to qualify for up to 10 grace marks.',
    range: '120 hrs',
    minHours: 120,
    color: '#3d84f7',
    text: '#0e0e10',
  },
  {
    num: '05',
    title: '100 AICTE points',
    detail: 'Every 4 hours converts to 1 activity point (400 hrs cumulative across your degree to hit 100 graduation points).',
    range: '400 hrs',
    minHours: 400,
    color: '#ff5b37',
    text: '#0e0e10',
  },
] as const;

export const TUNNEL_PHOTOS = [
  '/images/p30_x2815.webp',
  '/images/p31_x2827.webp',
  '/images/p33_x2847.webp',
  '/images/p34_x2850.webp',
  '/images/p35_x2858.webp',
  '/images/p36_x2868.webp',
  '/images/p37_x2873.webp',
  '/images/p38_swachhata_1.webp',
  '/images/p39_x2888.webp',
  '/images/p40_x2892.webp',
  '/images/p41_x2896.webp',
  '/images/drive/school-aug1-group.webp',
  '/images/drive/pen-pixel-lab.webp',
  '/images/drive/worli-tiranga-1.webp',
  '/images/drive/rakhi-stall-lobby.webp',
  '/images/drive/slp-day1-banner.webp',
] as const;
