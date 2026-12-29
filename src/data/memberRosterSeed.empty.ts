import type { ActivityCategory, MemberProfile } from '@/data/memberPortal';

export interface SheetEventColumn {
  id: string;
  label: string;
  date: string;
  category: ActivityCategory;
  source: string;
}

/**
 * Empty stub bundled when VITE_DISABLE_LOCAL_SEED=true so zero client-side
 * member hashes or roster rows are shipped in production builds.
 */
export const SHEET_EVENT_COLUMNS: SheetEventColumn[] = [];
export const SEED_MEMBER_ROSTER: MemberProfile[] = [];
