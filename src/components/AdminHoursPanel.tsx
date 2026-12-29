import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Check,
  CloudUpload,
  Copy,
  Download,
  FileSpreadsheet,
  Inbox,
  KeyRound,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  CORRECTIONS_UPDATED_EVENT,
  deleteCorrectionRequest,
  fetchCorrectionsFromSupabase,
  loadCorrectionRequests,
  subscribeCorrectionsRemote,
  updateCorrectionRequestStatus,
  type CorrectionRequest,
  type CorrectionStatus,
} from '@/lib/corrections';
import {
  AICTE_TARGET_POINTS,
  DEFAULT_EVENT_COLUMNS,
  DEFAULT_MEMBER_ROSTER,
  DLLE_GRACE_MARKS,
  DLLE_TARGET_HOURS,
  MEMBER_SESSION_KEY,
  ROSTER_BROADCAST_CHANNEL,
  deleteMemberFromSupabase,
  fetchRosterFromSupabase,
  formatPts,
  getMemberAictePts,
  getMemberEventHours,
  getMemberTotalHours,
  getSupabaseAdminSession,
  hoursToAictePoints,
  loadEventColumns,
  loadMemberRoster,
  mergeRosterByTimestamp,
  notifyMembersUpdatedRemote,
  saveEventColumns,
  saveMemberRoster,
  setMemberEventHours,
  syncRosterToSupabase,
  upsertEventColumnsToSupabase,
  upsertMembersToSupabase,
  type ActivityCategory,
  type MemberActivity,
  type MemberProfile,
  type MemberRoleType,
  type SheetEventColumn,
} from '@/data/memberPortal';
import { useSiteContent } from '@/lib/cms-store';
import { generateReadablePassword, generateSalt, hashMemberPassword } from '@/lib/auth-hash';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase';
import { cn } from '@/lib/utils';

const ACTIVITY_CATEGORIES: ActivityCategory[] = [
  'School Visits',
  'Campus Drives',
  'Awareness & City',
  'Editorial & Print',
  'Orientation & Core',
];

const ROLE_FILTERS = ['All roles', 'Core', 'Working Committee', 'Member'] as const;
type RoleFilter = (typeof ROLE_FILTERS)[number];

const HOUR_FILTERS = ['All hours', '120+ hrs ready', 'Under 120 hrs', 'Zero hrs'] as const;
type HourFilter = (typeof HOUR_FILTERS)[number];

type PanelMode = 'matrix' | 'individual' | 'import' | 'inbox';

interface IssuedCredentialBanner {
  name: string;
  username: string;
  password: string;
  context: string;
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function slugifyId(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
}

function makeUsername(name: string, classDiv: string, existing: Set<string>): string {
  const tokens = name.toLowerCase().match(/[a-z0-9]+/g) ?? ['member'];
  const base = tokens.length === 1 ? tokens[0] : `${tokens[0]}.${tokens[tokens.length - 1]}`;
  if (!existing.has(base)) return base;
  const cls = classDiv.toLowerCase().replace(/[^a-z0-9]+/g, '');
  const withCls = cls ? `${base}.${cls}` : `${base}.2`;
  if (!existing.has(withCls)) return withCls;
  let n = 2;
  while (existing.has(`${base}.${n}`)) n += 1;
  return `${base}.${n}`;
}

export function AdminHoursPanel() {
  const cms = useSiteContent();
  const [roster, setRoster] = useState<MemberProfile[]>(() => loadMemberRoster());
  const [columns, setColumns] = useState<SheetEventColumn[]>(() => loadEventColumns());
  const [mode, setMode] = useState<PanelMode>('matrix');
  const [activeColId, setActiveColId] = useState<string>(() => loadEventColumns()[0]?.id ?? 'ev-karnival');

  const [selectedUsername, setSelectedUsername] = useState<string>(
    () => loadMemberRoster()[0]?.username ?? loadMemberRoster()[0]?.email ?? '',
  );
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('All roles');
  const [hourFilter, setHourFilter] = useState<HourFilter>('All hours');
  const [classFilter, setClassFilter] = useState<string>('All classes');
  const [checkedKeys, setCheckedKeys] = useState<string[]>([]);
  const [bulkValue, setBulkValue] = useState('4');

  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [issuedCred, setIssuedCred] = useState<IssuedCredentialBanner | null>(null);
  const [syncBusy, setSyncBusy] = useState(false);
  const [sbAdminActive, setSbAdminActive] = useState(false);
  const [sbAdminEmail, setSbAdminEmail] = useState<string | null>(null);
  const [showSbConnect, setShowSbConnect] = useState(false);
  const [sbEmailInput, setSbEmailInput] = useState('');
  const [sbPassInput, setSbPassInput] = useState('');
  const [sbConnectBusy, setSbConnectBusy] = useState(false);
  const [sbConnectError, setSbConnectError] = useState<string | null>(null);
  const [autoSyncState, setAutoSyncState] = useState<'idle' | 'syncing' | 'synced' | 'error'>('idle');
  const [autoSyncError, setAutoSyncError] = useState<string | null>(null);
  const rosterRef = useRef<MemberProfile[]>(roster);
  const columnsRef = useRef<SheetEventColumn[]>(columns);
  const pendingUpsertsRef = useRef<Map<string, MemberProfile>>(new Map());
  const flushTimerRef = useRef<number | null>(null);

  useEffect(() => {
    rosterRef.current = roster;
  }, [roster]);

  useEffect(() => {
    columnsRef.current = columns;
  }, [columns]);

  // Keep Admin panel synced if another tab updates the roster (BroadcastChannel never fires in sender tab)
  useEffect(() => {
    const syncCrossTab = () => {
      const freshRoster = loadMemberRoster();
      const freshCols = loadEventColumns();
      rosterRef.current = freshRoster;
      columnsRef.current = freshCols;
      setRoster(freshRoster);
      setColumns(freshCols);
    };
    window.addEventListener('storage', syncCrossTab);
    let ch: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        ch = new BroadcastChannel(ROSTER_BROADCAST_CHANNEL);
        ch.onmessage = syncCrossTab;
      }
    } catch {
      ch = null;
    }
    return () => {
      window.removeEventListener('storage', syncCrossTab);
      ch?.close();
    };
  }, []);

  // On mount & whenever Supabase auth state changes: keep Admin panel live-synced automatically
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    const client = getSupabaseClient();
    if (!client) return;
    let active = true;

    const hydrateRemote = async () => {
      const session = await getSupabaseAdminSession();
      if (!active) return;
      setSbAdminActive(session.hasSession);
      setSbAdminEmail(session.email);
      if (!session.hasSession) return;

      const [remote] = await Promise.all([
        fetchRosterFromSupabase(),
        fetchCorrectionsFromSupabase(),
      ]);
      if (!active) return;
      if (!remote.ok) {
        setAutoSyncState('error');
        setAutoSyncError(remote.error);
        return;
      }
      if (remote.columns.length > 0) {
        columnsRef.current = remote.columns;
        setColumns(remote.columns);
        saveEventColumns(remote.columns);
        setActiveColId((cur) => (remote.columns.some((c) => c.id === cur) ? cur : remote.columns[0].id));
      }
      if (remote.members.length > 0) {
        rosterRef.current = remote.members;
        setRoster(remote.members);
        saveMemberRoster(remote.members);
        setAutoSyncState('synced');
        setStatusNote(`Loaded ${remote.members.length} live member records from Supabase.`);
      } else {
        setStatusNote(
          'Supabase ewt_members is currently empty. Click "Sync all to Supabase" once to push your 153-member roster live.',
        );
      }
    };

    void hydrateRemote();
    const { data: authSub } = client.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      setSbAdminActive(Boolean(session?.user));
      setSbAdminEmail(session?.user?.email ?? null);
      if (event === 'SIGNED_IN') {
        void hydrateRemote();
      }
    });

    return () => {
      active = false;
      authSub.subscription.unsubscribe();
      if (flushTimerRef.current !== null) window.clearTimeout(flushTimerRef.current);
    };
  }, []);

  function queueSupabaseMemberUpsert(membersToSync: MemberProfile[]) {
    if (!sbAdminActive || membersToSync.length === 0) return;
    for (const m of membersToSync) {
      pendingUpsertsRef.current.set(memberKey(m), m);
    }
    setAutoSyncState('syncing');
    setAutoSyncError(null);
    if (flushTimerRef.current !== null) window.clearTimeout(flushTimerRef.current);
    flushTimerRef.current = window.setTimeout(async () => {
      const batch = Array.from(pendingUpsertsRef.current.values());
      pendingUpsertsRef.current.clear();
      flushTimerRef.current = null;
      if (batch.length === 0) return;
      const res = await upsertMembersToSupabase(batch);
      if (res.ok) {
        setAutoSyncState('synced');
        setAutoSyncError(null);
        void notifyMembersUpdatedRemote(batch.map((m) => memberKey(m)));
      } else {
        setAutoSyncState('error');
        setAutoSyncError(res.error);
        setStatusNote(`Supabase auto-sync failed: ${res.error}`);
      }
    }, 350);
  }

  // Add member modal/drawer
  const [showAddMember, setShowAddMember] = useState(false);
  const [newName, setNewName] = useState('');
  const [newClass, setNewClass] = useState('SE COMP A');
  const [newRole, setNewRole] = useState<MemberRoleType>('Member');
  const [newPosition, setNewPosition] = useState('EWT Volunteer');
  const [newPriorPts, setNewPriorPts] = useState('0');

  // Add event column form
  const [showAddCol, setShowAddCol] = useState(false);
  const [colLabel, setColLabel] = useState('');
  const [colDate, setColDate] = useState(todayIso());
  const [colCategory, setColCategory] = useState<ActivityCategory>('Campus Drives');

  // Single-member allot form
  const [actTitle, setActTitle] = useState('');
  const [actCat, setActCat] = useState<ActivityCategory>('School Visits');
  const [actDate, setActDate] = useState(todayIso());
  const [actHours, setActHours] = useState('4');
  const [actSource, setActSource] = useState('Admin allotment');
  const [actVerified, setActVerified] = useState(true);

  // Paste/CSV import state
  const [importColId, setImportColId] = useState<string>(() => loadEventColumns()[0]?.id ?? 'ev-karnival');
  const [importText, setImportText] = useState('');

  // Member correction inbox state
  const [corrections, setCorrections] = useState<CorrectionRequest[]>(() => loadCorrectionRequests());
  const [inboxFilter, setInboxFilter] = useState<'pending' | 'all' | 'resolved' | 'declined'>('pending');
  const [adminNotes, setAdminNotes] = useState<Record<string, string>>({});

  useEffect(() => {
    const sync = () => setCorrections(loadCorrectionRequests());
    window.addEventListener(CORRECTIONS_UPDATED_EVENT, sync);
    window.addEventListener('storage', sync);
    const unsubCorr = subscribeCorrectionsRemote(() => {
      void fetchCorrectionsFromSupabase();
    });
    return () => {
      window.removeEventListener(CORRECTIONS_UPDATED_EVENT, sync);
      window.removeEventListener('storage', sync);
      unsubCorr();
    };
  }, []);

  const pendingInboxCount = useMemo(
    () => corrections.filter((c) => c.status === 'pending').length,
    [corrections],
  );

  const visibleCorrections = useMemo(() => {
    if (inboxFilter === 'all') return corrections;
    return corrections.filter((c) => c.status === inboxFilter);
  }, [corrections, inboxFilter]);

  async function handleResolveCorrection(req: CorrectionRequest, status: CorrectionStatus) {
    const note = adminNotes[req.id] ?? req.adminNote ?? '';
    const next = await updateCorrectionRequestStatus(req.id, status, note);
    setCorrections(next);
    setStatusNote(`Marked correction request from ${req.memberName} as ${status}.`);
  }

  const memberKey = (m: MemberProfile) => m.username ?? m.email;

  const activeCol = useMemo(
    () => columns.find((c) => c.id === activeColId) ?? columns[0],
    [columns, activeColId],
  );

  function commitRoster(next: MemberProfile[], note?: string, changedMembers?: MemberProfile[]) {
    rosterRef.current = next;
    setRoster(next);
    const saved = saveMemberRoster(next);
    if (!saved.ok) {
      setStatusNote(saved.error);
    } else if (note) {
      setStatusNote(note);
    }
    if (changedMembers && changedMembers.length > 0) {
      queueSupabaseMemberUpsert(changedMembers);
    }
  }

  function commitColumns(next: SheetEventColumn[], note?: string, syncRemote = true) {
    columnsRef.current = next;
    setColumns(next);
    const saved = saveEventColumns(next);
    if (!saved.ok) {
      setStatusNote(saved.error);
    } else if (note) {
      setStatusNote(note);
    }
    if (syncRemote && sbAdminActive) {
      setAutoSyncState('syncing');
      upsertEventColumnsToSupabase(next).then((res) => {
        if (res.ok) {
          setAutoSyncState('synced');
          setAutoSyncError(null);
        } else {
          setAutoSyncState('error');
          setAutoSyncError(res.error);
          setStatusNote(`Supabase column sync failed: ${res.error}`);
        }
      });
    }
  }

  function updateMember(key: string, updater: (m: MemberProfile) => MemberProfile, note?: string) {
    let updatedItem: MemberProfile | null = null;
    const now = new Date().toISOString();
    const next = rosterRef.current.map((m) => {
      if (memberKey(m) !== key) return m;
      const candidate = updater(m);
      updatedItem = { ...candidate, updatedAt: now };
      return updatedItem;
    });
    commitRoster(next, note, updatedItem ? [updatedItem] : undefined);
  }

  const classOptions = useMemo(() => {
    const set = new Set<string>();
    for (const m of roster) {
      if (m.classDiv && m.classDiv !== 'TBA') set.add(m.classDiv);
    }
    return ['All classes', ...Array.from(set).sort()];
  }, [roster]);

  const kpis = useMemo(() => {
    const totalMembers = roster.length;
    const core = roster.filter((m) => m.roleType === 'Core').length;
    const wc = roster.filter((m) => m.roleType === 'Working Committee').length;
    const eligible = roster.filter((m) => getMemberTotalHours(m) >= DLLE_TARGET_HOURS).length;
    const totalHoursAllotted = Math.round(roster.reduce((sum, m) => sum + getMemberTotalHours(m), 0) * 100) / 100;
    const totalPts = Math.round(hoursToAictePoints(totalHoursAllotted) * 100) / 100;
    return { totalMembers, core, wc, eligible, totalHoursAllotted, totalPts };
  }, [roster]);

  const filteredRoster = useMemo(() => {
    const q = query.trim().toLowerCase();
    return roster.filter((m) => {
      const hrs = getMemberTotalHours(m);
      if (roleFilter !== 'All roles' && (m.roleType ?? 'Member') !== roleFilter) return false;
      if (classFilter !== 'All classes' && m.classDiv !== classFilter) return false;
      if (hourFilter === '120+ hrs ready' && hrs < DLLE_TARGET_HOURS) return false;
      if (hourFilter === 'Under 120 hrs' && hrs >= DLLE_TARGET_HOURS) return false;
      if (hourFilter === 'Zero hrs' && hrs > 0) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        (m.username ?? '').toLowerCase().includes(q) ||
        m.rollNo.toLowerCase().includes(q) ||
        (m.classDiv ?? '').toLowerCase().includes(q) ||
        (m.position ?? '').toLowerCase().includes(q)
      );
    });
  }, [roster, query, roleFilter, hourFilter, classFilter]);

  const selected = useMemo(
    () => roster.find((m) => memberKey(m) === selectedUsername) ?? filteredRoster[0] ?? roster[0] ?? null,
    [roster, selectedUsername, filteredRoster],
  );

  const eventPresets = useMemo(
    () => [
      ...cms.upcomingEvents.map((e) => ({
        id: e.id,
        title: e.title,
        hours: e.hours,
        category: (e.category === 'School visits'
          ? 'School Visits'
          : e.category === 'Campus'
            ? 'Campus Drives'
            : 'Awareness & City') as ActivityCategory,
      })),
      ...columns.map((c) => ({
        id: c.id,
        title: c.label,
        hours: 4,
        category: c.category,
      })),
    ],
    [cms.upcomingEvents, columns],
  );

  function toggleChecked(key: string) {
    setCheckedKeys((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  }

  function toggleAllFiltered() {
    const filteredKeys = filteredRoster.map(memberKey);
    const allSelected = filteredKeys.length > 0 && filteredKeys.every((k) => checkedKeys.includes(k));
    if (allSelected) {
      setCheckedKeys((prev) => prev.filter((k) => !filteredKeys.includes(k)));
    } else {
      setCheckedKeys(Array.from(new Set([...checkedKeys, ...filteredKeys])));
    }
  }

  function handleSetCellHours(m: MemberProfile, val: number) {
    if (!activeCol) return;
    const clean = Math.max(0, Math.min(200, val));
    updateMember(memberKey(m), (prev) => setMemberEventHours(prev, activeCol, clean));
  }

  function handleBulkApply(modeOp: 'set' | 'add' | 'clear') {
    if (!activeCol) return;
    const targets = new Set(checkedKeys);
    if (targets.size === 0) {
      setStatusNote('Check at least one member row first.');
      return;
    }
    const delta = Math.max(0, Math.min(100, Number(bulkValue) || 0));
    const changed: MemberProfile[] = [];
    const now = new Date().toISOString();
    const next = rosterRef.current.map((m) => {
      if (!targets.has(memberKey(m))) return m;
      const cur = getMemberEventHours(m, activeCol.id);
      const targetHrs = modeOp === 'clear' ? 0 : modeOp === 'set' ? delta : cur + delta;
      const updated = { ...setMemberEventHours(m, activeCol, targetHrs), updatedAt: now };
      changed.push(updated);
      return updated;
    });
    const label =
      modeOp === 'clear'
        ? `Cleared ${activeCol.label} hours for ${targets.size} member(s).`
        : modeOp === 'set'
          ? `Set ${activeCol.label} = ${delta} hrs (${formatPts(hoursToAictePoints(delta))} pts) for ${targets.size} member(s).`
          : `Added +${delta} hrs (+${formatPts(hoursToAictePoints(delta))} pts) to ${activeCol.label} for ${targets.size} member(s).`;
    commitRoster(next, label, changed);
  }

  async function handleAddMember(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const cleanName = newName.trim();
    if (!cleanName) return;
    const existing = new Set(roster.map((m) => (m.username ?? '').toLowerCase()));
    const uname = makeUsername(cleanName, newClass, existing);
    const password = generateReadablePassword();
    const salt = generateSalt();
    const hash = await hashMemberPassword(password, salt);
    const srNo = roster.reduce((max, m) => Math.max(max, m.srNo ?? 0), 0) + 1;
    const created: MemberProfile = {
      srNo,
      username: uname,
      passwordSalt: salt,
      passwordHash: hash,
      name: cleanName,
      email: `${uname}@ewt.tcetmumbai.in`,
      rollNo: `${newClass.trim().replace(/\s+/g, '-') || 'EWT'}-${String(srNo).padStart(3, '0')}`,
      classDiv: newClass.trim() || 'TBA',
      branchYear: newClass.trim() || 'TCET Engineering',
      roleType: newRole,
      position: newPosition.trim() || 'EWT Volunteer',
      dlleProject: 'Education for All (EFA) · TCET-EWT',
      previousAictePts: Math.max(0, Math.min(100, Number(newPriorPts) || 0)),
      facultySignedOff: false,
      reportSubmitted: false,
      activities: [],
      updatedAt: new Date().toISOString(),
    };
    commitRoster(
      [created, ...rosterRef.current],
      `Added ${created.name} (@${uname}). Copy their generated password below.`,
      [created],
    );
    setIssuedCred({
      name: created.name,
      username: uname,
      password,
      context: 'New member credentials',
    });
    setSelectedUsername(uname);
    setNewName('');
    setNewPriorPts('0');
    setShowAddMember(false);
  }

  async function handleResetPassword(m: MemberProfile) {
    const uname = m.username ?? m.email.split('@')[0];
    const password = generateReadablePassword();
    const salt = generateSalt();
    const hash = await hashMemberPassword(password, salt);
    updateMember(
      memberKey(m),
      (prev) => ({ ...prev, username: uname, passwordSalt: salt, passwordHash: hash }),
      `Password reset for ${m.name}. Copy the new password below to share with them.`,
    );
    setIssuedCred({ name: m.name, username: uname, password, context: 'Reset password' });
  }

  function handleAddColumn(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const label = colLabel.trim();
    if (!label) return;
    const id = `ev-${slugifyId(label)}-${Date.now().toString().slice(-3)}`;
    const nextCol: SheetEventColumn = {
      id,
      label,
      date: colDate || todayIso(),
      category: colCategory,
      source: 'Admin sheet',
    };
    commitColumns([...columns, nextCol], `Added new event column "${label}". You can now enter hours for all ${roster.length} members.`);
    setActiveColId(id);
    setImportColId(id);
    setColLabel('');
    setShowAddCol(false);
  }

  function handleDeleteMember(m: MemberProfile) {
    const key = memberKey(m);
    const next = rosterRef.current.filter((x) => memberKey(x) !== key);
    commitRoster(next, `Removed ${m.name} from roster.`);
    if (sbAdminActive && m.username) {
      deleteMemberFromSupabase(m.username).then((res) => {
        if (!res.ok) setStatusNote(`Removed locally, but Supabase delete failed: ${res.error}`);
      });
    }
    setCheckedKeys((prev) => prev.filter((k) => k !== key));
    if (selectedUsername === key) {
      setSelectedUsername(next[0] ? memberKey(next[0]) : '');
    }
  }

  function handleAllotSingle(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selected || !actTitle.trim()) return;
    const hrs = Math.max(0.5, Math.min(80, Number(actHours) || 0));
    if (!hrs) return;
    const matchedCol = columns.find((c) => c.label.toLowerCase() === actTitle.trim().toLowerCase());
    const entry: MemberActivity = {
      id: `adm-${Date.now()}`,
      title: actTitle.trim(),
      category: actCat,
      date: actDate,
      hours: hrs,
      verified: actVerified,
      source: actSource.trim() || 'Admin allotment',
      eventColId: matchedCol?.id,
    };
    updateMember(
      memberKey(selected),
      (m) => ({ ...m, activities: [entry, ...m.activities] }),
      `Allotted +${hrs} hrs (+${formatPts(hoursToAictePoints(hrs))} AICTE pts) to ${selected.name}.`,
    );
    setActTitle('');
  }

  // Parse pasted TSV/CSV lines for quick Google Sheets / Excel updates
  const importPreview = useMemo(() => {
    const lines = importText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return { matched: [] as Array<{ member: MemberProfile; hours: number }>, unmatched: [] as string[] };
    const matched: Array<{ member: MemberProfile; hours: number }> = [];
    const unmatched: string[] = [];
    for (const line of lines) {
      const parts = line.includes('\t') ? line.split('\t') : line.split(',');
      if (parts.length < 2) continue;
      const ident = parts[0].trim().toLowerCase();
      // Skip header line
      if (ident === 'name' || ident === 'username' || ident === 'sr' || ident === 'sr. no.') continue;
      const rawHrs = parts[parts.length - 1].trim();
      const hrs = Number(rawHrs);
      if (Number.isNaN(hrs) || hrs < 0) continue;
      const found = roster.find(
        (m) =>
          (m.username ?? '').toLowerCase() === ident ||
          m.name.toLowerCase() === ident ||
          m.email.toLowerCase() === ident ||
          m.rollNo.toLowerCase() === ident ||
          (parts.length >= 3 && m.name.toLowerCase() === parts[1].trim().toLowerCase()),
      );
      if (found) {
        matched.push({ member: found, hours: Math.round(hrs * 100) / 100 });
      } else {
        unmatched.push(parts[0].trim());
      }
    }
    return { matched, unmatched };
  }, [importText, roster]);

  function handleApplyImport() {
    const targetCol = columns.find((c) => c.id === importColId);
    if (!targetCol || importPreview.matched.length === 0) return;
    const map = new Map<string, number>();
    for (const row of importPreview.matched) {
      map.set(memberKey(row.member), row.hours);
    }
    const changed: MemberProfile[] = [];
    const now = new Date().toISOString();
    const next = rosterRef.current.map((m) => {
      const hrs = map.get(memberKey(m));
      if (hrs === undefined) return m;
      const updated = { ...setMemberEventHours(m, targetCol, hrs), updatedAt: now };
      changed.push(updated);
      return updated;
    });
    commitRoster(
      next,
      `Updated ${importPreview.matched.length} member(s) in "${targetCol.label}". AICTE points recalculated automatically (4 hrs = 1 pt).`,
      changed,
    );
    setImportText('');
    setActiveColId(targetCol.id);
    setMode('matrix');
  }

  function handleExportMatrixCsv() {
    const header = [
      'Sr. No.',
      'Username',
      'Name',
      'Class & Division',
      'Role',
      'Position',
      ...columns.map((c) => `${c.label} (Hrs)`),
      'Prior AICTE Pts',
      'Total Hours',
      'EWT AICTE Pts (hrs/4)',
      'Total AICTE Pts',
      '120+ Marks Ready',
    ];
    const csvCell = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`;
    const rows = roster.map((m, idx) => {
      const totHrs = getMemberTotalHours(m);
      const ewtPts = hoursToAictePoints(totHrs);
      const totPts = getMemberAictePts(m);
      return [
        m.srNo ?? idx + 1,
        m.username ?? '',
        m.name,
        m.classDiv ?? m.branchYear,
        m.roleType ?? 'Member',
        m.position ?? '',
        ...columns.map((c) => getMemberEventHours(m, c.id) || ''),
        m.previousAictePts,
        totHrs,
        ewtPts,
        totPts,
        totHrs >= DLLE_TARGET_HOURS ? 'YES' : 'NO',
      ]
        .map(csvCell)
        .join(',');
    });
    const csv = [header.map(csvCell).join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ewt-aicte-matrix-${todayIso()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusNote(`Exported full ${roster.length}-member × ${columns.length}-event matrix CSV.`);
  }

  async function handleConnectSupabase(e: FormEvent) {
    e.preventDefault();
    const client = getSupabaseClient();
    if (!client) {
      setSbConnectError('Supabase is not configured in this build.');
      return;
    }
    setSbConnectBusy(true);
    setSbConnectError(null);
    try {
      const { data, error } = await client.auth.signInWithPassword({
        email: sbEmailInput.trim(),
        password: sbPassInput,
      });
      if (error || !data.user) {
        setSbConnectError(error?.message ?? 'Invalid Supabase email or password.');
        return;
      }
      const { data: profile } = await client
        .from('profiles')
        .select('role')
        .eq('id', data.user.id)
        .single();
      if (!profile || !['admin', 'faculty'].includes(profile.role)) {
        await client.auth.signOut();
        setSbConnectError('This account does not have admin or faculty role in public.profiles.');
        return;
      }
      setSbAdminActive(true);
      setSbAdminEmail(data.user.email ?? sbEmailInput.trim());
      setShowSbConnect(false);
      setSbPassInput('');
      setAutoSyncError(null);
      setAutoSyncState('syncing');
      const remote = await fetchRosterFromSupabase();
      if (remote.ok && remote.members.length > 0) {
        const { merged, toPush } = mergeRosterByTimestamp(remote.members, rosterRef.current);
        rosterRef.current = merged;
        setRoster(merged);
        saveMemberRoster(merged);
        if (remote.columns.length > 0 && columnsRef.current.length === 0) {
          columnsRef.current = remote.columns;
          setColumns(remote.columns);
          saveEventColumns(remote.columns);
        }
        if (toPush.length > 0) {
          const pushRes = await upsertMembersToSupabase(toPush);
          if (!pushRes.ok) {
            setAutoSyncState('error');
            setAutoSyncError(pushRes.error);
            setStatusNote(`Connected, but pushing ${toPush.length} newer edit(s) failed: ${pushRes.error}`);
            return;
          }
          void notifyMembersUpdatedRemote(toPush.map((m) => memberKey(m)));
        }
        const colRes = await upsertEventColumnsToSupabase(columnsRef.current);
        if (!colRes.ok) {
          setAutoSyncState('error');
          setAutoSyncError(colRes.error);
          setStatusNote(`Connected, but column sync failed: ${colRes.error}`);
          return;
        }
        setAutoSyncState('synced');
        setStatusNote(
          toPush.length > 0
            ? `Connected as ${data.user.email}. Merged ${merged.length} live records and pushed ${toPush.length} newer local edit(s) to Supabase.`
            : `Connected as ${data.user.email}. Loaded ${merged.length} latest live records from Supabase.`,
        );
      } else {
        const syncRes = await syncRosterToSupabase(rosterRef.current, columnsRef.current);
        if (syncRes.ok) {
          setAutoSyncState('synced');
          setStatusNote(`Connected as ${data.user.email} and synced ${syncRes.count} members + ${columnsRef.current.length} event columns live to Supabase.`);
          void notifyMembersUpdatedRemote(rosterRef.current.map((m) => memberKey(m)));
        } else {
          setAutoSyncState('error');
          setAutoSyncError(syncRes.error);
          setStatusNote(`Connected, but sync failed: ${syncRes.error}`);
        }
      }
    } finally {
      setSbConnectBusy(false);
    }
  }

  async function handleSyncSupabase() {
    if (!sbAdminActive) {
      setShowSbConnect(true);
      setSbConnectError(null);
      setAutoSyncState('idle');
      setAutoSyncError(null);
      setStatusNote(
        'Enter your Supabase admin email & password above to authorize live writes to ewt_event_columns and ewt_members.',
      );
      return;
    }
    setSyncBusy(true);
    setAutoSyncState('syncing');
    try {
      const res = await syncRosterToSupabase(rosterRef.current, columnsRef.current);
      if (res.ok) {
        setAutoSyncState('synced');
        setAutoSyncError(null);
        setStatusNote(`Synced ${res.count} members and ${columnsRef.current.length} event columns live to Supabase.`);
        void notifyMembersUpdatedRemote(['*']);
      } else {
        setAutoSyncState('error');
        setAutoSyncError(res.error);
        const isRls = /row-level security/i.test(res.error);
        if (isRls) {
          setShowSbConnect(true);
          setStatusNote(
            'RLS blocked write: confirm your Supabase user has role "admin" or "faculty" in public.profiles.',
          );
        } else {
          setStatusNote(`Sync failed: ${res.error}`);
        }
      }
    } finally {
      setSyncBusy(false);
    }
  }

  function handleResetSeed() {
    setCheckedKeys([]);
    commitColumns(DEFAULT_EVENT_COLUMNS, undefined, false);
    commitRoster(
      DEFAULT_MEMBER_ROSTER,
      'Roster reset to the official Google Sheet seed (153 members, 22 events). Click "Sync all to Supabase" to overwrite remote DB.',
    );
    setActiveColId(DEFAULT_EVENT_COLUMNS[0].id);
    setSelectedUsername(DEFAULT_MEMBER_ROSTER[0]?.username ?? '');
  }

  function copyCred(text: string) {
    navigator.clipboard?.writeText(text).catch(() => undefined);
    setStatusNote(`Copied to clipboard: ${text}`);
  }

  const inputCls =
    'min-h-[42px] w-full rounded-[12px] border border-rule bg-cream px-3.5 text-[14px] text-espresso placeholder:text-ink-2/70 focus:border-espresso focus:outline-none';

  return (
    <div className="space-y-6">
      {/* KPI Overview Strip */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-[24px] bg-espresso p-5 text-cream">
          <p className="font-mono-label text-[12px] uppercase text-cream/65">Roster members</p>
          <p className="mt-2 font-poster text-[46px] font-black leading-none">{kpis.totalMembers}</p>
          <p className="mt-1.5 text-[13px] text-cream/70">
            {kpis.core} Core · {kpis.wc} Working Committee
          </p>
        </div>
        <div className="rounded-[24px] bg-sage-chip/25 p-5 text-espresso">
          <p className="font-mono-label text-[12px] uppercase text-ink-2">120+ hrs ready</p>
          <p className="mt-2 font-poster text-[46px] font-black leading-none">{kpis.eligible}</p>
          <p className="mt-1.5 text-[13px] text-ink-2">Eligible for +{DLLE_GRACE_MARKS} grace marks</p>
        </div>
        <div className="rounded-[24px] bg-mustard/35 p-5 text-espresso">
          <p className="font-mono-label text-[12px] uppercase text-ink-2">Total hours logged</p>
          <p className="mt-2 font-poster text-[46px] font-black leading-none">{kpis.totalHoursAllotted}</p>
          <p className="mt-1.5 text-[13px] text-ink-2">Across {columns.length} event columns</p>
        </div>
        <div className="rounded-[24px] bg-coral/25 p-5 text-espresso">
          <p className="font-mono-label text-[12px] uppercase text-ink-2">Auto AICTE pts (hrs ÷ 4)</p>
          <p className="mt-2 font-poster text-[46px] font-black leading-none">{formatPts(kpis.totalPts)}</p>
          <p className="mt-1.5 text-[13px] text-ink-2">Recalculates live on every edit</p>
        </div>
      </div>

      {/* Mode Switcher & Global Actions */}
      <section className="rounded-[28px] bg-cream p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rule pb-4">
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Member manager mode">
            {([
              ['matrix', 'Bulk Matrix (all 153+)'],
              ['individual', 'Individual Record'],
              ['import', 'Paste / CSV Sync'],
              ['inbox', pendingInboxCount > 0 ? `Correction inbox (${pendingInboxCount})` : 'Correction inbox'],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={mode === key}
                onClick={() => setMode(key)}
                className={cn(
                  'inline-flex min-h-[42px] items-center gap-1.5 rounded-full px-4 font-mono-label text-[13px] transition-colors',
                  mode === key
                    ? 'bg-espresso text-cream'
                    : key === 'inbox' && pendingInboxCount > 0
                      ? 'bg-coral/35 text-espresso hover:bg-coral/50'
                      : 'bg-oat text-espresso hover:bg-coral/25',
                )}
              >
                {key === 'inbox' && <Inbox className="h-3.5 w-3.5" aria-hidden="true" />}
                <span>{label}</span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowAddMember((v) => !v)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-espresso px-4 font-mono-label text-[12.5px] text-cream hover:bg-espresso/90"
            >
              <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add member</span>
            </button>
            <button
              type="button"
              onClick={handleExportMatrixCsv}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-oat px-4 font-mono-label text-[12.5px] text-espresso hover:bg-coral/25"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Export matrix CSV</span>
            </button>
            {isSupabaseConfigured && (
              <button
                type="button"
                disabled={syncBusy}
                onClick={handleSyncSupabase}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-coral px-4 font-mono-label text-[12.5px] font-semibold text-espresso hover:bg-coral-hover disabled:opacity-60"
              >
                <CloudUpload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{syncBusy ? 'Syncing…' : 'Sync all to Supabase'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleResetSeed}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-rule px-3.5 font-mono-label text-[12.5px] text-ink-2 hover:bg-oat"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset sheet</span>
            </button>
          </div>
        </div>

        {/* Live Sync Status Strip */}
        <div
          className={cn(
            'mt-3 flex flex-wrap items-center justify-between gap-2 rounded-[14px] px-4 py-2 text-[12.5px]',
            autoSyncState === 'error'
              ? 'bg-coral/25 text-espresso'
              : sbAdminActive
                ? 'bg-sage-chip/20 text-espresso'
                : 'bg-mustard/25 text-espresso',
          )}
        >
          <span className="inline-flex items-center gap-2 font-medium">
            <span
              className={cn(
                'h-2 w-2 rounded-full',
                autoSyncState === 'error'
                  ? 'bg-stamp-ink'
                  : autoSyncState === 'syncing'
                    ? 'bg-mustard'
                    : sbAdminActive
                      ? 'bg-sage-chip'
                      : 'bg-coral',
              )}
              aria-hidden="true"
            />
            {autoSyncState === 'error'
              ? `Auto-sync error: ${autoSyncError ?? 'Could not save to Supabase.'}`
              : autoSyncState === 'syncing'
                ? 'Auto-syncing hours live to Supabase…'
                : sbAdminActive
                  ? `Auto-sync live${sbAdminEmail ? ` (${sbAdminEmail})` : ''}: every hour edit saves instantly to Supabase for all members.`
                  : 'Local browser only: connect your Supabase admin email so hour edits sync live to every member device.'}
          </span>
          {!sbAdminActive && isSupabaseConfigured && (
            <button
              type="button"
              onClick={() => setShowSbConnect((v) => !v)}
              className="inline-flex min-h-[30px] items-center rounded-full bg-espresso px-3 text-[12px] font-semibold text-cream transition-colors hover:bg-coral hover:text-espresso"
            >
              {showSbConnect ? 'Hide login' : 'Connect Supabase'}
            </button>
          )}
        </div>

        {/* Inline Supabase Admin Auth drawer so you can authorize live writes without signing out */}
        {showSbConnect && !sbAdminActive && isSupabaseConfigured && (
          <form
            onSubmit={handleConnectSupabase}
            className="mt-3 flex flex-wrap items-end gap-2.5 rounded-[16px] border border-espresso/15 bg-cream p-4"
          >
            <label className="flex min-w-[200px] flex-1 flex-col gap-1 text-[12px] font-medium text-ink-2">
              Supabase Admin Email
              <input
                type="email"
                required
                value={sbEmailInput}
                onChange={(e) => setSbEmailInput(e.target.value)}
                placeholder="admin@tcet.edu.in"
                className="min-h-[38px] rounded-[10px] border border-espresso/20 bg-white px-3 text-[13.5px] text-espresso"
              />
            </label>
            <label className="flex min-w-[180px] flex-1 flex-col gap-1 text-[12px] font-medium text-ink-2">
              Password
              <input
                type="password"
                required
                value={sbPassInput}
                onChange={(e) => setSbPassInput(e.target.value)}
                placeholder="Supabase password"
                className="min-h-[38px] rounded-[10px] border border-espresso/20 bg-white px-3 text-[13.5px] text-espresso"
              />
            </label>
            <button
              type="submit"
              disabled={sbConnectBusy}
              className="inline-flex min-h-[38px] items-center rounded-full bg-espresso px-4 text-[12.5px] font-semibold text-cream hover:bg-coral hover:text-espresso disabled:opacity-60"
            >
              {sbConnectBusy ? 'Connecting…' : 'Connect & sync all'}
            </button>
            {sbConnectError && (
              <p role="alert" className="w-full text-[12.5px] font-medium text-stamp-ink">
                {sbConnectError}
              </p>
            )}
          </form>
        )}

        {/* Status or Issued Credentials Banner */}
        {issuedCred && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[18px] border border-sage-chip/60 bg-sage-chip/20 px-4 py-3 text-[14px] text-espresso">
            <div className="space-y-0.5">
              <p className="font-mono-label text-[11.5px] uppercase text-ink-2">
                {issuedCred.context} · Copy &amp; share privately
              </p>
              <p className="font-medium">
                <strong>{issuedCred.name}</strong> · Username:{' '}
                <code className="rounded bg-cream px-1.5 py-0.5 font-mono text-[13px]">{issuedCred.username}</code>{' '}
                · Password:{' '}
                <code className="rounded bg-cream px-1.5 py-0.5 font-mono text-[13px] font-bold">{issuedCred.password}</code>
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => copyCred(`Username: ${issuedCred.username} | Password: ${issuedCred.password}`)}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-espresso px-3.5 font-mono-label text-[12px] text-cream"
              >
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copy</span>
              </button>
              <button
                type="button"
                onClick={() => setIssuedCred(null)}
                className="rounded-full bg-cream px-3 py-1 font-mono-label text-[12px]"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {statusNote && (
          <p role="status" className="mt-4 rounded-[14px] bg-mustard/25 px-4 py-2.5 text-[13.5px] font-medium text-espresso">
            {statusNote}
          </p>
        )}

        {/* Add Member Inline Form */}
        {showAddMember && (
          <form onSubmit={handleAddMember} className="mt-4 grid gap-3 rounded-[20px] bg-oat p-4 sm:grid-cols-12">
            <div className="sm:col-span-3">
              <span className="font-mono-label text-[11.5px] text-ink-2">Full name *</span>
              <input required className={cn(inputCls, 'mt-1')} value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="e.g. Rohan Patil" />
            </div>
            <div className="sm:col-span-2">
              <span className="font-mono-label text-[11.5px] text-ink-2">Class &amp; Div</span>
              <input className={cn(inputCls, 'mt-1')} value={newClass} onChange={(e) => setNewClass(e.target.value)} placeholder="SE COMP A" />
            </div>
            <div className="sm:col-span-2">
              <span className="font-mono-label text-[11.5px] text-ink-2">Role</span>
              <select className={cn(inputCls, 'mt-1')} value={newRole} onChange={(e) => setNewRole(e.target.value as MemberRoleType)}>
                <option value="Member">Member</option>
                <option value="Working Committee">Working Committee</option>
                <option value="Core">Core</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <span className="font-mono-label text-[11.5px] text-ink-2">Position</span>
              <input className={cn(inputCls, 'mt-1')} value={newPosition} onChange={(e) => setNewPosition(e.target.value)} />
            </div>
            <div className="sm:col-span-1">
              <span className="font-mono-label text-[11.5px] text-ink-2">Prior pts</span>
              <input type="number" step="0.25" min="0" className={cn(inputCls, 'mt-1')} value={newPriorPts} onChange={(e) => setNewPriorPts(e.target.value)} />
            </div>
            <div className="flex items-end sm:col-span-2">
              <button type="submit" className="min-h-[42px] w-full rounded-full bg-espresso px-4 font-mono-label text-[12.5px] text-cream">
                Create + gen pass
              </button>
            </div>
          </form>
        )}

        {/* MODE 1: BULK MATRIX SPREADSHEET GRID */}
        {mode === 'matrix' && (
          <div className="mt-5 space-y-4">
            {/* Active Event Column Picker + Add Column */}
            <div className="flex flex-wrap items-end justify-between gap-3 rounded-[20px] bg-oat p-4">
              <div className="min-w-[240px] flex-1">
                <span className="font-mono-label text-[11.5px] uppercase text-ink-2">
                  Active event column (edit all members rapidly)
                </span>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <select
                    aria-label="Active event column"
                    value={activeCol?.id ?? ''}
                    onChange={(e) => setActiveColId(e.target.value)}
                    className="min-h-[42px] min-w-[240px] flex-1 rounded-[12px] border border-espresso/20 bg-cream px-3.5 text-[14px] font-semibold text-espresso"
                  >
                    {columns.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label} ({c.date || 'TBA'}) · {c.category}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => setShowAddCol((v) => !v)}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-espresso px-4 font-mono-label text-[12.5px] text-cream"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>New event column</span>
                  </button>
                </div>
              </div>
              <p className="font-mono-label text-[12px] text-ink-2">
                Tip: 4 hrs = 1 AICTE pt (auto-calculated)
              </p>
            </div>

            {showAddCol && (
              <form onSubmit={handleAddColumn} className="grid gap-3 rounded-[20px] border border-rule bg-cream p-4 sm:grid-cols-12">
                <div className="sm:col-span-5">
                  <span className="font-mono-label text-[11.5px] text-ink-2">New event name *</span>
                  <input required className={cn(inputCls, 'mt-1')} value={colLabel} onChange={(e) => setColLabel(e.target.value)} placeholder="e.g. Science Exhibition (23 Jan)" />
                </div>
                <div className="sm:col-span-2">
                  <span className="font-mono-label text-[11.5px] text-ink-2">Date</span>
                  <input type="date" className={cn(inputCls, 'mt-1')} value={colDate} onChange={(e) => setColDate(e.target.value)} />
                </div>
                <div className="sm:col-span-3">
                  <span className="font-mono-label text-[11.5px] text-ink-2">Category</span>
                  <select className={cn(inputCls, 'mt-1')} value={colCategory} onChange={(e) => setColCategory(e.target.value as ActivityCategory)}>
                    {ACTIVITY_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div className="flex items-end sm:col-span-2">
                  <button type="submit" className="min-h-[42px] w-full rounded-full bg-coral px-4 font-mono-label text-[12.5px] font-semibold text-espresso">
                    Add column
                  </button>
                </div>
              </form>
            )}

            {/* Search & Filters */}
            <div className="grid gap-2.5 sm:grid-cols-12">
              <div className="relative sm:col-span-4">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-2" aria-hidden="true" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search name, username, roll, class…"
                  className={cn(inputCls, 'pl-10')}
                />
              </div>
              <select aria-label="Filter by role" className={cn(inputCls, 'sm:col-span-3')} value={roleFilter} onChange={(e) => setRoleFilter(e.target.value as RoleFilter)}>
                {ROLE_FILTERS.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
              <select aria-label="Filter by class" className={cn(inputCls, 'sm:col-span-2')} value={classFilter} onChange={(e) => setClassFilter(e.target.value)}>
                {classOptions.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <select aria-label="Filter by hours" className={cn(inputCls, 'sm:col-span-3')} value={hourFilter} onChange={(e) => setHourFilter(e.target.value as HourFilter)}>
                {HOUR_FILTERS.map((h) => <option key={h} value={h}>{h}</option>)}
              </select>
            </div>

            {/* Bulk Apply Action Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] bg-espresso px-4 py-3 text-cream">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={toggleAllFiltered}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full bg-cream/15 px-3 font-mono-label text-[12px] text-cream hover:bg-cream/25"
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Toggle all {filteredRoster.length} shown</span>
                </button>
                <span className="font-mono-label text-[12.5px] text-mustard">
                  {checkedKeys.length} selected
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.5"
                  aria-label="Bulk hours value"
                  value={bulkValue}
                  onChange={(e) => setBulkValue(e.target.value)}
                  className="h-[34px] w-16 rounded-[8px] border border-cream/30 bg-cream px-2 text-center font-mono text-[13px] font-bold text-espresso"
                />
                <button
                  type="button"
                  onClick={() => handleBulkApply('set')}
                  className="min-h-[34px] rounded-full bg-coral px-3.5 font-mono-label text-[12px] font-semibold text-espresso hover:bg-coral-hover"
                >
                  Set hrs
                </button>
                <button
                  type="button"
                  onClick={() => handleBulkApply('add')}
                  className="min-h-[34px] rounded-full bg-mustard px-3.5 font-mono-label text-[12px] font-semibold text-espresso hover:opacity-90"
                >
                  + Add hrs
                </button>
                <button
                  type="button"
                  onClick={() => handleBulkApply('clear')}
                  className="min-h-[34px] rounded-full border border-cream/30 px-3 font-mono-label text-[12px] text-cream hover:bg-cream/10"
                >
                  Clear
                </button>
                {checkedKeys.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setCheckedKeys([])}
                    className="font-mono-label text-[12px] text-cream/70 underline"
                  >
                    Uncheck
                  </button>
                )}
              </div>
            </div>

            {/* High-speed Spreadsheet Table */}
            <div className="overflow-x-auto rounded-[20px] border border-rule bg-white">
              <table className="w-full min-w-[820px] border-collapse text-left text-[13.5px]">
                <thead>
                  <tr className="border-b border-rule bg-oat font-mono-label text-[11.5px] uppercase text-ink-2">
                    <th className="w-10 px-3 py-3 text-center">Sel</th>
                    <th className="w-12 px-2 py-3 text-center">Sr</th>
                    <th className="px-3 py-3">Member &amp; username</th>
                    <th className="px-2 py-3">Class</th>
                    <th className="px-2 py-3">Role</th>
                    <th className="px-3 py-3">
                      {activeCol?.label ?? 'Event'} (hrs)
                    </th>
                    <th className="px-3 py-3 text-right">Total Hrs</th>
                    <th className="px-3 py-3 text-right">Auto Pts</th>
                    <th className="px-3 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRoster.map((m, idx) => {
                    const key = memberKey(m);
                    const isChecked = checkedKeys.includes(key);
                    const cellHrs = activeCol ? getMemberEventHours(m, activeCol.id) : 0;
                    const totHrs = getMemberTotalHours(m);
                    const totPts = getMemberAictePts(m);
                    return (
                      <tr
                        key={key}
                        className={cn(
                          'border-b border-rule/70 transition-colors hover:bg-cream/60',
                          isChecked && 'bg-mustard/15',
                        )}
                      >
                        <td className="px-3 py-2 text-center">
                          <input
                            type="checkbox"
                            aria-label={`Select ${m.name}`}
                            checked={isChecked}
                            onChange={() => toggleChecked(key)}
                            className="h-4 w-4 accent-[#1F0B08]"
                          />
                        </td>
                        <td className="px-2 py-2 text-center font-mono text-[12px] text-ink-2">
                          {m.srNo ?? idx + 1}
                        </td>
                        <td className="px-3 py-2">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedUsername(key);
                              setMode('individual');
                            }}
                            className="text-left hover:underline"
                          >
                            <span className="block font-semibold text-espresso">{m.name}</span>
                            <span className="block font-mono text-[11.5px] text-ink-2">@{m.username ?? m.email}</span>
                          </button>
                        </td>
                        <td className="px-2 py-2 font-mono text-[12px] text-ink-2">{m.classDiv ?? '-'}</td>
                        <td className="px-2 py-2">
                          <span
                            className={cn(
                              'inline-flex rounded-full px-2.5 py-0.5 font-mono-label text-[11px]',
                              m.roleType === 'Core'
                                ? 'bg-coral/25 text-espresso font-semibold'
                                : m.roleType === 'Working Committee'
                                  ? 'bg-sage-chip/25 text-espresso'
                                  : 'bg-oat text-ink-2',
                            )}
                          >
                            {m.roleType === 'Working Committee' ? 'WC' : m.roleType ?? 'Member'}
                          </span>
                        </td>
                        <td className="px-3 py-2">
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              min="0"
                              max="200"
                              step="0.5"
                              aria-label={`${m.name} hours for ${activeCol?.label}`}
                              value={cellHrs === 0 ? '' : cellHrs}
                              placeholder="0"
                              onChange={(e) => handleSetCellHours(m, Number(e.target.value) || 0)}
                              className="h-[34px] w-16 rounded-[8px] border border-rule bg-cream px-2 text-center font-mono text-[13px] font-bold text-espresso focus:border-espresso focus:bg-white focus:outline-none"
                            />
                            <div className="hidden gap-1 xl:flex">
                              {[2, 4, 8].map((preset) => (
                                <button
                                  key={preset}
                                  type="button"
                                  onClick={() => handleSetCellHours(m, preset)}
                                  className={cn(
                                    'h-[26px] rounded-[6px] px-1.5 font-mono text-[11px] transition-colors',
                                    cellHrs === preset
                                      ? 'bg-espresso text-cream'
                                      : 'bg-oat text-ink-2 hover:bg-coral/30 hover:text-espresso',
                                  )}
                                >
                                  {preset}h
                                </button>
                              ))}
                              {cellHrs > 0 && (
                                <button
                                  type="button"
                                  onClick={() => handleSetCellHours(m, 0)}
                                  className="h-[26px] rounded-[6px] px-1.5 font-mono text-[11px] text-stamp-ink hover:bg-coral/20"
                                >
                                  ×
                                </button>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-2 text-right font-mono text-[13px] font-bold text-espresso">
                          <span className={cn(totHrs >= DLLE_TARGET_HOURS && 'text-sage-chip')}>
                            {totHrs}h
                          </span>
                        </td>
                        <td className="px-3 py-2 text-right font-mono text-[13px] font-bold text-espresso">
                          {formatPts(totPts)}p
                        </td>
                        <td className="px-3 py-2 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              title="Reset password"
                              onClick={() => handleResetPassword(m)}
                              className="rounded-full p-1.5 text-ink-2 hover:bg-oat hover:text-espresso"
                            >
                              <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <Link
                              to="/member"
                              title="Preview member portal"
                              onClick={() => {
                                try {
                                  window.localStorage.setItem(MEMBER_SESSION_KEY, JSON.stringify(m));
                                } catch {
                                  // ignore
                                }
                              }}
                              className="rounded-full p-1.5 text-ink-2 hover:bg-oat hover:text-espresso"
                            >
                              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {filteredRoster.length === 0 && (
                <div className="flex flex-col items-center gap-2 py-12 text-center text-ink-2">
                  <Users className="h-6 w-6 opacity-50" aria-hidden="true" />
                  <p className="text-[14px]">No members match your current filters.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* MODE 2: INDIVIDUAL RECORD EDITOR */}
        {mode === 'individual' && selected && (
          <div className="mt-5 grid gap-5 lg:grid-cols-12">
            <div className="space-y-2 lg:col-span-4">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-2" aria-hidden="true" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Jump to member…"
                  className={cn(inputCls, 'pl-10')}
                />
              </div>
              <div className="max-h-[540px] space-y-1.5 overflow-y-auto pr-1">
                {filteredRoster.map((m) => {
                  const key = memberKey(m);
                  const active = key === memberKey(selected);
                  const hrs = getMemberTotalHours(m);
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setSelectedUsername(key)}
                      className={cn(
                        'flex w-full items-center justify-between gap-2 rounded-[14px] px-3.5 py-2.5 text-left transition-colors',
                        active ? 'bg-espresso text-cream' : 'bg-oat text-espresso hover:bg-coral/20',
                      )}
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-[14px] font-semibold">{m.name}</span>
                        <span className={cn('block truncate font-mono text-[11px]', active ? 'text-cream/70' : 'text-ink-2')}>
                          @{m.username ?? m.rollNo} · {m.classDiv}
                        </span>
                      </span>
                      <span className={cn('shrink-0 font-mono text-[12px] font-bold', active ? 'text-mustard' : 'text-espresso')}>
                        {hrs}h
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-4 lg:col-span-8">
              <div className="rounded-[24px] bg-oat p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-mono-label text-[12px] uppercase text-ink-2">
                      @{selected.username ?? selected.rollNo} · {selected.classDiv} · {selected.position}
                    </p>
                    <h3 className="mt-1 font-poster text-[40px] font-black uppercase leading-[0.9] text-espresso">
                      {selected.name}
                    </h3>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleResetPassword(selected)}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-cream px-3.5 font-mono-label text-[12px] text-espresso"
                    >
                      <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Reset password</span>
                    </button>
                    <Link
                      to="/member"
                      onClick={() => {
                        try {
                          window.localStorage.setItem(MEMBER_SESSION_KEY, JSON.stringify(selected));
                        } catch {
                          // ignore
                        }
                      }}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-espresso px-3.5 font-mono-label text-[12px] text-cream"
                    >
                      <span>View as member</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleDeleteMember(selected)}
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-full bg-cream px-3 font-mono-label text-[12px] text-stamp-ink"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>

                {/* Live Totals */}
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  <div className="rounded-[16px] bg-cream p-3.5">
                    <p className="font-mono-label text-[11px] uppercase text-ink-2">Total hours</p>
                    <p className="mt-1 font-poster text-[34px] font-black leading-none text-espresso">
                      {getMemberTotalHours(selected)} / {DLLE_TARGET_HOURS}
                    </p>
                  </div>
                  <div className="rounded-[16px] bg-cream p-3.5">
                    <p className="font-mono-label text-[11px] uppercase text-ink-2">Auto AICTE pts (hrs ÷ 4)</p>
                    <p className="mt-1 font-poster text-[34px] font-black leading-none text-espresso">
                      {formatPts(getMemberAictePts(selected))} / {AICTE_TARGET_POINTS}
                    </p>
                  </div>
                  <div className="rounded-[16px] bg-cream p-3.5">
                    <p className="font-mono-label text-[11px] uppercase text-ink-2">Prior AICTE pts</p>
                    <input
                      type="number"
                      step="0.25"
                      min="0"
                      max="100"
                      value={selected.previousAictePts}
                      onChange={(e) =>
                        updateMember(memberKey(selected), (m) => ({
                          ...m,
                          previousAictePts: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="mt-1 h-[36px] w-24 rounded-[8px] border border-rule bg-white px-2 font-mono text-[15px] font-bold text-espresso"
                    />
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-5 text-[13.5px]">
                  <label className="flex items-center gap-2 font-medium text-espresso">
                    <input
                      type="checkbox"
                      checked={Boolean(selected.facultySignedOff)}
                      onChange={(e) =>
                        updateMember(memberKey(selected), (m) => ({ ...m, facultySignedOff: e.target.checked }))
                      }
                      className="h-4 w-4 accent-[#1F0B08]"
                    />
                    Faculty PO signed off
                  </label>
                  <label className="flex items-center gap-2 font-medium text-espresso">
                    <input
                      type="checkbox"
                      checked={Boolean(selected.reportSubmitted)}
                      onChange={(e) =>
                        updateMember(memberKey(selected), (m) => ({ ...m, reportSubmitted: e.target.checked }))
                      }
                      className="h-4 w-4 accent-[#1F0B08]"
                    />
                    Final report submitted
                  </label>
                </div>
              </div>

              {/* Add single activity */}
              <form onSubmit={handleAllotSingle} className="grid gap-3 rounded-[20px] border border-rule bg-white p-4 sm:grid-cols-12">
                <div className="sm:col-span-12 flex flex-wrap items-center justify-between gap-2">
                  <h4 className="font-display text-[18px] text-espresso">Allot hours to {selected.name}</h4>
                  <select
                    aria-label="Quick event preset"
                    defaultValue=""
                    onChange={(e) => {
                      const p = eventPresets.find((x) => x.id === e.target.value);
                      if (!p) return;
                      setActTitle(p.title);
                      setActHours(String(p.hours));
                      setActCat(p.category);
                    }}
                    className="h-[36px] rounded-[10px] border border-rule bg-oat px-3 text-[12.5px] text-espresso"
                  >
                    <option value="">Pick preset event…</option>
                    {eventPresets.slice(0, 30).map((p) => (
                      <option key={p.id} value={p.id}>{p.title} ({p.hours}h)</option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-5">
                  <input required className={inputCls} value={actTitle} onChange={(e) => setActTitle(e.target.value)} placeholder="Event or drive title" />
                </div>
                <div className="sm:col-span-3">
                  <select className={inputCls} value={actCat} onChange={(e) => setActCat(e.target.value as ActivityCategory)}>
                    {ACTIVITY_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <input type="date" className={inputCls} value={actDate} onChange={(e) => setActDate(e.target.value)} />
                </div>
                <div className="sm:col-span-2">
                  <input type="number" step="0.5" min="0.5" max="80" className={inputCls} value={actHours} onChange={(e) => setActHours(e.target.value)} placeholder="Hrs" />
                </div>
                <div className="sm:col-span-6">
                  <input className={inputCls} value={actSource} onChange={(e) => setActSource(e.target.value)} placeholder="Citation / proof source" />
                </div>
                <label className="flex items-center gap-2 text-[13px] sm:col-span-3">
                  <input type="checkbox" checked={actVerified} onChange={(e) => setActVerified(e.target.checked)} className="h-4 w-4 accent-[#1F0B08]" />
                  Verified
                </label>
                <div className="sm:col-span-3">
                  <button type="submit" className="min-h-[42px] w-full rounded-full bg-espresso px-4 font-mono-label text-[12.5px] text-cream">
                    + Allot {actHours || 0}h
                  </button>
                </div>
              </form>

              {/* Activity list */}
              <div className="space-y-2">
                {selected.activities.map((a) => (
                  <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 rounded-[14px] bg-oat px-4 py-2.5 text-[13.5px]">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-espresso">{a.title}</p>
                      <p className="font-mono text-[11.5px] text-ink-2">
                        {a.category} · {a.date} · {a.source}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        max="80"
                        value={a.hours}
                        onChange={(e) => {
                          const hrs = Math.max(0, Number(e.target.value) || 0);
                          updateMember(memberKey(selected), (m) => ({
                            ...m,
                            activities: m.activities.map((x) => (x.id === a.id ? { ...x, hours: hrs } : x)),
                          }));
                        }}
                        className="h-[32px] w-16 rounded-[8px] border border-rule bg-cream px-2 text-center font-mono text-[13px] font-bold"
                      />
                      <span className="w-12 text-right font-mono text-[12px] text-ink-2">
                        {formatPts(hoursToAictePoints(a.hours))}p
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateMember(memberKey(selected), (m) => ({
                            ...m,
                            activities: m.activities.map((x) => (x.id === a.id ? { ...x, verified: !x.verified } : x)),
                          }))
                        }
                        className={cn(
                          'rounded-full px-2.5 py-1 font-mono-label text-[11px]',
                          a.verified ? 'bg-sage-chip/30 text-espresso' : 'bg-cream text-ink-2',
                        )}
                      >
                        {a.verified ? 'Verified' : 'Pending'}
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove ${a.title}`}
                        onClick={() =>
                          updateMember(memberKey(selected), (m) => ({
                            ...m,
                            activities: m.activities.filter((x) => x.id !== a.id),
                          }))
                        }
                        className="rounded-full p-1.5 text-stamp-ink hover:bg-cream"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
                {selected.activities.length === 0 && (
                  <p className="rounded-[14px] bg-oat px-4 py-6 text-center text-[14px] text-ink-2">
                    No events logged for {selected.name} yet.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* MODE 3: PASTE / CSV IMPORT FROM GOOGLE SHEETS */}
        {mode === 'import' && (
          <div className="mt-5 space-y-4">
            <div className="rounded-[20px] bg-oat p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <FileSpreadsheet className="h-5 w-5 text-espresso" aria-hidden="true" />
                  <h3 className="font-display text-[20px] text-espresso">Paste directly from Google Sheets or Excel</h3>
                </div>
                <select
                  aria-label="Target event column for import"
                  value={importColId}
                  onChange={(e) => setImportColId(e.target.value)}
                  className="min-h-[40px] rounded-[12px] border border-rule bg-cream px-3 text-[13.5px] font-semibold text-espresso"
                >
                  {columns.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                </select>
              </div>
              <p className="mt-2 text-[13.5px] text-ink-2">
                Copy two columns from your sheet (<strong>Name</strong> or <strong>Username</strong>, then <strong>Hours</strong>) and paste below. AICTE points (<code>hrs ÷ 4</code>) update automatically.
              </p>
              <textarea
                rows={7}
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                placeholder={'soumili.das\t8\nharsh.singh\t6\nDaksh Jain, 4'}
                className="mt-3 w-full rounded-[14px] border border-rule bg-cream p-3.5 font-mono text-[13px] text-espresso focus:border-espresso focus:outline-none"
              />
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <p className="font-mono-label text-[12.5px] text-ink-2">
                  Matched: <strong className="text-espresso">{importPreview.matched.length}</strong> · Unmatched:{' '}
                  <strong className={cn(importPreview.unmatched.length > 0 && 'text-stamp-ink')}>
                    {importPreview.unmatched.length}
                  </strong>
                </p>
                <button
                  type="button"
                  disabled={importPreview.matched.length === 0}
                  onClick={handleApplyImport}
                  className="min-h-[42px] rounded-full bg-espresso px-6 font-mono-label text-[13px] text-cream disabled:opacity-40"
                >
                  Apply to {importPreview.matched.length} member(s)
                </button>
              </div>
              {importPreview.unmatched.length > 0 && (
                <p className="mt-2 text-[12.5px] text-stamp-ink">
                  Unmatched names: {importPreview.unmatched.slice(0, 8).join(', ')}
                  {importPreview.unmatched.length > 8 ? '…' : ''}
                </p>
              )}
            </div>
          </div>
        )}

        {/* MODE 4: MEMBER CORRECTION REQUEST INBOX */}
        {mode === 'inbox' && (
          <div className="mt-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {(['pending', 'all', 'resolved', 'declined'] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setInboxFilter(status)}
                    className={cn(
                      'min-h-[36px] rounded-full px-3.5 font-mono-label text-[12px] capitalize',
                      inboxFilter === status
                        ? 'bg-espresso text-cream'
                        : 'bg-oat text-espresso hover:bg-coral/25',
                    )}
                  >
                    {status === 'pending' ? `Pending (${pendingInboxCount})` : status}
                  </button>
                ))}
              </div>
              <p className="text-[13px] text-ink-2">
                Requests submitted from <strong>/member → Request correction</strong> appear here instantly.
              </p>
            </div>

            {visibleCorrections.length === 0 ? (
              <div className="rounded-[20px] bg-oat px-5 py-10 text-center text-[14px] text-ink-2">
                {inboxFilter === 'pending'
                  ? 'All clear: no pending correction requests from members.'
                  : 'No correction requests in this filter yet.'}
              </div>
            ) : (
              <ul className="space-y-3">
                {visibleCorrections.map((req) => (
                  <li key={req.id} className="rounded-[20px] border border-rule bg-oat/70 p-4 sm:p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="flex flex-wrap items-center gap-2 text-[15px] font-semibold text-espresso">
                          <span>{req.memberName}</span>
                          <span className="rounded-full bg-cream px-2.5 py-0.5 font-mono-label text-[11px] text-ink-2">
                            {req.classDiv} · {req.username}
                          </span>
                          <span
                            className={cn(
                              'rounded-full px-2.5 py-0.5 font-mono-label text-[11px] capitalize font-semibold',
                              req.status === 'pending'
                                ? 'bg-mustard text-espresso'
                                : req.status === 'resolved'
                                  ? 'bg-sage-chip/40 text-espresso'
                                  : 'bg-coral/35 text-espresso',
                            )}
                          >
                            {req.status}
                          </span>
                        </p>
                        <p className="mt-1 font-mono-label text-[12px] text-ink-2">
                          Drive: <strong className="text-espresso">{req.eventTitle}</strong>
                          {req.requestedHours !== null && ` · Claimed ${req.requestedHours} hrs`} ·{' '}
                          {new Date(req.createdAt).toLocaleString()}
                        </p>
                        <p className="mt-2 text-[14px] leading-relaxed text-espresso">{req.message}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const target = roster.find(
                            (m) => memberKey(m) === req.username || m.rollNo === req.rollNo,
                          );
                          if (target) {
                            setSelectedUsername(memberKey(target));
                            setMode('individual');
                          }
                        }}
                        className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-full bg-cream px-3.5 font-mono-label text-[12px] text-espresso hover:bg-mustard/40"
                      >
                        <span>Open record</span>
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-rule pt-3">
                      <input
                        value={adminNotes[req.id] ?? req.adminNote ?? ''}
                        onChange={(e) =>
                          setAdminNotes((prev) => ({ ...prev, [req.id]: e.target.value }))
                        }
                        placeholder="Optional response note shown to member…"
                        className="min-h-[38px] min-w-[220px] flex-1 rounded-[10px] border border-rule bg-cream px-3 text-[13px] text-espresso"
                      />
                      <button
                        type="button"
                        onClick={() => handleResolveCorrection(req, 'resolved')}
                        className="inline-flex min-h-[38px] items-center gap-1 rounded-full bg-espresso px-4 font-mono-label text-[12px] text-cream"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Mark resolved</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleResolveCorrection(req, 'declined')}
                        className="inline-flex min-h-[38px] items-center rounded-full bg-coral/35 px-3.5 font-mono-label text-[12px] text-espresso"
                      >
                        Decline
                      </button>
                      <button
                        type="button"
                        aria-label="Delete request"
                        onClick={() => setCorrections(deleteCorrectionRequest(req.id))}
                        className="inline-flex min-h-[38px] items-center rounded-full p-2 text-ink-2 hover:bg-coral/25 hover:text-espresso"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
