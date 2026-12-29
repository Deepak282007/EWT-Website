import { describe, expect, it, vi } from 'vitest';
import {
  getMemberTotalHours,
  hoursToAictePoints,
  isSameMemberSnapshot,
  mergeRosterByTimestamp,
  resolveActiveMember,
  saveMemberRoster,
  setMemberEventHours,
  type MemberProfile,
  type SheetEventColumn,
} from '../src/data/memberPortal';

const sampleCol: SheetEventColumn = {
  id: 'ev-karnival',
  label: 'Karnival',
  date: '2026-07-03',
  category: 'Campus Drives',
  source: 'Epiphany 8.1 p.31',
};

function makeMember(overrides: Partial<MemberProfile> = {}): MemberProfile {
  return {
    username: 'test.member',
    name: 'Test Member',
    email: 'test.member@ewt.tcetmumbai.in',
    rollNo: 'SE-COMP-001',
    branchYear: 'SE COMP A',
    dlleProject: 'Education for All',
    previousAictePts: 2,
    activities: [],
    ...overrides,
  };
}

describe('resolveActiveMember', () => {
  it('never lets stale static seed overwrite a live Supabase login record', () => {
    const staleSeed = makeMember({ activities: [] });
    const liveLogin = makeMember({
      source: 'supabase',
      updatedAt: '2026-12-29T06:00:00.000Z',
      activities: [
        {
          id: 'a1',
          title: 'Karnival',
          category: 'Campus Drives',
          date: '2026-07-03',
          hours: 12,
          verified: true,
          source: 'Admin entry',
          eventColId: 'ev-karnival',
        },
      ],
    });
    const resolved = resolveActiveMember(liveLogin, [staleSeed]);
    expect(resolved?.activities).toHaveLength(1);
    expect(getMemberTotalHours(resolved!)).toBe(12);
    expect(hoursToAictePoints(12)).toBe(3);
  });

  it('prefers live Supabase login even when updatedAt is omitted on older SQL RPCs', () => {
    const staleSeed = makeMember({ activities: [] });
    const liveLogin = makeMember({
      source: 'supabase',
      sessionToken: 'opaque-token-123456',
      activities: [
        {
          id: 'a1',
          title: 'Karnival',
          category: 'Campus Drives',
          date: '2026-07-03',
          hours: 8,
          verified: true,
          source: 'Admin entry',
          eventColId: 'ev-karnival',
        },
      ],
    });
    const resolved = resolveActiveMember(liveLogin, [staleSeed]);
    expect(getMemberTotalHours(resolved!)).toBe(8);
  });

  it('picks a newer local admin edit instantly and preserves sessionToken', () => {
    const sessionMember = makeMember({
      source: 'supabase',
      sessionToken: 'opaque-token-123456',
      updatedAt: '2026-12-29T05:00:00.000Z',
      activities: [],
    });
    const editedRoster = setMemberEventHours(
      makeMember({ updatedAt: '2026-12-29T05:00:00.000Z' }),
      sampleCol,
      10,
    );
    // Ensure roster timestamp is strictly newer
    editedRoster.updatedAt = '2026-12-29T06:30:00.000Z';

    const resolved = resolveActiveMember(sessionMember, [editedRoster]);
    expect(getMemberTotalHours(resolved!)).toBe(10);
    expect(resolved?.sessionToken).toBe('opaque-token-123456');
  });
});

describe('setMemberEventHours', () => {
  it('updates hours, stamps updatedAt, and removes entry when cleared to 0', () => {
    const initial = makeMember();
    const added = setMemberEventHours(initial, sampleCol, 6);
    expect(getMemberTotalHours(added)).toBe(6);
    expect(added.updatedAt).toBeTruthy();

    const updated = setMemberEventHours(added, sampleCol, 14);
    expect(updated.activities).toHaveLength(1);
    expect(getMemberTotalHours(updated)).toBe(14);

    const cleared = setMemberEventHours(updated, sampleCol, 0);
    expect(cleared.activities).toHaveLength(0);
    expect(getMemberTotalHours(cleared)).toBe(0);
  });
});

describe('saveMemberRoster', () => {
  it('reports QuotaExceededError instead of silently dropping updates', () => {
    const quotaErr = new Error('Quota exceeded');
    quotaErr.name = 'QuotaExceededError';
    vi.stubGlobal('window', {
      localStorage: {
        setItem: () => {
          throw quotaErr;
        },
      },
      dispatchEvent: () => true,
    });
    try {
      const res = saveMemberRoster([makeMember()]);
      expect(res.ok).toBe(false);
      if (!res.ok) {
        expect(res.error).toMatch(/storage is full/i);
      }
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe('mergeRosterByTimestamp', () => {
  it('keeps newer remote Supabase edits instead of overwriting with stale local seed', () => {
    const staleLocal = makeMember({ updatedAt: '2026-01-01T00:00:00.000Z', activities: [] });
    const newerRemote = setMemberEventHours(
      makeMember({ source: 'supabase' }),
      sampleCol,
      12,
    );
    newerRemote.updatedAt = '2026-12-29T07:45:24.350Z';

    const { merged, toPush } = mergeRosterByTimestamp([newerRemote], [staleLocal]);
    expect(getMemberTotalHours(merged[0])).toBe(12);
    expect(toPush).toHaveLength(0);
  });

  it('pushes genuinely newer local edits up to Supabase', () => {
    const olderRemote = makeMember({ source: 'supabase', updatedAt: '2026-12-29T05:00:00.000Z', activities: [] });
    const newerLocal = setMemberEventHours(makeMember(), sampleCol, 16);
    newerLocal.updatedAt = '2026-12-29T08:00:00.000Z';

    const { merged, toPush } = mergeRosterByTimestamp([olderRemote], [newerLocal]);
    expect(getMemberTotalHours(merged[0])).toBe(16);
    expect(toPush).toHaveLength(1);
    expect(toPush[0].username).toBe('test.member');
  });
});

describe('isSameMemberSnapshot', () => {
  it('detects unchanged vs changed activity hours', () => {
    const base = setMemberEventHours(makeMember({ updatedAt: '2026-12-29T07:45:24.350Z' }), sampleCol, 8);
    expect(isSameMemberSnapshot(base, { ...base, activities: [...base.activities] })).toBe(true);

    const changed = setMemberEventHours(base, sampleCol, 12);
    expect(isSameMemberSnapshot(base, changed)).toBe(false);
  });
});
