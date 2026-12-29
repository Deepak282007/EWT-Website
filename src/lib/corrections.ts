import { broadcastLocalUpdate } from '@/lib/local-sync';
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

function emit() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(CORRECTIONS_UPDATED_EVENT));
  }
  broadcastLocalUpdate('corrections-updated');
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
  return next;
}

export function deleteCorrectionRequest(id: string): CorrectionRequest[] {
  const next = loadCorrectionRequests().filter((req) => req.id !== id);
  saveCorrectionRequests(next);
  return next;
}
