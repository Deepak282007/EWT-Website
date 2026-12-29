import { SnapshotSchema, type SnapshotData } from '@/types/snapshot';
import { FALLBACK_SNAPSHOT } from '@/data/snapshot';
import { notifyCmsUpdated, subscribeCmsUpdates } from '@/lib/cms-store';
import { broadcastLocalUpdate, subscribeLocalUpdate } from '@/lib/local-sync';
import { safeGetStorage, safeSetStorage } from '@/lib/utils';

const DRAFT_KEY = 'ewt_admin_snapshot_v1';
export const SNAPSHOT_REMOTE_KEY = 'snapshot';
const listeners = new Set<() => void>();

let cachedSnapshot: SnapshotData | null = null;
let inflight: Promise<SnapshotData> | null = null;
let snapshotRealtimeWired = false;

function ensureSnapshotSync() {
  if (snapshotRealtimeWired || typeof window === 'undefined') return;
  snapshotRealtimeWired = true;
  subscribeCmsUpdates('snapshot-updated', () => {
    cachedSnapshot = null;
    inflight = null;
    broadcastLocalUpdate('snapshot-changed');
    listeners.forEach((fn) => fn());
  });
}

function emitSnapshotChange() {
  listeners.forEach((fn) => fn());
  broadcastLocalUpdate('snapshot-changed');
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
  emitSnapshotChange();
  notifyCmsUpdated('snapshot-updated');
  return { ok: true };
}

export function getCachedSnapshot(): SnapshotData | null {
  return cachedSnapshot;
}

export async function resetSnapshot(): Promise<SnapshotData> {
  safeSetStorage(DRAFT_KEY, '');
  cachedSnapshot = null;
  inflight = null;
  emitSnapshotChange();
  notifyCmsUpdated('snapshot-updated');
  return loadSnapshot();
}

/** Publishes the current snapshot (magazine links, covers, shelf) to browser storage so edits go live without a rebuild. */
export async function publishSnapshotToRemote(
  data?: SnapshotData,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const candidate = data ?? loadDraft() ?? cachedSnapshot ?? FALLBACK_SNAPSHOT;
  return applySnapshot(candidate);
}

export async function clearRemoteSnapshot(): Promise<void> {
  // Local snapshot edits are cleared by resetSnapshot()
}

export function subscribeSnapshot(fn: () => void): () => void {
  listeners.add(fn);
  const unsubscribe = subscribeLocalUpdate('snapshot-changed', () => fn());
  return () => {
    listeners.delete(fn);
    unsubscribe();
  };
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
  ensureSnapshotSync();
  if (!forceRemote && cachedSnapshot) return cachedSnapshot;
  if (!forceRemote && inflight) return inflight;
  const draft = forceRemote ? null : loadDraft();
  if (draft) {
    cachedSnapshot = sanitizeSnapshot(draft);
    return cachedSnapshot;
  }

  inflight = (async () => {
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
