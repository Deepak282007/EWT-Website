import { SnapshotSchema, type SnapshotData } from '@/types/snapshot';
import { FALLBACK_SNAPSHOT } from '@/data/snapshot';
import { notifyCmsUpdatedRemote, subscribeCmsUpdatesRemote } from '@/lib/cms-store';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase';
import { safeGetStorage, safeSetStorage } from '@/lib/utils';

const DRAFT_KEY = 'ewt_admin_snapshot_v1';
export const SNAPSHOT_REMOTE_KEY = 'snapshot';
const listeners = new Set<() => void>();

let cachedSnapshot: SnapshotData | null = null;
let inflight: Promise<SnapshotData> | null = null;
let snapAutoTimer: ReturnType<typeof setTimeout> | null = null;
let snapPending: SnapshotData | null = null;
let snapRealtimeWired = false;

function ensureSnapshotRealtime() {
  if (snapRealtimeWired || typeof window === 'undefined' || !isSupabaseConfigured) return;
  snapRealtimeWired = true;
  subscribeCmsUpdatesRemote('snapshot-updated', () => {
    cachedSnapshot = null;
    inflight = null;
    void loadSnapshot(true);
  });
}

function scheduleSnapshotAutoSync(cleaned: SnapshotData) {
  if (!isSupabaseConfigured || typeof window === 'undefined') return;
  snapPending = cleaned;
  if (snapAutoTimer !== null) globalThis.clearTimeout(snapAutoTimer);
  snapAutoTimer = globalThis.setTimeout(async () => {
    const payload = snapPending;
    snapPending = null;
    snapAutoTimer = null;
    if (!payload) return;
    const sb = getSupabaseClient();
    if (!sb) return;
    try {
      const { data: sessionData } = await sb.auth.getSession();
      if (!sessionData.session?.user) return;
      const { error } = await sb
        .from('site_state')
        .upsert({ key: SNAPSHOT_REMOTE_KEY, data: payload, updated_at: new Date().toISOString() });
      if (!error) {
        safeSetStorage(DRAFT_KEY, '');
        cachedSnapshot = payload;
        listeners.forEach((fn) => fn());
        void notifyCmsUpdatedRemote('snapshot-updated');
      }
    } catch {
      // keep local draft safely if offline
    }
  }, 700);
}

export function loadDraft(): SnapshotData | null {
  const raw = safeGetStorage(DRAFT_KEY);
  if (!raw) return null;
  try {
    const parsed = SnapshotSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function applySnapshot(data: unknown): { ok: true } | { ok: false; error: string } {
  const parsed = SnapshotSchema.safeParse(data);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid snapshot data' };
  }
  const cleaned = sanitizeSnapshot(parsed.data);
  cachedSnapshot = cleaned;
  safeSetStorage(DRAFT_KEY, JSON.stringify(parsed.data));
  listeners.forEach((fn) => fn());
  scheduleSnapshotAutoSync(cleaned);
  return { ok: true };
}

export function getCachedSnapshot(): SnapshotData | null {
  return cachedSnapshot;
}

export async function resetSnapshot(): Promise<SnapshotData> {
  safeSetStorage(DRAFT_KEY, '');
  cachedSnapshot = null;
  inflight = null;
  listeners.forEach((fn) => fn());
  return loadSnapshot();
}

/** Publishes the current snapshot (magazine links, covers, shelf) to Supabase site_state so it goes live without a rebuild. */
export async function publishSnapshotToRemote(
  data?: SnapshotData,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const candidate = data ?? loadDraft() ?? cachedSnapshot ?? FALLBACK_SNAPSHOT;
  const parsed = SnapshotSchema.safeParse(candidate);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid snapshot data' };
  }
  const cleaned = sanitizeSnapshot(parsed.data);
  if (isSupabaseConfigured) {
    const sb = getSupabaseClient();
    if (sb) {
      const { error } = await sb
        .from('site_state')
        .upsert({ key: SNAPSHOT_REMOTE_KEY, data: cleaned, updated_at: new Date().toISOString() });
      if (error) return { ok: false, error: error.message };
      safeSetStorage(DRAFT_KEY, '');
      cachedSnapshot = cleaned;
      listeners.forEach((fn) => fn());
      void notifyCmsUpdatedRemote('snapshot-updated');
    }
  }
  return { ok: true };
}

/** Removes the remote snapshot override so visitors fall back to the deployed public/data/snapshot.json. */
export async function clearRemoteSnapshot(): Promise<void> {
  if (!isSupabaseConfigured) return;
  const sb = getSupabaseClient();
  if (!sb) return;
  try {
    await sb.from('site_state').delete().eq('key', SNAPSHOT_REMOTE_KEY);
  } catch {
    // local reset still succeeds
  }
}

export function subscribeSnapshot(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

const AWARENESS_PROGRAMME = {
  id: 'awareness-cultural-outreach',
  slug: 'awareness-outreach',
  title: 'Awareness and cultural outreach',
  schedule: 'Aug to Oct 2026 (campus-wide and university events)',
  purpose:
    'Public awareness role play under TSDW Anti-Ragging Week, participation in the Tiranga Rally, and Mumbai University Bhajan Sandhya at Gateway of India.',
  partners: 'TSDW (campus-wide), Mumbai University, Seva Vivek',
  source: 'Epiphany 8.1 p.37, p.40-41',
  image: '/images/p40_x2892.webp',
  consentVerified: true,
} as const;

function sanitizeSnapshot(data: SnapshotData): SnapshotData {
  const programmes = data.programmes.map((prog) =>
    /donation/i.test(prog.slug) || /donation/i.test(prog.title)
      ? { ...AWARENESS_PROGRAMME }
      : prog,
  );

  const calendarTentative = data.calendarTentative.filter(
    (row) => !/donation/i.test(row.title),
  );

  const core = data.people.core.filter((person) => person.status === 'confirmed');

  return {
    ...data,
    people: {
      ...data.people,
      core,
    },
    programmes,
    calendarTentative,
  };
}

export async function loadSnapshot(forceRemote = false): Promise<SnapshotData> {
  ensureSnapshotRealtime();
  if (!forceRemote && cachedSnapshot) return cachedSnapshot;
  if (!forceRemote && inflight) return inflight;
  const draft = forceRemote ? null : loadDraft();
  if (draft) {
    cachedSnapshot = sanitizeSnapshot(draft);
    return cachedSnapshot;
  }

  inflight = (async () => {
    if (isSupabaseConfigured) {
      const sb = getSupabaseClient();
      if (sb) {
        try {
          const { data, error } = await sb
            .from('site_state')
            .select('data')
            .eq('key', SNAPSHOT_REMOTE_KEY)
            .maybeSingle();
          if (!error && data?.data) {
            const parsed = SnapshotSchema.safeParse(data.data);
            if (parsed.success) {
              const cleaned = sanitizeSnapshot(parsed.data);
              cachedSnapshot = cleaned;
              listeners.forEach((fn) => fn());
              return cleaned;
            }
          }
        } catch {
          // fall through to static snapshot.json
        }
      }
    }
    try {
      const res = await fetch('/data/snapshot.json', { cache: 'no-cache' });
      if (!res.ok) return FALLBACK_SNAPSHOT;
      const raw: unknown = await res.json();
      const parsed = SnapshotSchema.safeParse(raw);
      if (!parsed.success) return FALLBACK_SNAPSHOT;
      const cleaned = sanitizeSnapshot(parsed.data);
      cachedSnapshot = cleaned;
      listeners.forEach((fn) => fn());
      return cleaned;
    } catch {
      return FALLBACK_SNAPSHOT;
    }
  })().finally(() => {
    inflight = null;
  });

  return inflight;
}
