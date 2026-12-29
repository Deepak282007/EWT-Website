import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_SITE_CONTENT, type SiteContent } from '@/data/cmsDefaults';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase';
import { safeGetStorage, safeSetStorage } from '@/lib/utils';

// Legacy key migrated cleanly into draft/published on first read
export const CMS_LEGACY_KEY = 'ewt_site_content_v1';
export const CMS_STORAGE_KEY = 'ewt_site_content_published_v1';
export const CMS_DRAFT_KEY = 'ewt_site_content_draft_v1';
export const CMS_REVISIONS_KEY = 'ewt_site_content_revisions_v1';
export const CMS_UPDATED_EVENT = 'ewt-site-content-updated';
export const CMS_REALTIME_CHANNEL = 'ewt-cms-sync-live';

const CMS_TABLE_KEY = 'main';
const CMS_REVISIONS_TABLE_KEY = 'revisions';
const MAX_REVISIONS = 10;

export type CmsSyncState = 'idle' | 'syncing' | 'synced' | 'error';

/** Broadcasts a lightweight non-PII ping so open phones immediately pull live CMS or snapshot edits. */
export async function notifyCmsUpdatedRemote(event: 'content-updated' | 'snapshot-updated'): Promise<void> {
  const sb = getSupabaseClient();
  if (!sb) return;
  try {
    const channel = sb.channel(CMS_REALTIME_CHANNEL);
    await new Promise<void>((resolve) => {
      const timer = setTimeout(() => {
        void sb.removeChannel(channel);
        resolve();
      }, 2000);
      channel.subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          void channel
            .send({ type: 'broadcast', event, payload: { at: Date.now() } })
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
    // best effort ping; mount/focus refresh still catches updates
  }
}

/** Subscribes to live CMS/snapshot update pings across all devices. */
export function subscribeCmsUpdatesRemote(
  event: 'content-updated' | 'snapshot-updated',
  onUpdate: () => void,
): () => void {
  const sb = getSupabaseClient();
  if (!sb) return () => undefined;
  try {
    const channel = sb
      .channel(CMS_REALTIME_CHANNEL)
      .on('broadcast', { event }, () => {
        onUpdate();
      })
      .subscribe();
    return () => {
      void sb.removeChannel(channel);
    };
  } catch {
    return () => undefined;
  }
}

export interface CmsRevision {
  id: string;
  publishedAt: string;
  note: string;
  version: string;
  content: SiteContent;
}

const listeners = new Set<() => void>();
const syncListeners = new Set<() => void>();
let cachedPublished: SiteContent | null = null;
let cachedDraft: SiteContent | null = null;
let remoteFetchPromise: Promise<SiteContent | null> | null = null;
let autoSyncTimer: ReturnType<typeof setTimeout> | null = null;
let pendingAutoSyncContent: SiteContent | null = null;
let currentSyncState: CmsSyncState = 'idle';
let currentSyncError: string | null = null;

function setCmsSyncStatus(state: CmsSyncState, error: string | null = null) {
  currentSyncState = state;
  currentSyncError = error;
  syncListeners.forEach((fn) => fn());
}

async function hasActiveSupabaseAdminSession(): Promise<boolean> {
  const sb = getSupabaseClient();
  if (!sb) return false;
  try {
    const { data } = await sb.auth.getSession();
    return Boolean(data.session?.user);
  } catch {
    return false;
  }
}

function scheduleCmsAutoSync(next: SiteContent) {
  if (!isSupabaseConfigured || typeof window === 'undefined') return;
  pendingAutoSyncContent = next;
  if (autoSyncTimer !== null) globalThis.clearTimeout(autoSyncTimer);
  autoSyncTimer = globalThis.setTimeout(async () => {
    const payload = pendingAutoSyncContent;
    pendingAutoSyncContent = null;
    autoSyncTimer = null;
    if (!payload) return;
    const hasSession = await hasActiveSupabaseAdminSession();
    if (!hasSession) return;
    const sb = getSupabaseClient();
    if (!sb) return;
    setCmsSyncStatus('syncing', null);
    try {
      const { error } = await sb.from('site_state').upsert({
        key: CMS_TABLE_KEY,
        data: payload,
        updated_at: new Date().toISOString(),
      });
      if (error) {
        setCmsSyncStatus('error', error.message);
        return;
      }
      // Keep local published cache aligned once live sync succeeds
      cachedPublished = payload;
      cachedDraft = null;
      safeSetStorage(CMS_STORAGE_KEY, JSON.stringify(payload));
      safeSetStorage(CMS_DRAFT_KEY, '');
      setCmsSyncStatus('synced', null);
      notify();
      void notifyCmsUpdatedRemote('content-updated');
    } catch (err) {
      setCmsSyncStatus('error', err instanceof Error ? err.message : 'Auto-sync failed');
    }
  }, 700);
}

function mergeWithDefaults(partial: Partial<SiteContent> | null | undefined): SiteContent {
  if (!partial || typeof partial !== 'object') return DEFAULT_SITE_CONTENT;
  return {
    ...DEFAULT_SITE_CONTENT,
    ...partial,
    upcomingEvents:
      Array.isArray(partial.upcomingEvents) && partial.upcomingEvents.length > 0
        ? partial.upcomingEvents
        : DEFAULT_SITE_CONTENT.upcomingEvents,
    journeyChapters:
      Array.isArray(partial.journeyChapters) && partial.journeyChapters.length > 0
        ? partial.journeyChapters
        : DEFAULT_SITE_CONTENT.journeyChapters,
    storyChapters:
      Array.isArray(partial.storyChapters) && partial.storyChapters.length > 0
        ? partial.storyChapters
        : DEFAULT_SITE_CONTENT.storyChapters,
    team: {
      ...DEFAULT_SITE_CONTENT.team,
      ...(partial.team ?? {}),
      managers:
        Array.isArray(partial.team?.managers) && partial.team.managers.length > 0
          ? partial.team.managers
          : DEFAULT_SITE_CONTENT.team.managers,
      members:
        Array.isArray(partial.team?.members) && partial.team.members.length > 0
          ? partial.team.members
          : DEFAULT_SITE_CONTENT.team.members,
      domains:
        Array.isArray(partial.team?.domains) && partial.team.domains.length > 0
          ? partial.team.domains
          : DEFAULT_SITE_CONTENT.team.domains,
      faculty:
        Array.isArray(partial.team?.faculty) && partial.team.faculty.length > 0
          ? partial.team.faculty
          : DEFAULT_SITE_CONTENT.team.faculty,
      editors: Array.isArray(partial.team?.editors)
        ? partial.team.editors
        : DEFAULT_SITE_CONTENT.team.editors,
      tracks: Array.isArray(partial.team?.tracks)
        ? partial.team.tracks
        : DEFAULT_SITE_CONTENT.team.tracks,
      contributors: Array.isArray(partial.team?.contributors)
        ? partial.team.contributors
        : DEFAULT_SITE_CONTENT.team.contributors,
      promises: Array.isArray(partial.team?.promises)
        ? partial.team.promises
        : DEFAULT_SITE_CONTENT.team.promises,
      faqs: Array.isArray(partial.team?.faqs)
        ? partial.team.faqs
        : DEFAULT_SITE_CONTENT.team.faqs,
    },
    pageImages: {
      ...DEFAULT_SITE_CONTENT.pageImages,
      ...(partial.pageImages ?? {}),
      teamGallery:
        Array.isArray(partial.pageImages?.teamGallery) && partial.pageImages.teamGallery.length > 0
          ? partial.pageImages.teamGallery
          : DEFAULT_SITE_CONTENT.pageImages.teamGallery,
      programmeCards: {
        ...DEFAULT_SITE_CONTENT.pageImages.programmeCards,
        ...(partial.pageImages?.programmeCards ?? {}),
      },
    },
    pages: {
      home: { ...DEFAULT_SITE_CONTENT.pages.home, ...(partial.pages?.home ?? {}) },
      workHub: {
        ...DEFAULT_SITE_CONTENT.pages.workHub,
        ...(partial.pages?.workHub ?? {}),
        ribbonTop: Array.isArray(partial.pages?.workHub?.ribbonTop)
          ? partial.pages.workHub.ribbonTop
          : DEFAULT_SITE_CONTENT.pages.workHub.ribbonTop,
        ribbonBottom: Array.isArray(partial.pages?.workHub?.ribbonBottom)
          ? partial.pages.workHub.ribbonBottom
          : DEFAULT_SITE_CONTENT.pages.workHub.ribbonBottom,
        achievements: Array.isArray(partial.pages?.workHub?.achievements)
          ? partial.pages.workHub.achievements
          : DEFAULT_SITE_CONTENT.pages.workHub.achievements,
      },
      about: { ...DEFAULT_SITE_CONTENT.pages.about, ...(partial.pages?.about ?? {}) },
      contact: { ...DEFAULT_SITE_CONTENT.pages.contact, ...(partial.pages?.contact ?? {}) },
      join: {
        ...DEFAULT_SITE_CONTENT.pages.join,
        ...(partial.pages?.join ?? {}),
        checklist: Array.isArray(partial.pages?.join?.checklist)
          ? partial.pages.join.checklist
          : DEFAULT_SITE_CONTENT.pages.join.checklist,
      },
    },
    mediaVideos: Array.isArray(partial.mediaVideos)
      ? partial.mediaVideos
      : DEFAULT_SITE_CONTENT.mediaVideos,
    extraImages: Array.isArray(partial.extraImages) ? partial.extraImages : [],
  };
}

function notify() {
  listeners.forEach((fn) => fn());
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(CMS_UPDATED_EVENT));
  }
}

function parseJsonSafe<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function loadPublishedSiteContent(): SiteContent {
  if (typeof window === 'undefined') return DEFAULT_SITE_CONTENT;
  const raw = safeGetStorage(CMS_STORAGE_KEY);
  const parsed = parseJsonSafe<Partial<SiteContent>>(raw);
  if (parsed) return mergeWithDefaults(parsed);

  // Migrate legacy single-key edits cleanly as published baseline so nothing vanishes
  const legacyRaw = safeGetStorage(CMS_LEGACY_KEY);
  const legacyParsed = parseJsonSafe<Partial<SiteContent>>(legacyRaw);
  if (legacyParsed) return mergeWithDefaults(legacyParsed);

  return DEFAULT_SITE_CONTENT;
}

export function loadDraftSiteContent(): SiteContent | null {
  if (typeof window === 'undefined') return null;
  const raw = safeGetStorage(CMS_DRAFT_KEY);
  const parsed = parseJsonSafe<Partial<SiteContent>>(raw);
  return parsed ? mergeWithDefaults(parsed) : null;
}

/** Public-facing content (always returns PUBLISHED state). */
export function getSiteContent(): SiteContent {
  if (cachedPublished) return cachedPublished;
  cachedPublished = loadPublishedSiteContent();
  return cachedPublished;
}

/** Admin editor content (returns DRAFT if present, otherwise PUBLISHED). */
export function getDraftSiteContent(): SiteContent {
  if (cachedDraft) return cachedDraft;
  const loaded = loadDraftSiteContent();
  if (loaded) {
    cachedDraft = loaded;
    return loaded;
  }
  return getSiteContent();
}

export function hasLocalCmsDraft(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(safeGetStorage(CMS_DRAFT_KEY));
}

export function getCmsRevisions(): CmsRevision[] {
  if (typeof window === 'undefined') return [];
  const raw = safeGetStorage(CMS_REVISIONS_KEY);
  const parsed = parseJsonSafe<CmsRevision[]>(raw);
  if (!Array.isArray(parsed)) return [];
  return parsed.slice(0, MAX_REVISIONS).map((r) => ({
    ...r,
    content: mergeWithDefaults(r.content),
  }));
}

function saveRevisionsLocal(revisions: CmsRevision[]) {
  safeSetStorage(CMS_REVISIONS_KEY, JSON.stringify(revisions.slice(0, MAX_REVISIONS)));
}

function makeRevision(content: SiteContent, note: string): CmsRevision {
  return {
    id: `rev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    publishedAt: new Date().toISOString(),
    note: note.trim() || 'Published update',
    version: content.version,
    content,
  };
}

/** Saves edits into the ADMIN DRAFT and auto-syncs live to Supabase when signed in as Admin. */
export function saveDraftSiteContent(next: SiteContent): SiteContent {
  const stamped: SiteContent = {
    ...next,
    updatedAt: new Date().toISOString().slice(0, 10),
  };
  cachedDraft = stamped;
  safeSetStorage(CMS_DRAFT_KEY, JSON.stringify(stamped));
  notify();
  scheduleCmsAutoSync(stamped);
  return stamped;
}

/** Backward-compatible alias: routes admin edits through the Draft stage. */
export function saveSiteContent(next: SiteContent): SiteContent {
  return saveDraftSiteContent(next);
}

/** Discards the current admin draft so the editor matches what is live. */
export function discardCmsDraft(): SiteContent {
  cachedDraft = null;
  safeSetStorage(CMS_DRAFT_KEY, '');
  const published = getSiteContent();
  notify();
  return published;
}

/** Promotes the current draft (or supplied content) to PUBLISHED, archiving the previous live snapshot for rollback. */
export async function publishDraftSiteContent(
  note?: string,
  explicitContent?: SiteContent,
): Promise<{ ok: true; published: SiteContent; remoteSynced: boolean; remoteError?: string }> {
  const prevPublished = getSiteContent();
  const nextRaw = explicitContent ?? getDraftSiteContent();
  const published: SiteContent = {
    ...nextRaw,
    updatedAt: new Date().toISOString().slice(0, 10),
  };

  // Archive previous live snapshot for 1-click rollback
  const existingRevs = getCmsRevisions();
  const nextRevs = [makeRevision(prevPublished, note || 'Before publish'), ...existingRevs].slice(
    0,
    MAX_REVISIONS,
  );
  saveRevisionsLocal(nextRevs);

  cachedPublished = published;
  cachedDraft = null;
  safeSetStorage(CMS_STORAGE_KEY, JSON.stringify(published));
  safeSetStorage(CMS_DRAFT_KEY, '');
  safeSetStorage(CMS_LEGACY_KEY, '');
  notify();

  // If Supabase is configured, persist both live content and revision history remotely
  if (isSupabaseConfigured) {
    const sb = getSupabaseClient();
    if (sb) {
      try {
        const { error: mainErr } = await sb.from('site_state').upsert({
          key: CMS_TABLE_KEY,
          data: published,
          updated_at: new Date().toISOString(),
        });
        if (mainErr) {
          return { ok: true, published, remoteSynced: false, remoteError: mainErr.message };
        }
        await sb.from('site_state').upsert({
          key: CMS_REVISIONS_TABLE_KEY,
          data: { revisions: nextRevs },
          updated_at: new Date().toISOString(),
        });
        setCmsSyncStatus('synced', null);
        void notifyCmsUpdatedRemote('content-updated');
        return { ok: true, published, remoteSynced: true };
      } catch (err) {
        return {
          ok: true,
          published,
          remoteSynced: false,
          remoteError: err instanceof Error ? err.message : 'Supabase sync failed',
        };
      }
    }
  }

  return { ok: true, published, remoteSynced: false };
}

/** Rolls the live site back to a saved revision (and preserves the replaced live snapshot so rollback is reversible). */
export async function rollbackToRevision(
  revisionId: string,
): Promise<{ ok: true; published: SiteContent; remoteSynced: boolean } | { ok: false; error: string }> {
  const revisions = getCmsRevisions();
  const target = revisions.find((r) => r.id === revisionId);
  if (!target) {
    return { ok: false, error: 'Selected revision was not found.' };
  }
  const prevPublished = getSiteContent();
  const restored: SiteContent = {
    ...mergeWithDefaults(target.content),
    updatedAt: new Date().toISOString().slice(0, 10),
  };

  const nextRevs = [
    makeRevision(prevPublished, `Before rollback to ${new Date(target.publishedAt).toLocaleString()}`),
    ...revisions,
  ].slice(0, MAX_REVISIONS);
  saveRevisionsLocal(nextRevs);

  cachedPublished = restored;
  cachedDraft = null;
  safeSetStorage(CMS_STORAGE_KEY, JSON.stringify(restored));
  safeSetStorage(CMS_DRAFT_KEY, '');
  notify();

  if (isSupabaseConfigured) {
    const sb = getSupabaseClient();
    if (sb) {
      try {
        const { error } = await sb.from('site_state').upsert({
          key: CMS_TABLE_KEY,
          data: restored,
          updated_at: new Date().toISOString(),
        });
        if (!error) {
          await sb.from('site_state').upsert({
            key: CMS_REVISIONS_TABLE_KEY,
            data: { revisions: nextRevs },
            updated_at: new Date().toISOString(),
          });
          setCmsSyncStatus('synced', null);
          void notifyCmsUpdatedRemote('content-updated');
          return { ok: true, published: restored, remoteSynced: true };
        }
      } catch {
        // local rollback already succeeded
      }
    }
  }
  return { ok: true, published: restored, remoteSynced: false };
}

export function resetSiteContent(): SiteContent {
  safeSetStorage(CMS_STORAGE_KEY, '');
  safeSetStorage(CMS_DRAFT_KEY, '');
  safeSetStorage(CMS_LEGACY_KEY, '');
  cachedPublished = DEFAULT_SITE_CONTENT;
  cachedDraft = null;
  notify();
  return DEFAULT_SITE_CONTENT;
}

export async function fetchSiteContentFromRemote(): Promise<SiteContent | null> {
  if (remoteFetchPromise) return remoteFetchPromise;
  remoteFetchPromise = (async () => {
    // 1. Try live Supabase site_state table first if configured
    if (isSupabaseConfigured) {
      const sb = getSupabaseClient();
      if (sb) {
        try {
          const { data, error } = await sb
            .from('site_state')
            .select('key, data')
            .in('key', [CMS_TABLE_KEY, CMS_REVISIONS_TABLE_KEY]);
          if (!error && Array.isArray(data)) {
            const mainRow = data.find((r) => r.key === CMS_TABLE_KEY);
            const revRow = data.find((r) => r.key === CMS_REVISIONS_TABLE_KEY);
            if (revRow?.data && Array.isArray((revRow.data as { revisions?: CmsRevision[] }).revisions)) {
              saveRevisionsLocal((revRow.data as { revisions: CmsRevision[] }).revisions);
            }
            if (mainRow?.data) {
              const merged = mergeWithDefaults(mainRow.data as Partial<SiteContent>);
              cachedPublished = merged;
              safeSetStorage(CMS_STORAGE_KEY, JSON.stringify(merged));
              notify();
              return merged;
            }
          }
        } catch {
          // fall through to static JSON
        }
      }
    }

    // 2. Fall back to deployed public/data/site-content.json if present (and no local published override)
    if (typeof window !== 'undefined' && !safeGetStorage(CMS_STORAGE_KEY) && !safeGetStorage(CMS_LEGACY_KEY)) {
      try {
        const res = await fetch('/data/site-content.json', { cache: 'no-cache' });
        if (res.ok && res.headers.get('content-type')?.includes('json')) {
          const json = (await res.json()) as Partial<SiteContent>;
          const merged = mergeWithDefaults(json);
          cachedPublished = merged;
          notify();
          return merged;
        }
      } catch {
        // ignore missing optional static file
      }
    }
    return null;
  })().finally(() => {
    remoteFetchPromise = null;
  });
  return remoteFetchPromise;
}

export async function publishSiteContentToSupabase(
  content: SiteContent,
  note?: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const sb = getSupabaseClient();
  if (!sb) {
    return {
      ok: false,
      error: 'Supabase is not configured yet. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY or download site-content.json.',
    };
  }
  const res = await publishDraftSiteContent(note, content);
  if (!res.remoteSynced && res.remoteError) {
    return { ok: false, error: res.remoteError };
  }
  return { ok: true };
}

export function subscribeSiteContent(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Public-facing hook: returns live PUBLISHED content across all pages and updates in real time. */
export function useSiteContent(): SiteContent {
  const [content, setContent] = useState<SiteContent>(() => getSiteContent());

  useEffect(() => {
    let active = true;
    const sync = () => {
      if (active) setContent(getSiteContent());
    };
    const unsubscribe = subscribeSiteContent(sync);
    const onStorage = (e: StorageEvent) => {
      if (e.key === CMS_STORAGE_KEY || e.key === CMS_LEGACY_KEY) {
        cachedPublished = loadPublishedSiteContent();
        sync();
      }
    };
    const pullRemote = () => {
      void fetchSiteContentFromRemote().then(() => {
        if (active) sync();
      });
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener('focus', pullRemote);
    window.addEventListener('online', pullRemote);
    const unsubRealtime = subscribeCmsUpdatesRemote('content-updated', pullRemote);

    // Always pull live Supabase site_state on mount so cached localStorage never goes stale
    if (isSupabaseConfigured || (!safeGetStorage(CMS_STORAGE_KEY) && !safeGetStorage(CMS_LEGACY_KEY))) {
      pullRemote();
    }
    return () => {
      active = false;
      unsubscribe();
      unsubRealtime();
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('focus', pullRemote);
      window.removeEventListener('online', pullRemote);
    };
  }, []);

  return content;
}

/** Admin hook: manages Draft vs Published state, live Supabase auto-sync, and Rollback history. */
export function useAdminCmsDraft() {
  const [draft, setDraftState] = useState<SiteContent>(() => getDraftSiteContent());
  const [published, setPublishedState] = useState<SiteContent>(() => getSiteContent());
  const [hasDraft, setHasDraft] = useState<boolean>(() => hasLocalCmsDraft());
  const [revisions, setRevisions] = useState<CmsRevision[]>(() => getCmsRevisions());
  const [syncState, setSyncState] = useState<CmsSyncState>(() => currentSyncState);
  const [syncError, setSyncError] = useState<string | null>(() => currentSyncError);

  const refresh = useCallback(() => {
    setPublishedState(getSiteContent());
    setDraftState(getDraftSiteContent());
    setHasDraft(hasLocalCmsDraft());
    setRevisions(getCmsRevisions());
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeSiteContent(refresh);
    const syncListener = () => {
      setSyncState(currentSyncState);
      setSyncError(currentSyncError);
    };
    syncListeners.add(syncListener);
    const onStorage = (e: StorageEvent) => {
      if (e.key === CMS_STORAGE_KEY || e.key === CMS_DRAFT_KEY || e.key === CMS_REVISIONS_KEY) {
        cachedPublished = loadPublishedSiteContent();
        cachedDraft = loadDraftSiteContent();
        refresh();
      }
    };
    window.addEventListener('storage', onStorage);

    // Hydrate Admin editor from live Supabase site_state so a second laptop never clobbers live images/copy
    if (isSupabaseConfigured) {
      void fetchSiteContentFromRemote().then((remote) => {
        if (remote) {
          setSyncState((prev) => (prev === 'idle' ? 'synced' : prev));
          if (!hasLocalCmsDraft()) {
            refresh();
          }
        }
      });
    }

    return () => {
      unsubscribe();
      syncListeners.delete(syncListener);
      window.removeEventListener('storage', onStorage);
    };
  }, [refresh]);

  const setDraft = useCallback((next: SiteContent) => {
    saveDraftSiteContent(next);
  }, []);

  const publish = useCallback(async (note?: string) => {
    return publishDraftSiteContent(note);
  }, []);

  const discard = useCallback(() => {
    discardCmsDraft();
  }, []);

  const rollback = useCallback(async (revisionId: string) => {
    return rollbackToRevision(revisionId);
  }, []);

  return { draft, published, hasDraft, revisions, syncState, syncError, setDraft, publish, discard, rollback };
}

export function mergeSiteContentFromJson(rawJson: string): { ok: true; content: SiteContent } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(rawJson) as Partial<SiteContent>;
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'JSON must be an object.' };
    }
    const merged = saveDraftSiteContent(mergeWithDefaults(parsed));
    return { ok: true, content: merged };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Invalid JSON' };
  }
}
