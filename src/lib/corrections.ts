import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase';
import { safeGetStorage, safeSetStorage } from '@/lib/utils';

export type CorrectionStatus = 'pending' | 'resolved' | 'declined';

export interface CorrectionRequest {
  id: string;
  username: string;
  memberName: string;
  rollNo: string;
  classDiv: string;
  eventTitle: string;
  requestedHours: number | null;
  message: string;
  status: CorrectionStatus;
  adminNote?: string;
  createdAt: string;
  resolvedAt?: string;
}

export const CORRECTIONS_STORAGE_KEY = 'ewt_correction_requests_v1';
export const CORRECTIONS_UPDATED_EVENT = 'ewt-corrections-updated';
const CORRECTIONS_REALTIME_CHANNEL = 'ewt-corrections-live';

function emit() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(CORRECTIONS_UPDATED_EVENT));
  }
}

async function notifyCorrectionsRemote(): Promise<void> {
  const sb = getSupabaseClient();
  if (!sb) return;
  try {
    const ch = sb.channel(CORRECTIONS_REALTIME_CHANNEL);
    await new Promise<void>((resolve) => {
      const t = setTimeout(() => {
        void sb.removeChannel(ch);
        resolve();
      }, 1500);
      ch.subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          void ch
            .send({ type: 'broadcast', event: 'corrections-updated', payload: { at: Date.now() } })
            .finally(() => {
              clearTimeout(t);
              setTimeout(() => void sb.removeChannel(ch), 200);
              resolve();
            });
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          clearTimeout(t);
          void sb.removeChannel(ch);
          resolve();
        }
      });
    });
  } catch {
    // best effort ping
  }
}

export function subscribeCorrectionsRemote(onUpdate: () => void): () => void {
  const sb = getSupabaseClient();
  if (!sb) return () => undefined;
  try {
    const ch = sb
      .channel(CORRECTIONS_REALTIME_CHANNEL)
      .on('broadcast', { event: 'corrections-updated' }, () => onUpdate())
      .subscribe();
    return () => {
      void sb.removeChannel(ch);
    };
  } catch {
    return () => undefined;
  }
}

export async function fetchCorrectionsFromSupabase(): Promise<CorrectionRequest[] | null> {
  const sb = getSupabaseClient();
  if (!sb) return null;
  try {
    const { data, error } = await sb
      .from('ewt_correction_requests')
      .select('*')
      .order('created_at', { ascending: false });
    if (error || !Array.isArray(data)) return null;
    const mapped: CorrectionRequest[] = data.map((r: Record<string, unknown>) => ({
      id: String(r.id ?? ''),
      username: String(r.username ?? ''),
      memberName: String(r.member_name ?? ''),
      rollNo: String(r.roll_no ?? ''),
      classDiv: String(r.class_div ?? ''),
      eventTitle: String(r.event_title ?? 'General hour record'),
      requestedHours: r.requested_hours === null || r.requested_hours === undefined ? null : Number(r.requested_hours),
      message: String(r.message ?? ''),
      status: (r.status as CorrectionStatus) ?? 'pending',
      adminNote: typeof r.admin_note === 'string' ? r.admin_note : undefined,
      createdAt: String(r.created_at ?? new Date().toISOString()),
      resolvedAt: typeof r.resolved_at === 'string' ? r.resolved_at : undefined,
    }));
    saveCorrectionRequests(mapped);
    return mapped;
  } catch {
    return null;
  }
}

export function loadCorrectionRequests(): CorrectionRequest[] {
  if (typeof window === 'undefined') return [];
  const raw = safeGetStorage(CORRECTIONS_STORAGE_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CorrectionRequest[]) : [];
  } catch {
    return [];
  }
}

export function saveCorrectionRequests(requests: CorrectionRequest[]): void {
  safeSetStorage(CORRECTIONS_STORAGE_KEY, JSON.stringify(requests));
  emit();
}

export function getPendingCorrectionCount(requests?: CorrectionRequest[]): number {
  const list = requests ?? loadCorrectionRequests();
  return list.filter((r) => r.status === 'pending').length;
}

export async function submitCorrectionRequest(input: {
  username: string;
  memberName: string;
  rollNo: string;
  classDiv: string;
  eventTitle: string;
  requestedHours: number | null;
  message: string;
}): Promise<CorrectionRequest> {
  const request: CorrectionRequest = {
    id: `corr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    username: input.username,
    memberName: input.memberName,
    rollNo: input.rollNo,
    classDiv: input.classDiv,
    eventTitle: input.eventTitle.trim() || 'General hour record',
    requestedHours:
      input.requestedHours !== null && Number.isFinite(input.requestedHours)
        ? Number(input.requestedHours)
        : null,
    message: input.message.trim(),
    status: 'pending',
    createdAt: new Date().toISOString(),
  };

  const current = loadCorrectionRequests();
  saveCorrectionRequests([request, ...current]);

  if (isSupabaseConfigured) {
    const sb = getSupabaseClient();
    if (sb) {
      try {
        await sb.from('ewt_correction_requests').insert({
          id: request.id,
          username: request.username,
          member_name: request.memberName,
          roll_no: request.rollNo,
          class_div: request.classDiv,
          event_title: request.eventTitle,
          requested_hours: request.requestedHours,
          message: request.message,
          status: request.status,
          created_at: request.createdAt,
        });
        void notifyCorrectionsRemote();
      } catch {
        // local request is still saved so member receives confirmation
      }
    }
  }

  return request;
}

export async function updateCorrectionRequestStatus(
  id: string,
  status: CorrectionStatus,
  adminNote: string,
): Promise<CorrectionRequest[]> {
  const now = new Date().toISOString();
  const next = loadCorrectionRequests().map((req) =>
    req.id === id
      ? {
          ...req,
          status,
          adminNote: adminNote.trim() || undefined,
          resolvedAt: status === 'pending' ? undefined : now,
        }
      : req,
  );
  saveCorrectionRequests(next);

  if (isSupabaseConfigured) {
    const sb = getSupabaseClient();
    if (sb) {
      try {
        await sb
          .from('ewt_correction_requests')
          .update({
            status,
            admin_note: adminNote.trim() || null,
            resolved_at: status === 'pending' ? null : now,
          })
          .eq('id', id);
        void notifyCorrectionsRemote();
      } catch {
        // local update already persisted
      }
    }
  }

  return next;
}

export function deleteCorrectionRequest(id: string): CorrectionRequest[] {
  const next = loadCorrectionRequests().filter((req) => req.id !== id);
  saveCorrectionRequests(next);
  if (isSupabaseConfigured) {
    const sb = getSupabaseClient();
    if (sb) {
      void sb
        .from('ewt_correction_requests')
        .delete()
        .eq('id', id)
        .then(() => {
          void notifyCorrectionsRemote();
        });
    }
  }
  return next;
}
