import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { CloudUpload, Eye, EyeOff, Lock, LogOut, RotateCcw, ShieldCheck } from 'lucide-react';
import { useSnapshot } from '@/hooks/useSnapshot';
import { usePageMeta } from '@/hooks/usePageMeta';
import {
  applySnapshot,
  clearRemoteSnapshot,
  loadDraft,
  publishSnapshotToRemote,
  resetSnapshot,
} from '@/lib/snapshot-loader';
import {
  clearAdminSession,
  isAdminSessionActive,
  verifySingleAdminLogin,
} from '@/lib/admin-auth';
import {
  CORRECTIONS_UPDATED_EVENT,
  getPendingCorrectionCount,
} from '@/lib/corrections';
import { isStrictSupabaseAuth, loadMemberRoster } from '@/data/memberPortal';
import { getSupabaseClient, isSupabaseConfigured, uploadMediaToSupabase } from '@/lib/supabase';
import { AdminHoursPanel } from '@/components/AdminHoursPanel';
import {
  CompletedEventsCmsPanel,
  MediaAndPublishPanel,
  PagesCmsPanel,
  TeamCmsPanel,
  UpcomingEventsCmsPanel,
} from '@/components/AdminCmsPanels';
import { useAdminCmsDraft } from '@/lib/cms-store';
import type { SiteContent } from '@/data/cmsDefaults';
import { cn, getVerifiedImagePaths } from '@/lib/utils';
import type { SnapshotData } from '@/types/snapshot';

const IS_CONFIGURED = isSupabaseConfigured;
const VERIFIED_IMAGES = getVerifiedImagePaths();

type ArchiveItem = SnapshotData['epiphany']['archive'][number];
type EventItem = SnapshotData['events'][number];
type ProgrammeItem = SnapshotData['programmes'][number];
type ImpactItem = SnapshotData['impact'][number];

const PRIMARY_TABS = [
  { id: 'Members & hours', label: 'Members & hours' },
  { id: 'Upcoming events', label: 'Upcoming events' },
  { id: 'Completed events', label: 'Completed events' },
  { id: 'Team page', label: 'Team page' },
  { id: 'Pages & copy', label: 'Pages & copy' },
  { id: 'Publish & media', label: 'Publish & media' },
] as const;

const ARCHIVE_TABS = [
  { id: 'Magazines', label: 'Magazines & PDFs' },
  { id: 'Site & images', label: 'Snapshot identity' },
  { id: 'Events', label: 'Snapshot events' },
  { id: 'Programmes & impact', label: 'Programmes & impact' },
] as const;

const TABS = [
  'Members & hours',
  'Completed events',
  'Upcoming events',
  'Team page',
  'Pages & copy',
  'Site & images',
  'Events',
  'Magazines',
  'Programmes & impact',
  'Publish & media',
] as const;
type Tab = (typeof TABS)[number];

async function fileToWebpDataUrl(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1400 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas unavailable');
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL('image/webp', 0.82);
}

function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="font-mono-label text-[13px] text-ink-2">{label}</span>
      <div className="mt-1.5">{children}</div>
      {hint && <span className="mt-1 block text-[12px] text-ink-2">{hint}</span>}
    </label>
  );
}

function Card({
  title,
  subtitle,
  action,
  children,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="rounded-[28px] bg-cream p-5 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-rule pb-4">
        <div>
          <h2 className="font-display text-[24px] leading-tight text-espresso">{title}</h2>
          {subtitle && <p className="mt-1 text-[14px] text-ink-2">{subtitle}</p>}
        </div>
        {action}
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function ImageField({
  label,
  value,
  onChange,
  consentVerified,
  onConsentChange,
}: {
  label: string;
  value: string | null | undefined;
  onChange: (value: string) => void;
  consentVerified?: boolean;
  onConsentChange?: (checked: boolean) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      onChange(isSupabaseConfigured ? await uploadMediaToSupabase(file, 'images') : await fileToWebpDataUrl(file));
    } catch (err) {
      setError(
        err instanceof Error
          ? `Upload failed: ${err.message}`
          : 'Could not upload that image. Try JPG, PNG, or WebP.',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-[20px] bg-oat p-4">
      <div className="flex flex-wrap items-start gap-4">
        <div className="h-[72px] w-[96px] shrink-0 overflow-hidden rounded-[8px] bg-cream">
          {value && <img src={value} alt={label} className="size-full object-cover" decoding="async" />}
        </div>
        <div className="min-w-[220px] flex-1 space-y-2">
          <p className="font-mono-label text-[13px] text-ink-2">{label}</p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => fileRef.current?.click()}
              className="btn-press inline-flex min-h-[40px] items-center rounded-full bg-espresso px-4 font-mono-label text-[13px] text-cream disabled:opacity-50"
            >
              {busy ? 'Processing…' : 'Upload image'}
            </button>
            <select
              aria-label={`${label} library`}
              value={VERIFIED_IMAGES.includes(value ?? '') ? (value ?? '') : ''}
              onChange={(e) => e.target.value && onChange(e.target.value)}
              className="register-input min-h-[40px] w-auto max-w-full flex-1 text-[13px]"
            >
              <option value="">Pick from site library…</option>
              {VERIFIED_IMAGES.map((path) => (
                <option key={path} value={path}>
                  {path.replace('/images/', '')}
                </option>
              ))}
            </select>
          </div>
          <input
            type="text"
            aria-label={`${label} path`}
            value={value ?? ''}
            onChange={(e) => onChange(e.target.value)}
            placeholder="/images/... or uploaded image"
            className="register-input min-h-[40px] text-[13px]"
          />
          <input ref={fileRef} type="file" accept="image/*" onChange={handleFile} className="hidden" />
          {error && <p className="text-[12px] text-stamp-ink">{error}</p>}
          {onConsentChange && (
            <label className="flex items-center gap-2 pt-1 text-[13px] text-ink-2">
              <input
                type="checkbox"
                checked={Boolean(consentVerified)}
                onChange={(e) => onConsentChange(e.target.checked)}
              />
              Written consent verified (required if children appear)
            </label>
          )}
        </div>
      </div>
    </div>
  );
}

/** Uploads a magazine PDF straight to the Supabase ewt-media bucket (pdfs/ folder). */
function PdfUploadButton({
  onUploaded,
}: {
  onUploaded: (url: string, sizeMB: number) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setError('Choose a PDF file.');
      return;
    }
    if (!isSupabaseConfigured) {
      setError('Uploading to ewt-media needs Supabase (VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY). Without it, place the PDF in public/ and paste its path.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const url = await uploadMediaToSupabase(file, 'pdfs');
      const sizeMB = Math.round((file.size / 1048576) * 10) / 10;
      onUploaded(url, sizeMB);
    } catch (err) {
      setError(`Upload failed: ${err instanceof Error ? err.message : 'Check ewt-media bucket limits and admin sign-in.'}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => fileRef.current?.click()}
          className="btn-press inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-espresso px-4 font-mono-label text-[12px] text-cream disabled:opacity-50"
        >
          <CloudUpload className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{busy ? 'Uploading PDF…' : 'Upload PDF to ewt-media'}</span>
        </button>
        <input ref={fileRef} type="file" accept="application/pdf,.pdf" onChange={handleFile} className="hidden" />
      </div>
      {error && <p className="text-[12px] text-stamp-ink">{error}</p>}
    </div>
  );
}

export default function AdminPage() {
  const snapshot = useSnapshot();
  const {
    draft: cms,
    hasDraft: hasCmsDraft,
    revisions: cmsRevisions,
    syncState: cmsSyncState,
    syncError: cmsSyncError,
    setDraft: commitCms,
    publish: publishCms,
    discard: discardCms,
    rollback: rollbackCms,
  } = useAdminCmsDraft();
  const [draft, setDraft] = useState<SnapshotData>(() => loadDraft() ?? snapshot);
  const [tab, setTab] = useState<Tab>('Members & hours');
  const [publishingCms, setPublishingCms] = useState(false);
  const [pendingCorrections, setPendingCorrections] = useState<number>(() => getPendingCorrectionCount());
  const memberCount = loadMemberRoster().length;

  useEffect(() => {
    const sync = () => setPendingCorrections(getPendingCorrectionCount());
    window.addEventListener(CORRECTIONS_UPDATED_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(CORRECTIONS_UPDATED_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  async function handleQuickPublish() {
    setPublishingCms(true);
    const res = await publishCms('Published from Admin header');
    setPublishingCms(false);
    if (res.remoteSynced) {
      setNotice('Published live to Supabase! Previous version archived in Publish & media for rollback.');
    } else if (res.remoteError) {
      setNotice(`Published locally (Supabase error: ${res.remoteError}).`);
    } else {
      setNotice('Published live on this device! Previous version archived in Publish & media for rollback.');
    }
  }
  const [notice, setNotice] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  // When Supabase is configured, require a real persistent Supabase Auth session so
  // hours, images, events & site edits all auto-sync from ONE single login.
  const requireSupabaseLogin = IS_CONFIGURED || isStrictSupabaseAuth;
  const [signedIn, setSignedIn] = useState<boolean>(() =>
    requireSupabaseLogin ? false : isAdminSessionActive(),
  );
  const [checkingSession, setCheckingSession] = useState<boolean>(() => requireSupabaseLogin);

  useEffect(() => {
    const client = getSupabaseClient();
    if (!client) {
      setCheckingSession(false);
      return;
    }
    let active = true;

    const verifyUser = async (userId: string | undefined) => {
      if (!userId) {
        if (active) {
          setSignedIn(false);
          setCheckingSession(false);
        }
        return;
      }
      const { data: profile } = await client
        .from('profiles')
        .select('role')
        .eq('id', userId)
        .single();
      if (!active) return;
      if (profile && ['admin', 'faculty'].includes(profile.role)) {
        clearAdminSession();
        setSignedIn(true);
      } else {
        setSignedIn(false);
      }
      setCheckingSession(false);
    };

    client.auth.getSession()
      .then(({ data }) => verifyUser(data.session?.user?.id))
      .catch(() => {
        if (active) setCheckingSession(false);
      });

    const { data: authSub } = client.auth.onAuthStateChange((_event, session) => {
      void verifyUser(session?.user?.id);
    });

    return () => {
      active = false;
      authSub.subscription.unsubscribe();
    };
  }, []);
  const [openEvent, setOpenEvent] = useState<number | null>(null);
  const [openArchive, setOpenArchive] = useState<number | null>(null);
  const [openProgramme, setOpenProgramme] = useState<number | null>(null);

  usePageMeta('Site editor', 'Update TCET-EWT site text, images, events, and magazine issues.');

  function commit(next: SnapshotData) {
    const result = applySnapshot(next);
    if (!result.ok) {
      setNotice(`Not saved: ${result.error}`);
      return;
    }
    setDraft(next);
    setNotice(null);
  }

  function patchSite(patch: Partial<SnapshotData['site']>) {
    commit({ ...draft, site: { ...draft.site, ...patch } });
  }

  function patchEpiphany(patch: Partial<SnapshotData['epiphany']>) {
    commit({ ...draft, epiphany: { ...draft.epiphany, ...patch } });
  }

  function patchList<K extends 'events' | 'programmes' | 'impact' | 'partners'>(
    key: K,
    index: number,
    patch: Partial<NonNullable<SnapshotData[K]>[number]>,
  ) {
    const fields = draft as unknown as Record<string, Array<Record<string, unknown>>>;
    const nextList = fields[key].map((item, i) => (i === index ? { ...item, ...patch } : item));
    commit({ ...(draft as Record<string, unknown>), [key]: nextList } as unknown as SnapshotData);
  }

  function removeFromList<K extends 'events' | 'programmes' | 'impact' | 'partners'>(
    key: K,
    index: number,
  ) {
    const fields = draft as unknown as Record<string, unknown[]>;
    commit({ ...(draft as Record<string, unknown>), [key]: fields[key].filter((_, i) => i !== index) } as unknown as SnapshotData);
  }

  function patchArchive(index: number, patch: Partial<ArchiveItem>) {
    const archive = draft.epiphany.archive.map((item, i) =>
      i === index ? { ...item, ...patch } : item,
    );
    patchEpiphany({ archive });
  }

  function handleDownload() {
    const blob = new Blob([JSON.stringify(draft, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'snapshot.json';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    setNotice(
      isSupabaseConfigured
        ? 'Downloaded snapshot.json backup. Use "Publish snapshot live" to publish without rebuilding.'
        : 'Downloaded snapshot.json. Replace public/data/snapshot.json and rebuild to publish.'
    );
  }

  async function handlePublishSnapshotLive() {
    const res = await publishSnapshotToRemote(draft);
    setNotice(
      res.ok
        ? 'Published magazine and snapshot changes live via Supabase (no rebuild needed).'
        : `Live publish failed: ${res.error}. Sign in with a Supabase admin account or check RLS.`
    );
  }

  async function handleCurrentPdfUploaded(url: string, sizeMB: number) {
    const next: SnapshotData = {
      ...draft,
      epiphany: { ...draft.epiphany, pdfFilename: url, pdfSizeMB: sizeMB },
    };
    commit(next);
    const res = await publishSnapshotToRemote(next);
    setNotice(
      res.ok
        ? 'Uploaded PDF to ewt-media and published live to /epiphany.'
        : `Uploaded to Storage, but live publish failed: ${res.error}. Click "Publish snapshot live" after signing in.`
    );
  }

  async function handleArchivePdfUploaded(index: number, url: string, sizeMB: number) {
    const next: SnapshotData = {
      ...draft,
      epiphany: {
        ...draft.epiphany,
        archive: draft.epiphany.archive.map((item, i) =>
          i === index ? { ...item, sourceUrl: url, pdfSizeMB: sizeMB } : item
        ),
      },
    };
    commit(next);
    const res = await publishSnapshotToRemote(next);
    setNotice(
      res.ok
        ? 'Uploaded archive PDF to ewt-media and published live.'
        : `Uploaded to Storage, but live publish failed: ${res.error}. Click "Publish snapshot live".`
    );
  }

  async function handleReset() {
    await clearRemoteSnapshot();
    const fresh = await resetSnapshot();
    setDraft(fresh);
    setOpenEvent(null);
    setOpenArchive(null);
    setOpenProgramme(null);
    setNotice('Local edits cleared. Showing the published snapshot again.');
  }

  async function handleSignIn(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setNotice(null);
    setAuthBusy(true);
    try {
      // 1. Local fallback gate is ONLY used when Supabase is not configured at all
      if (!requireSupabaseLogin) {
        const res = await verifySingleAdminLogin(email, password);
        if (!res.ok) {
          setNotice(res.error);
          return;
        }
        setSignedIn(true);
        setPassword('');
        return;
      }

      if (!email.includes('@')) {
        setNotice('Sign in once with your Supabase admin email (e.g. tcetewt@gmail.com) so hours, images & edits auto-sync everywhere.');
        return;
      }

      // 2. Single persistent Supabase Auth login (auto-refreshes session & powers live DB + Storage)
      const client = getSupabaseClient();
      if (!client) return;
      const { data, error } = await client.auth.signInWithPassword({ email: email.trim(), password });
      if (error || !data.user) {
        setNotice(error?.message ?? 'Sign-in failed.');
        return;
      }
      const { data: profile } = await client
        .from('profiles')
        .select('role')
        .eq('id', data.user.id)
        .single();
      if (!profile || !['admin', 'faculty'].includes(profile.role)) {
        await client.auth.signOut();
        setNotice('This account does not have admin access.');
        return;
      }
      setSignedIn(true);
      setPassword('');
    } catch {
      setNotice('Could not verify credentials. Please try again.');
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleSignOut() {
    clearAdminSession();
    const client = getSupabaseClient();
    if (client) {
      try {
        await client.auth.signOut();
      } catch {
        // ignore network error on sign-out
      }
    }
    setSignedIn(false);
    setEmail('');
    setPassword('');
    setNotice(null);
  }

  if (checkingSession) {
    return (
      <div className="graph-paper flex min-h-svh items-center justify-center bg-cream text-espresso">
        <p className="font-mono-label text-[13px] text-ink-2">Checking saved admin session…</p>
      </div>
    );
  }

  if (!signedIn) {
    return (
      <div className="graph-paper min-h-svh bg-cream text-espresso">
        <div className="spread flex justify-center pb-16 pt-[118px] sm:pt-[136px] lg:pb-24">
          <div className="w-full max-w-lg rounded-[32px] border border-rule bg-cream p-7 shadow-[0_24px_60px_rgba(31,11,8,0.12)] sm:p-10">
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-espresso px-3.5 py-1.5 font-mono-label text-[12px] text-mustard">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{requireSupabaseLogin ? 'One-time admin login' : 'Single admin access'}</span>
              </span>
              <Link
                to="/member"
                className="font-mono-label text-[12px] text-ink-2 underline underline-offset-4 hover:text-espresso"
              >
                Member login →
              </Link>
            </div>
            <h1 className="mt-5 font-poster text-[clamp(2.6rem,5vw,3.6rem)] font-black uppercase leading-[0.9] tracking-[-0.015em] text-espresso">
              Admin sign in
            </h1>
            <p className="mt-3 text-[15px] leading-relaxed text-ink-2">
              {requireSupabaseLogin
                ? 'Sign in once with your Supabase admin email & password. This browser stays signed in automatically and auto-syncs hours, images, events, and site edits live to every phone.'
                : 'Enter the single TCET-EWT admin user ID and password to manage member hours, events, team profiles, and site content.'}
            </p>
            <form onSubmit={handleSignIn} className="mt-6 space-y-5">
              <Field label={requireSupabaseLogin ? 'Supabase admin email' : 'Admin user ID'}>
                <input
                  id="admin-email"
                  type={requireSupabaseLogin ? 'email' : 'text'}
                  autoComplete={requireSupabaseLogin ? 'email' : 'username'}
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setNotice(null);
                  }}
                  className="register-input font-mono text-[14.5px]"
                  placeholder={requireSupabaseLogin ? 'tcetewt@gmail.com' : 'Enter admin user ID'}
                />
              </Field>
              <Field label="Password">
                <div className="relative">
                  <input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setNotice(null);
                    }}
                    className="register-input !pr-12 font-mono text-[14.5px]"
                    placeholder="Enter admin password"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-2 text-ink-2 hover:bg-oat hover:text-espresso"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                  </button>
                </div>
              </Field>
              <button
                type="submit"
                disabled={authBusy}
                className="btn-arch-dark w-full disabled:opacity-60"
              >
                {authBusy ? 'Checking…' : 'Sign in to admin panel'}
              </button>
            </form>
            {notice && (
              <p role="alert" className="mt-4 rounded-[12px] bg-coral/25 px-4 py-2.5 text-[13.5px] font-medium text-espresso">
                {notice}
              </p>
            )}
            <p className="mt-5 flex items-center gap-1.5 font-mono-label text-[11.5px] text-ink-2">
              <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Session clears automatically when you close this tab.</span>
            </p>
          </div>
        </div>
      </div>
    );
  }

  const hasDraft = Boolean(loadDraft());

  return (
    <div className="w-full bg-cream text-espresso">
      <section className="bg-espresso pb-12 pt-[104px] text-cream sm:pt-[118px] lg:pb-16">
        <div className="spread flex flex-wrap items-end justify-between gap-6">
          <div>
            <span className="inline-flex rounded-full bg-mustard px-4 py-1.5 font-mono-label text-[13px] font-medium text-espresso">
              {hasCmsDraft ? 'Unpublished CMS draft' : hasDraft ? 'Local snapshot draft' : 'Admin workspace · Live'}
            </span>
            <h1 className="mt-4 font-poster text-[clamp(3.1rem,6.6vw,5.2rem)] font-black uppercase leading-[0.88] tracking-[-0.015em]">
              Admin panel
            </h1>
            <p className="mt-4 max-w-[62ch] text-[15px] leading-relaxed text-cream/80">
              Allot verified member hours &amp; AICTE points (synced live to <code className="text-mustard">/member</code>), or edit site text, events, and Epiphany issues.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            {hasCmsDraft && (
              <button
                type="button"
                disabled={publishingCms}
                onClick={handleQuickPublish}
                className="btn-arch !bg-coral !text-espresso hover:!bg-coral-hover disabled:opacity-60"
              >
                {publishingCms ? 'Publishing…' : 'Publish draft live'}
              </button>
            )}
            <Link
              to="/"
              className="inline-flex min-h-[52px] items-center rounded-[10px_10px_26px_26px] bg-oat px-6 text-[15px] font-medium text-espresso hover:bg-cream"
            >
              Preview site →
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex min-h-[52px] items-center gap-2 rounded-[10px_10px_26px_26px] border border-cream/25 px-5 text-[14px] font-medium text-cream hover:bg-cream/10"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Sign out</span>
            </button>
          </div>
        </div>

        {/* Live readiness status strip */}
        <div className="spread mt-8 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          <button
            type="button"
            onClick={() => setTab('Publish & media')}
            className="rounded-[16px] bg-cream/10 px-4 py-3 text-left transition-colors hover:bg-cream/15"
          >
            <span className="block font-mono-label text-[11px] uppercase text-cream/65">Sync mode</span>
            <span className="mt-1 flex items-center gap-1.5 text-[14px] font-semibold text-cream">
              <span className={cn('h-2 w-2 rounded-full', isSupabaseConfigured ? 'bg-sage-chip' : 'bg-mustard')} aria-hidden="true" />
              {isSupabaseConfigured ? 'Supabase live DB' : 'Local / static mode'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setTab('Publish & media')}
            className="rounded-[16px] bg-cream/10 px-4 py-3 text-left transition-colors hover:bg-cream/15"
          >
            <span className="block font-mono-label text-[11px] uppercase text-cream/65">Images &amp; site</span>
            <span className="mt-1 flex items-center gap-1.5 text-[14px] font-semibold text-cream">
              <span
                className={cn(
                  'h-2 w-2 rounded-full',
                  cmsSyncState === 'error'
                    ? 'bg-coral'
                    : cmsSyncState === 'syncing'
                      ? 'bg-mustard'
                      : hasCmsDraft
                        ? 'bg-mustard'
                        : 'bg-sage-chip',
                )}
                aria-hidden="true"
              />
              {cmsSyncState === 'error'
                ? `Sync error${cmsSyncError ? `: ${cmsSyncError}` : ''}`
                : cmsSyncState === 'syncing'
                  ? 'Auto-syncing live…'
                  : hasCmsDraft
                    ? 'Syncing draft…'
                    : 'Auto-sync live'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setTab('Members & hours')}
            className="rounded-[16px] bg-cream/10 px-4 py-3 text-left transition-colors hover:bg-cream/15"
          >
            <span className="block font-mono-label text-[11px] uppercase text-cream/65">Members</span>
            <span className="mt-1 block text-[14px] font-semibold text-cream tabular-nums">{memberCount} roster accounts</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('Members & hours')}
            className="rounded-[16px] bg-cream/10 px-4 py-3 text-left transition-colors hover:bg-cream/15"
          >
            <span className="block font-mono-label text-[11px] uppercase text-cream/65">Correction inbox</span>
            <span className={cn('mt-1 block text-[14px] font-semibold tabular-nums', pendingCorrections > 0 ? 'text-mustard' : 'text-cream')}>
              {pendingCorrections > 0 ? `${pendingCorrections} pending review` : 'All caught up'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setTab('Upcoming events')}
            className="rounded-[16px] bg-cream/10 px-4 py-3 text-left transition-colors hover:bg-cream/15"
          >
            <span className="block font-mono-label text-[11px] uppercase text-cream/65">Upcoming drives</span>
            <span className="mt-1 block text-[14px] font-semibold text-cream tabular-nums">{cms.upcomingEvents.length} scheduled</span>
          </button>
        </div>
      </section>

      <section className="w-full py-10 pb-28 lg:py-14 lg:pb-28">
        <div className="spread">
          <div className="space-y-3 rounded-[24px] bg-oat/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Primary CMS sections">
                <span className="mr-1 font-mono-label text-[11px] uppercase tracking-[0.06em] text-ink-2">
                  Live site &amp; hours
                </span>
                {PRIMARY_TABS.map(({ id, label }) => (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={tab === id}
                    onClick={() => setTab(id)}
                    className={cn(
                      'inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-4 font-mono-label text-[12.5px] transition-colors',
                      tab === id
                        ? 'bg-espresso text-cream'
                        : 'bg-cream text-espresso hover:bg-coral/25',
                    )}
                  >
                    <span>{label}</span>
                    {id === 'Members & hours' && pendingCorrections > 0 && (
                      <span className="rounded-full bg-coral px-1.5 py-0.5 text-[10.5px] font-bold leading-none text-espresso">
                        {pendingCorrections}
                      </span>
                    )}
                    {id === 'Publish & media' && hasCmsDraft && (
                      <span className="h-2 w-2 rounded-full bg-mustard" aria-label="Unpublished draft" />
                    )}
                  </button>
                ))}
              </div>
              {hasDraft && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="btn-press min-h-[38px] rounded-full border border-espresso/25 px-4 font-mono-label text-[12px] text-espresso hover:bg-coral/20"
                >
                  Discard snapshot edits
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-rule pt-3" role="tablist" aria-label="Legacy snapshot archive sections">
              <span className="mr-1 font-mono-label text-[11px] uppercase tracking-[0.06em] text-ink-2">
                Magazines &amp; snapshot
              </span>
              {ARCHIVE_TABS.map(({ id, label }) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={tab === id}
                  onClick={() => setTab(id)}
                  className={cn(
                    'min-h-[34px] rounded-full px-3.5 font-mono-label text-[11.5px] transition-colors',
                    tab === id
                      ? 'bg-espresso text-cream'
                      : 'bg-cream/80 text-ink-2 hover:bg-cream hover:text-espresso',
                  )}
                >
                  {label}
                </button>
              ))}
              {isSupabaseConfigured && (
                <button
                  type="button"
                  onClick={handlePublishSnapshotLive}
                  className="ml-auto inline-flex min-h-[34px] items-center gap-1.5 rounded-full bg-espresso px-3.5 font-mono-label text-[11.5px] text-cream hover:bg-espresso/90"
                >
                  <CloudUpload className="h-3 w-3" aria-hidden="true" />
                  <span>Publish snapshot live</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleDownload}
                className={cn(
                  'inline-flex min-h-[34px] items-center rounded-full border border-rule bg-cream px-3.5 font-mono-label text-[11.5px] text-espresso hover:bg-mustard/30',
                  !isSupabaseConfigured && 'ml-auto'
                )}
              >
                Download snapshot.json ↓
              </button>
            </div>
          </div>

          {notice && (
            <p role="status" className="mt-5 rounded-[16px] bg-coral/40 px-5 py-3 text-[14px]">
              {notice}
            </p>
          )}

          <div className="mt-7 space-y-6">
            {tab === 'Members & hours' && <AdminHoursPanel />}
            {tab === 'Completed events' && <CompletedEventsCmsPanel cms={cms} onChange={commitCms} />}
            {tab === 'Upcoming events' && <UpcomingEventsCmsPanel cms={cms} onChange={commitCms} />}
            {tab === 'Team page' && <TeamCmsPanel cms={cms} onChange={commitCms} />}
            {tab === 'Pages & copy' && <PagesCmsPanel cms={cms} onChange={commitCms} />}
            {tab === 'Publish & media' && (
              <MediaAndPublishPanel
                cms={cms}
                onChange={commitCms}
                hasDraft={hasCmsDraft}
                revisions={cmsRevisions}
                onPublish={publishCms}
                onDiscard={discardCms}
                onRollback={rollbackCms}
              />
            )}

            {tab === 'Site & images' && (
              <>
                <Card title="Site identity" subtitle="Shown in the header, footer, and home page.">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Full name">
                      <input
                        className="register-input"
                        value={draft.site.name}
                        onChange={(e) => patchSite({ name: e.target.value })}
                      />
                    </Field>
                    <Field label="Tagline">
                      <input
                        className="register-input"
                        value={draft.site.tagline}
                        onChange={(e) => patchSite({ tagline: e.target.value })}
                      />
                    </Field>
                    <Field label="Motto">
                      <input
                        className="register-input"
                        value={draft.site.motto}
                        onChange={(e) => patchSite({ motto: e.target.value })}
                      />
                    </Field>
                    <Field label="Volume / year">
                      <input
                        className="register-input"
                        value={draft.site.volume}
                        onChange={(e) => patchSite({ volume: e.target.value })}
                      />
                    </Field>
                    <Field label="Book title">
                      <input
                        className="register-input"
                        value={draft.site.book}
                        onChange={(e) => patchSite({ book: e.target.value })}
                      />
                    </Field>
                    <Field label="Mandate">
                      <input
                        className="register-input"
                        value={draft.site.mandate}
                        onChange={(e) => patchSite({ mandate: e.target.value })}
                      />
                    </Field>
                    <Field label="Contact email">
                      <input
                        type="email"
                        className="register-input"
                        value={draft.site.email}
                        onChange={(e) => patchSite({ email: e.target.value })}
                      />
                    </Field>
                    <Field label="Instagram handle">
                      <input
                        className="register-input"
                        value={draft.site.instagram}
                        onChange={(e) => patchSite({ instagram: e.target.value })}
                      />
                    </Field>
                    <Field label="Instagram URL">
                      <input
                        className="register-input"
                        value={draft.site.instagramUrl}
                        onChange={(e) => patchSite({ instagramUrl: e.target.value })}
                      />
                    </Field>
                    <Field label="LinkedIn handle">
                      <input
                        className="register-input"
                        value={draft.site.linkedin ?? ''}
                        placeholder="in/tcet-ewt-a5b5923b7"
                        onChange={(e) => patchSite({ linkedin: e.target.value })}
                      />
                    </Field>
                    <Field label="LinkedIn URL">
                      <input
                        className="register-input"
                        value={draft.site.linkedinUrl ?? ''}
                        placeholder="https://www.linkedin.com/in/tcet-ewt-a5b5923b7/"
                        onChange={(e) => patchSite({ linkedinUrl: e.target.value })}
                      />
                    </Field>
                    <Field label="Address">
                      <input
                        className="register-input"
                        value={draft.site.address}
                        onChange={(e) => patchSite({ address: e.target.value })}
                      />
                    </Field>
                    <Field label="Affiliation note">
                      <input
                        className="register-input"
                        value={draft.site.affiliationNote}
                        onChange={(e) => patchSite({ affiliationNote: e.target.value })}
                      />
                    </Field>
                  </div>
                </Card>

                <Card
                  title="Site images"
                  subtitle="Upload a photo (auto-resized to WebP), pick one from the verified library, or paste a path."
                >
                  <ImageField
                    label="Hero image"
                    value={draft.site.heroImage}
                    onChange={(heroImage) => patchSite({ heroImage, heroEditorial: heroImage })}
                  />
                </Card>
              </>
            )}

            {tab === 'Events' && (
              <Card
                title={`Events & calendar (${draft.events.length})`}
                subtitle="Each event appears on the calendar and stories pages."
                action={
                  <button
                    type="button"
                    onClick={() => {
                      const id = `event-${Date.now()}`;
                      const next: EventItem = {
                        id,
                        date: 'New date',
                        isoDate: null,
                        title: 'New EWT event',
                        slug: id,
                        route: '/stories',
                        summary: '',
                        partner: 'TCET-EWT',
                        location: 'TCET Campus',
                        source: 'Admin entry',
                        image: null,
                        gallery: [],
                        consentVerified: false,
                        consentNote: '',
                      };
                      commit({ ...draft, events: [next, ...draft.events] });
                      setOpenEvent(0);
                    }}
                    className="btn-arch-dark"
                  >
                    + Add event
                  </button>
                }
              >
                <div className="space-y-3">
                  {draft.events.map((event, idx) => (
                    <div key={event.id} className="rounded-[20px] bg-oat p-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => setOpenEvent(openEvent === idx ? null : idx)}
                          className="flex items-center gap-3 text-left"
                        >
                          <span className="size-12 shrink-0 overflow-hidden rounded-[8px] bg-cream">
                            {event.image && (
                              <img
                                src={event.image}
                                alt={event.title}
                                className="size-full object-cover" decoding="async"
                              />
                            )}
                          </span>
                          <span>
                            <span className="block font-display text-[19px] text-espresso">
                              {event.title}
                            </span>
                            <span className="font-mono-label text-[13px] text-ink-2">
                              {event.date} · {event.location}
                              {event.consentVerified ? '' : ' · consent unchecked'}
                            </span>
                          </span>
                        </button>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => setOpenEvent(openEvent === idx ? null : idx)}
                            className="rounded-full bg-cream px-4 py-2 font-mono-label text-[13px]"
                          >
                            {openEvent === idx ? 'Close' : 'Edit'}
                          </button>
                          <button
                            type="button"
                            onClick={() => removeFromList('events', idx)}
                            className="rounded-full bg-cream px-4 py-2 font-mono-label text-[13px] text-stamp-ink"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                      {openEvent === idx && (
                        <div className="mt-5 space-y-4 border-t border-rule pt-5">
                          <div className="grid gap-4 sm:grid-cols-2">
                            <Field label="Title">
                              <input
                                className="register-input"
                                value={event.title}
                                onChange={(e) => patchList('events', idx, { title: e.target.value })}
                              />
                            </Field>
                            <Field label="Display date">
                              <input
                                className="register-input"
                                value={event.date}
                                onChange={(e) => patchList('events', idx, { date: e.target.value })}
                              />
                            </Field>
                            <Field label="ISO date (for calendar)">
                              <input
                                type="date"
                                className="register-input"
                                value={event.isoDate ?? ''}
                                onChange={(e) =>
                                  patchList('events', idx, { isoDate: e.target.value || null })
                                }
                              />
                            </Field>
                            <Field label="Location">
                              <input
                                className="register-input"
                                value={event.location}
                                onChange={(e) =>
                                  patchList('events', idx, { location: e.target.value })
                                }
                              />
                            </Field>
                            <Field label="Partner">
                              <input
                                className="register-input"
                                value={event.partner}
                                onChange={(e) => patchList('events', idx, { partner: e.target.value })}
                              />
                            </Field>
                            <Field label="Story route">
                              <input
                                className="register-input"
                                value={event.route}
                                onChange={(e) => patchList('events', idx, { route: e.target.value })}
                              />
                            </Field>
                            <Field label="Summary">
                              <textarea
                                rows={3}
                                className="register-input min-h-[90px] resize-y"
                                value={event.summary}
                                onChange={(e) =>
                                  patchList('events', idx, { summary: e.target.value })
                                }
                              />
                            </Field>
                            <Field label="Source / citation">
                              <input
                                className="register-input"
                                value={event.source}
                                onChange={(e) => patchList('events', idx, { source: e.target.value })}
                              />
                            </Field>
                          </div>
                          <ImageField
                            label="Event photo"
                            value={event.image}
                            onChange={(image) => patchList('events', idx, { image })}
                            consentVerified={event.consentVerified}
                            onConsentChange={(consentVerified) =>
                              patchList('events', idx, { consentVerified })
                            }
                          />
                          <Field label="Consent note">
                            <input
                              className="register-input"
                              value={event.consentNote}
                              onChange={(e) =>
                                patchList('events', idx, { consentNote: e.target.value })
                              }
                            />
                          </Field>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </Card>
            )}

            {tab === 'Magazines' && (
              <>
                <Card
                  title="Current issue"
                  subtitle="Hero, flipbook, and download on /epiphany. Upload a PDF to ewt-media to publish without a git commit."
                  action={
                    isSupabaseConfigured ? (
                      <button
                        type="button"
                        onClick={handlePublishSnapshotLive}
                        className="btn-press inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-espresso px-4 font-mono-label text-[12px] text-cream"
                      >
                        <CloudUpload className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Publish magazine edits live</span>
                      </button>
                    ) : undefined
                  }
                >
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Volume">
                      <input
                        className="register-input"
                        value={draft.epiphany.volume}
                        onChange={(e) => patchEpiphany({ volume: e.target.value })}
                      />
                    </Field>
                    <Field label="Academic year">
                      <input
                        className="register-input"
                        value={draft.epiphany.academicYear}
                        onChange={(e) => patchEpiphany({ academicYear: e.target.value })}
                      />
                    </Field>
                    <Field label="Theme">
                      <input
                        className="register-input"
                        value={draft.epiphany.theme}
                        onChange={(e) => patchEpiphany({ theme: e.target.value })}
                      />
                    </Field>
                    <Field label="Editor">
                      <input
                        className="register-input"
                        value={draft.epiphany.author}
                        onChange={(e) => patchEpiphany({ author: e.target.value })}
                      />
                    </Field>
                    <Field label="Page count">
                      <input
                        type="number"
                        min={1}
                        className="register-input"
                        value={draft.epiphany.pages}
                        onChange={(e) =>
                          patchEpiphany({ pages: Math.max(1, Number(e.target.value) || 1) })
                        }
                      />
                    </Field>
                    <Field label="PDF filename or URL" hint="Upload below or paste /filename.pdf or https://...">
                      <input
                        className="register-input"
                        value={draft.epiphany.pdfFilename}
                        onChange={(e) => patchEpiphany({ pdfFilename: e.target.value })}
                      />
                    </Field>
                    <Field label="PDF size (MB)">
                      <input
                        type="number"
                        step="0.1"
                        min={0}
                        className="register-input"
                        value={draft.epiphany.pdfSizeMB}
                        onChange={(e) =>
                          patchEpiphany({ pdfSizeMB: Math.max(0, Number(e.target.value) || 0) })
                        }
                      />
                    </Field>
                    <Field label="Archive shelf note">
                      <input
                        className="register-input"
                        value={draft.epiphany.archiveNote}
                        onChange={(e) => patchEpiphany({ archiveNote: e.target.value })}
                      />
                    </Field>
                  </div>
                  <div className="mt-4 space-y-4">
                    <PdfUploadButton onUploaded={(url, sizeMB) => void handleCurrentPdfUploaded(url, sizeMB)} />
                    <ImageField
                      label="Cover image"
                      value={draft.epiphany.coverImage}
                      onChange={(coverImage) => patchEpiphany({ coverImage })}
                    />
                  </div>
                </Card>

                <Card
                  title={`Archive shelf (${draft.epiphany.archive.length})`}
                  subtitle="For a new issue, first add its PDF and page renders under public/epiphany/."
                  action={
                    <button
                      type="button"
                      onClick={() => {
                        const next: ArchiveItem = {
                          year: '2026-27',
                          volume: '',
                          title: 'New Epiphany issue',
                          note: '',
                          sourceUrl: '/epiphany/new-issue.pdf',
                        };
                        patchEpiphany({ archive: [next, ...draft.epiphany.archive] });
                        setOpenArchive(0);
                      }}
                      className="btn-arch-dark"
                    >
                      + Add archive issue
                    </button>
                  }
                >
                  <div className="space-y-3">
                    {draft.epiphany.archive.map((item, idx) => (
                      <div key={`${item.title}-${idx}`} className="rounded-[20px] bg-oat p-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <button
                            type="button"
                            onClick={() => setOpenArchive(openArchive === idx ? null : idx)}
                            className="flex items-center gap-3 text-left"
                          >
                            <span className="size-12 shrink-0 overflow-hidden rounded-[8px] bg-cream">
                              {item.coverImage && (
                                <img
                                  src={item.coverImage}
                                  alt={item.title}
                                  className="size-full object-cover" decoding="async"
                                />
                              )}
                            </span>
                            <span>
                              <span className="block font-display text-[19px] text-espresso">
                                {item.title}
                              </span>
                              <span className="font-mono-label text-[13px] text-ink-2">
                                {item.volume ? `Vol. ${item.volume} · ` : ''}
                                {item.year}
                              </span>
                            </span>
                          </button>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => setOpenArchive(openArchive === idx ? null : idx)}
                              className="rounded-full bg-cream px-4 py-2 font-mono-label text-[13px]"
                            >
                              {openArchive === idx ? 'Close' : 'Edit'}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                patchEpiphany({
                                  archive: draft.epiphany.archive.filter((_, i) => i !== idx),
                                })
                              }
                              className="rounded-full bg-cream px-4 py-2 font-mono-label text-[13px] text-stamp-ink"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                        {openArchive === idx && (
                          <div className="mt-5 space-y-4 border-t border-rule pt-5">
                            <div className="grid gap-4 sm:grid-cols-2">
                              <Field label="Volume">
                                <input
                                  className="register-input"
                                  value={item.volume ?? ''}
                                  onChange={(e) =>
                                    patchArchive(idx, { volume: e.target.value || undefined })
                                  }
                                />
                              </Field>
                              <Field label="Year / academic year">
                                <input
                                  className="register-input"
                                  value={item.year}
                                  onChange={(e) => patchArchive(idx, { year: e.target.value })}
                                />
                              </Field>
                              <Field label="Title">
                                <input
                                  className="register-input"
                                  value={item.title}
                                  onChange={(e) => patchArchive(idx, { title: e.target.value })}
                                />
                              </Field>
                              <Field label="Theme">
                                <input
                                  className="register-input"
                                  value={item.theme ?? ''}
                                  onChange={(e) =>
                                    patchArchive(idx, { theme: e.target.value || undefined })
                                  }
                                />
                              </Field>
                              <Field label="Pages">
                                <input
                                  type="number"
                                  min={1}
                                  className="register-input"
                                  value={item.pages ?? ''}
                                  onChange={(e) =>
                                    patchArchive(idx, {
                                      pages: e.target.value ? Number(e.target.value) : undefined,
                                    })
                                  }
                                />
                              </Field>
                              <Field label="PDF size (MB)">
                                <input
                                  type="number"
                                  step="0.1"
                                  min={0}
                                  className="register-input"
                                  value={item.pdfSizeMB ?? ''}
                                  onChange={(e) =>
                                    patchArchive(idx, {
                                      pdfSizeMB: e.target.value ? Number(e.target.value) : undefined,
                                    })
                                  }
                                />
                              </Field>
                              <Field label="PDF URL (local path or external link)" hint={!item.readerPages ? 'Issues without page renders appear as an external download link.' : undefined}>
                                <input
                                  className="register-input"
                                  value={item.sourceUrl}
                                  onChange={(e) =>
                                    patchArchive(idx, { sourceUrl: e.target.value })
                                  }
                                />
                                <div className="mt-2">
                                  <PdfUploadButton onUploaded={(url, sizeMB) => void handleArchivePdfUploaded(idx, url, sizeMB)} />
                                </div>
                              </Field>
                              <Field
                                label="Flipbook page path template"
                                hint="Use {nn} for the page number, e.g. /epiphany/archive/7-2/page-{nn}.webp"
                              >
                                <input
                                  className="register-input"
                                  value={item.readerPages ?? ''}
                                  onChange={(e) =>
                                    patchArchive(idx, {
                                      readerPages: e.target.value || undefined,
                                    })
                                  }
                                />
                              </Field>
                              <Field label="Flipbook page count">
                                <input
                                  type="number"
                                  min={1}
                                  className="register-input"
                                  value={item.readerPageCount ?? ''}
                                  onChange={(e) =>
                                    patchArchive(idx, {
                                      readerPageCount: e.target.value
                                        ? Number(e.target.value)
                                        : undefined,
                                    })
                                  }
                                />
                              </Field>
                              <Field label="Shelf note">
                                <input
                                  className="register-input"
                                  value={item.note}
                                  onChange={(e) => patchArchive(idx, { note: e.target.value })}
                                />
                              </Field>
                            </div>
                            <ImageField
                              label="Issue cover"
                              value={item.coverImage}
                              onChange={(coverImage) => patchArchive(idx, { coverImage })}
                            />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </Card>
              </>
            )}

            {tab === 'Programmes & impact' && (
              <>
                <Card
                  title={`Programmes (${draft.programmes.length})`}
                  action={
                    <button
                      type="button"
                      onClick={() => {
                        const id = `programme-${Date.now()}`;
                        const next: ProgrammeItem = {
                          id,
                          slug: id,
                          title: 'New programme',
                          schedule: '',
                          purpose: '',
                          partners: '',
                          source: 'Admin entry',
                          image: null,
                          consentVerified: false,
                        };
                        commit({ ...draft, programmes: [next, ...draft.programmes] });
                        setOpenProgramme(0);
                      }}
                      className="btn-arch-dark"
                    >
                      + Add programme
                    </button>
                  }
                >
                  <div className="space-y-3">
                    {draft.programmes.map((prog, idx) => (
                      <div key={prog.id} className="rounded-[20px] bg-oat p-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <button
                            type="button"
                            onClick={() =>
                              setOpenProgramme(openProgramme === idx ? null : idx)
                            }
                            className="flex items-center gap-3 text-left"
                          >
                            <span className="size-12 shrink-0 overflow-hidden rounded-[8px] bg-cream">
                              {prog.image && (
                                <img
                                  src={prog.image}
                                  alt={prog.title}
                                  className="size-full object-cover" decoding="async"
                                />
                              )}
                            </span>
                            <span className="font-display text-[19px] text-espresso">
                              {prog.title}
                            </span>
                          </button>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                setOpenProgramme(openProgramme === idx ? null : idx)
                              }
                              className="rounded-full bg-cream px-4 py-2 font-mono-label text-[13px]"
                            >
                              {openProgramme === idx ? 'Close' : 'Edit'}
                            </button>
                            <button
                              type="button"
                              onClick={() => removeFromList('programmes', idx)}
                              className="rounded-full bg-cream px-4 py-2 font-mono-label text-[13px] text-stamp-ink"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                        {openProgramme === idx && (
                          <div className="mt-5 space-y-4 border-t border-rule pt-5">
                            <div className="grid gap-4 sm:grid-cols-2">
                              <Field label="Title">
                                <input
                                  className="register-input"
                                  value={prog.title}
                                  onChange={(e) =>
                                    patchList('programmes', idx, { title: e.target.value })
                                  }
                                />
                              </Field>
                              <Field label="Schedule">
                                <input
                                  className="register-input"
                                  value={prog.schedule}
                                  onChange={(e) =>
                                    patchList('programmes', idx, { schedule: e.target.value })
                                  }
                                />
                              </Field>
                              <Field label="Partners">
                                <input
                                  className="register-input"
                                  value={prog.partners}
                                  onChange={(e) =>
                                    patchList('programmes', idx, { partners: e.target.value })
                                  }
                                />
                              </Field>
                              <Field label="Source">
                                <input
                                  className="register-input"
                                  value={prog.source}
                                  onChange={(e) =>
                                    patchList('programmes', idx, { source: e.target.value })
                                  }
                                />
                              </Field>
                              <Field label="Purpose">
                                <textarea
                                  rows={3}
                                  className="register-input min-h-[90px] resize-y sm:col-span-2"
                                  value={prog.purpose}
                                  onChange={(e) =>
                                    patchList('programmes', idx, { purpose: e.target.value })
                                  }
                                />
                              </Field>
                            </div>
                            <ImageField
                              label="Programme photo"
                              value={prog.image}
                              onChange={(image) => patchList('programmes', idx, { image })}
                              consentVerified={prog.consentVerified}
                              onConsentChange={(consentVerified) =>
                                patchList('programmes', idx, { consentVerified })
                              }
                            />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </Card>

                <Card title={`Impact figures (${draft.impact.length})`}>
                  <div className="space-y-3">
                    {draft.impact.map((item: ImpactItem, idx) => (
                      <div
                        key={item.id}
                        className="grid gap-3 rounded-[20px] bg-oat p-4 sm:grid-cols-12"
                      >
                        <Field label="Value">
                          <input
                            className="register-input"
                            value={item.value}
                            onChange={(e) =>
                              patchList('impact', idx, { value: e.target.value })
                            }
                          />
                        </Field>
                        <div className="sm:col-span-4">
                          <Field label="Label">
                            <input
                              className="register-input"
                              value={item.label}
                              onChange={(e) =>
                                patchList('impact', idx, { label: e.target.value })
                              }
                            />
                          </Field>
                        </div>
                        <div className="sm:col-span-2">
                          <Field label="Kind">
                            <select
                              className="register-input"
                              value={item.kind}
                              onChange={(e) =>
                                patchList('impact', idx, {
                                  kind: e.target.value as ImpactItem['kind'],
                                })
                              }
                            >
                              <option value="published-claim">Published claim</option>
                              <option value="verified-count">Verified count</option>
                            </select>
                          </Field>
                        </div>
                        <div className="flex items-end sm:col-span-1">
                          <button
                            type="button"
                            onClick={() => removeFromList('impact', idx)}
                            className="min-h-[48px] w-full rounded-[14px] bg-cream px-2 font-mono-label text-[12px] text-stamp-ink"
                          >
                            Delete
                          </button>
                        </div>
                        <div className="sm:col-span-12">
                          <Field label="Source & note">
                            <input
                              className="register-input"
                              value={item.note}
                              onChange={(e) =>
                                patchList('impact', idx, { note: e.target.value })
                              }
                            />
                          </Field>
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Sticky floating Publish Bar — visible from any tab whenever CMS changes are drafted */}
      {hasCmsDraft && (
        <div
          role="region"
          aria-label="Unpublished draft actions"
          className="fixed inset-x-0 bottom-4 z-40 flex justify-center px-4"
        >
          <div className="flex flex-wrap items-center gap-3 rounded-full border border-cream/15 bg-espresso px-5 py-2.5 text-cream shadow-[0_18px_40px_rgba(31,11,8,0.32)]">
            <span className="flex items-center gap-2 font-mono-label text-[12px]">
              <span className="h-2.5 w-2.5 rounded-full bg-mustard" aria-hidden="true" />
              <span>Unpublished CMS draft</span>
            </span>
            <button
              type="button"
              disabled={publishingCms}
              onClick={() => {
                discardCms();
                setNotice('Draft discarded. Editor now matches the live published site.');
              }}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-cream/25 px-3.5 font-mono-label text-[12px] text-cream hover:bg-cream/10"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Discard</span>
            </button>
            <button
              type="button"
              disabled={publishingCms}
              onClick={handleQuickPublish}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-coral px-4 font-mono-label text-[12px] font-semibold text-espresso hover:bg-coral-hover disabled:opacity-60"
            >
              <CloudUpload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{publishingCms ? 'Publishing…' : 'Publish live'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
