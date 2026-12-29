import { SHEET_EVENT_COLUMNS, SEED_MEMBER_ROSTER, type SheetEventColumn } from '@/data/memberRosterSeed';
import { UPCOMING_MEMBER_EVENTS, type UpcomingMemberEvent } from '@/data/upcomingEvents';
import { generateSalt, hashMemberPassword } from '@/lib/auth-hash';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase';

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
  source?: 'supabase' | 'local';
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
export const ROSTER_REALTIME_CHANNEL = 'ewt-member-sync-live';
const SEED_EPOCH_ISO = '2026-01-01T00:00:00.000Z';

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
 * Never allows the stale static seed to overwrite a live Supabase login record.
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
  // Equal/missing timestamps: preserve live Supabase login over static seed
  if (sessionMember.source === 'supabase' || Boolean(sessionMember.sessionToken)) {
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

/** Merges remote Supabase rows with local rows by updatedAt (newest wins; never lets stale local seed clobber remote). */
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

export const isStrictSupabaseAuth =
  isSupabaseConfigured && import.meta.env.VITE_DISABLE_LOCAL_SEED === 'true';

/** Authenticates a member strictly via Supabase RPC first when configured; falls back to local seed only if strict mode is off. */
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

  // 1. Always prefer live Supabase secure RPC when configured (source of truth for hours + rotated passwords)
  if (isSupabaseConfigured) {
    const sb = getSupabaseClient();
    if (sb) {
      try {
        const { data, error } = await sb.rpc('ewt_member_login', {
          p_identifier: cleanId,
          p_password: cleanPw,
        });
        if (!error && data && typeof data === 'object') {
          const remote = data as MemberProfile;
          return {
            ok: true,
            member: {
              ...remote,
              source: 'supabase',
              updatedAt: remote.updatedAt ?? new Date().toISOString(),
            },
          };
        }
        if (isStrictSupabaseAuth) {
          return {
            ok: false,
            error: error
              ? 'Could not reach member login service. Please try again.'
              : 'Invalid username, email, or password.',
          };
        }
        // If live Supabase explicitly rejected the login, don't fall back to stale static seed
        if (!error && data === null) {
          const localOnly = findMemberByIdentity(roster, cleanId);
          const localEditTs = Date.parse(localOnly?.updatedAt ?? '') || 0;
          const seedEpochTs = Date.parse(SEED_EPOCH_ISO);
          if (!localOnly || localEditTs <= seedEpochTs) {
            return { ok: false, error: 'Invalid username, email, or password.' };
          }
        }
      } catch {
        if (isStrictSupabaseAuth) {
          return { ok: false, error: 'Member login service is temporarily unavailable.' };
        }
      }
    }
  }

  // 2. Local roster fallback (disabled automatically when VITE_DISABLE_LOCAL_SEED=true)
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

/** Verifies the member's current password and rotates it via Supabase RPC (or local SHA-256 hash when strict mode is off). */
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

  // 1. Call Supabase RPC directly when configured so Supabase-only members can rotate passwords
  let remoteChanged = false;
  if (isSupabaseConfigured) {
    const sb = getSupabaseClient();
    if (sb) {
      try {
        const { data, error } = await sb.rpc('ewt_member_change_password', {
          p_identifier: cleanId,
          p_current_password: cleanCurrent,
          p_new_password: cleanNext,
        });
        if (!error && data === true) {
          remoteChanged = true;
        } else if (isStrictSupabaseAuth) {
          return {
            ok: false,
            error: 'Current password is incorrect or account was not found.',
          };
        }
      } catch {
        if (isStrictSupabaseAuth) {
          return { ok: false, error: 'Password service is temporarily unavailable.' };
        }
      }
    }
  }

  if (remoteChanged && isStrictSupabaseAuth) {
    return { ok: true, updatedRoster: roster };
  }

  const localMatch = findMemberByIdentity(roster, cleanId);
  if (!localMatch || !localMatch.passwordHash || !localMatch.passwordSalt) {
    if (remoteChanged) return { ok: true, updatedRoster: roster };
    return { ok: false, error: 'Member record not found on this device. Ask an EWT Admin to reset your password.' };
  }

  const computedCurrent = await hashMemberPassword(cleanCurrent, localMatch.passwordSalt);
  if (computedCurrent !== localMatch.passwordHash) {
    if (remoteChanged) return { ok: true, updatedRoster: roster };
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
          ? 'Browser storage is full. Sign in with Supabase Admin or clear old CMS draft images so changes save.'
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
          ? 'Browser storage is full: member hours were NOT saved locally. Connect Supabase Admin or free storage.'
          : 'Could not save member roster locally.',
    };
  }
}

function toMemberRow(m: MemberProfile) {
  return {
    username: m.username ?? m.email.split('@')[0],
    sr_no: m.srNo ?? 0,
    password_salt: m.passwordSalt ?? '',
    password_hash: m.passwordHash ?? '',
    name: m.name,
    email: m.email,
    roll_no: m.rollNo,
    class_div: m.classDiv ?? m.branchYear,
    branch_year: m.branchYear,
    role_type: m.roleType ?? 'Member',
    position: m.position ?? 'EWT Volunteer',
    dlle_project: m.dlleProject,
    previous_aicte_pts: Number(m.previousAictePts) || 0,
    faculty_signed_off: Boolean(m.facultySignedOff),
    report_submitted: Boolean(m.reportSubmitted),
    activities: m.activities,
    updated_at: m.updatedAt ?? SEED_EPOCH_ISO,
  };
}

function fromMemberRow(row: Record<string, unknown>): MemberProfile {
  return {
    srNo: typeof row.sr_no === 'number' ? row.sr_no : undefined,
    username: String(row.username ?? ''),
    passwordSalt: typeof row.password_salt === 'string' ? row.password_salt : undefined,
    passwordHash: typeof row.password_hash === 'string' ? row.password_hash : undefined,
    name: String(row.name ?? ''),
    email: String(row.email ?? ''),
    rollNo: String(row.roll_no ?? ''),
    classDiv: typeof row.class_div === 'string' ? row.class_div : undefined,
    branchYear: String(row.branch_year ?? ''),
    roleType: (row.role_type as MemberRoleType) ?? 'Member',
    position: typeof row.position === 'string' ? row.position : undefined,
    dlleProject: String(row.dlle_project ?? 'Education for All (EFA) · TCET-EWT'),
    previousAictePts: Number(row.previous_aicte_pts) || 0,
    facultySignedOff: Boolean(row.faculty_signed_off),
    reportSubmitted: Boolean(row.report_submitted),
    activities: Array.isArray(row.activities) ? (row.activities as MemberActivity[]) : [],
    updatedAt: typeof row.updated_at === 'string' ? row.updated_at : undefined,
    source: 'supabase',
  };
}

function toColumnRow(c: SheetEventColumn, sortOrder: number) {
  return {
    id: c.id,
    label: c.label,
    event_date: c.date,
    category: c.category,
    source: c.source,
    sort_order: sortOrder,
    updated_at: new Date().toISOString(),
  };
}

function fromColumnRow(row: Record<string, unknown>): SheetEventColumn {
  return {
    id: String(row.id ?? ''),
    label: String(row.label ?? ''),
    date: String(row.event_date ?? ''),
    category: (row.category as ActivityCategory) ?? 'Campus Drives',
    source: String(row.source ?? 'Admin sheet'),
  };
}

export async function getSupabaseAdminSession(): Promise<{
  hasSession: boolean;
  email: string | null;
}> {
  const sb = getSupabaseClient();
  if (!sb) return { hasSession: false, email: null };
  try {
    const { data } = await sb.auth.getSession();
    const user = data.session?.user;
    return { hasSession: Boolean(user), email: user?.email ?? null };
  } catch {
    return { hasSession: false, email: null };
  }
}

export async function fetchRosterFromSupabase(): Promise<
  | { ok: true; members: MemberProfile[]; columns: SheetEventColumn[] }
  | { ok: false; error: string }
> {
  const sb = getSupabaseClient();
  if (!sb) return { ok: false, error: 'Supabase is not configured.' };
  try {
    const [colRes, memRes] = await Promise.all([
      sb.from('ewt_event_columns').select('*').order('sort_order', { ascending: true }),
      sb.from('ewt_members').select('*').order('sr_no', { ascending: true }),
    ]);
    if (colRes.error) return { ok: false, error: colRes.error.message };
    if (memRes.error) return { ok: false, error: memRes.error.message };
    const columns = Array.isArray(colRes.data)
      ? (colRes.data as Record<string, unknown>[]).map(fromColumnRow)
      : [];
    const members = Array.isArray(memRes.data)
      ? (memRes.data as Record<string, unknown>[]).map(fromMemberRow)
      : [];
    return { ok: true, members, columns };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to fetch from Supabase.' };
  }
}

export async function upsertMembersToSupabase(
  members: MemberProfile[],
): Promise<{ ok: true; count: number } | { ok: false; error: string }> {
  const sb = getSupabaseClient();
  if (!sb) return { ok: false, error: 'Supabase is not configured.' };
  if (members.length === 0) return { ok: true, count: 0 };
  const rows = members.map(toMemberRow);
  const chunkSize = 50;
  for (let i = 0; i < rows.length; i += chunkSize) {
    const { error } = await sb.from('ewt_members').upsert(rows.slice(i, i + chunkSize));
    if (error) return { ok: false, error: error.message };
  }
  return { ok: true, count: rows.length };
}

export async function deleteMemberFromSupabase(
  username: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const sb = getSupabaseClient();
  if (!sb) return { ok: false, error: 'Supabase is not configured.' };
  const { error } = await sb.from('ewt_members').delete().eq('username', username);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function upsertEventColumnsToSupabase(
  columns: SheetEventColumn[],
): Promise<{ ok: true } | { ok: false; error: string }> {
  const sb = getSupabaseClient();
  if (!sb) return { ok: false, error: 'Supabase is not configured.' };
  const { error } = await sb
    .from('ewt_event_columns')
    .upsert(columns.map((c, idx) => toColumnRow(c, idx)));
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function syncRosterToSupabase(
  roster: MemberProfile[],
  columns: SheetEventColumn[],
): Promise<{ ok: true; count: number } | { ok: false; error: string }> {
  const sb = getSupabaseClient();
  if (!sb) {
    return {
      ok: false,
      error: 'Supabase is not configured. Export CSV or set VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY.',
    };
  }
  const colRes = await upsertEventColumnsToSupabase(columns);
  if (!colRes.ok) return colRes;
  return upsertMembersToSupabase(roster);
}

/** Fetches the latest member record using the opaque session token issued by ewt_member_login. */
export async function refreshMemberFromSupabase(
  sessionToken: string,
): Promise<
  | { ok: true; member: MemberProfile }
  | { ok: false; expired?: boolean; unsupported?: boolean; error: string }
> {
  const sb = getSupabaseClient();
  if (!sb) return { ok: false, unsupported: true, error: 'Supabase is not configured.' };
  try {
    const { data, error } = await sb.rpc('ewt_member_get_me', { p_token: sessionToken });
    if (error) {
      const msg = error.message || '';
      const isMissing = error.code === 'PGRST202' || /could not find the function/i.test(msg);
      return { ok: false, unsupported: isMissing, error: msg };
    }
    if (!data || typeof data !== 'object') {
      return { ok: false, expired: true, error: 'Session expired. Sign in again to refresh.' };
    }
    const remote = data as MemberProfile;
    return {
      ok: true,
      member: {
        ...remote,
        sessionToken,
        source: 'supabase',
        updatedAt: remote.updatedAt ?? new Date().toISOString(),
      },
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Refresh failed.' };
  }
}

export async function logoutMemberFromSupabase(sessionToken?: string): Promise<void> {
  if (!sessionToken) return;
  const sb = getSupabaseClient();
  if (!sb) return;
  try {
    await sb.rpc('ewt_member_logout', { p_token: sessionToken });
  } catch {
    // best effort revoke
  }
}

/**
 * Broadcasts a lightweight non-PII invalidation ping over Supabase Realtime so open member
 * phones immediately pull their latest record via ewt_member_get_me (no password or hour data sent).
 */
export async function notifyMembersUpdatedRemote(usernames: string[]): Promise<void> {
  const sb = getSupabaseClient();
  if (!sb || usernames.length === 0) return;
  try {
    const channel = sb.channel(ROSTER_REALTIME_CHANNEL);
    await new Promise<void>((resolve) => {
      const timer = setTimeout(() => {
        void sb.removeChannel(channel);
        resolve();
      }, 2000);
      channel.subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          void channel
            .send({
              type: 'broadcast',
              event: 'member-updated',
              payload: { usernames: usernames.map((u) => u.toLowerCase()), at: Date.now() },
            })
            .finally(() => {
              clearTimeout(timer);
              setTimeout(() => void sb.removeChannel(channel), 250);
              resolve();
            });
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          clearTimeout(timer);
          void sb.removeChannel(channel);
          resolve();
        }
      });
    });
  } catch {
    // best effort realtime ping; 10s poll + focus refresh still catch updates
  }
}

/** Subscribes to non-PII member update pings so open phones refresh instantly after an Admin edit. */
export function subscribeMemberUpdatesRemote(onUpdate: (usernames: string[]) => void): () => void {
  const sb = getSupabaseClient();
  if (!sb) return () => undefined;
  try {
    const channel = sb
      .channel(ROSTER_REALTIME_CHANNEL)
      .on('broadcast', { event: 'member-updated' }, (msg) => {
        const list = (msg?.payload as { usernames?: unknown } | undefined)?.usernames;
        if (Array.isArray(list)) {
          onUpdate(list.map((v) => String(v).toLowerCase()));
        } else {
          onUpdate(['*']);
        }
      })
      .subscribe();
    return () => {
      void sb.removeChannel(channel);
    };
  } catch {
    return () => undefined;
  }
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
