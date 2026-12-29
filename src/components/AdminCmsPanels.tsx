import { useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  CheckCircle2,
  CloudUpload,
  Copy,
  Download,
  Film,
  History,
  ImagePlus,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  discardCmsDraft,
  hasLocalCmsDraft,
  mergeSiteContentFromJson,
  publishDraftSiteContent,
  resetSiteContent,
  type CmsRevision,
} from '@/lib/cms-store';
import type { SiteContent } from '@/data/cmsDefaults';
import type { JourneyChapter, JourneyLayoutVariant } from '@/data/yearJourney';
import { hoursToAictePoints, formatPts, type UpcomingMemberEvent } from '@/data/memberPortal';
import type {
  CoreManagerProfile,
  CoreMemberProfile,
  DomainProfile,
  FacultyProfile,
  WorkingContributor,
  WorkingEditorProfile,
} from '@/data/teamMedia';
import { isSupabaseConfigured, uploadMediaToSupabase } from '@/lib/supabase';
import { cn, getVerifiedImagePaths, moveListItem } from '@/lib/utils';

const inputCls =
  'min-h-[42px] w-full rounded-[12px] border border-rule bg-cream px-3.5 text-[14px] text-espresso placeholder:text-ink-2/70 focus:border-espresso focus:outline-none';
const textAreaCls =
  'w-full rounded-[12px] border border-rule bg-cream p-3 text-[14px] text-espresso placeholder:text-ink-2/70 focus:border-espresso focus:outline-none';

const VERIFIED_IMAGES = getVerifiedImagePaths();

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

function PanelCard({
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

function LabeledField({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="font-mono-label text-[12px] text-ink-2">{label}</span>
      <div className="mt-1">{children}</div>
      {hint && <span className="mt-1 block text-[11.5px] text-ink-2">{hint}</span>}
    </label>
  );
}

function LivePageLink({ to, label = 'Open live page' }: { to: string; label?: string }) {
  return (
    <a
      href={to}
      target="_blank"
      rel="noreferrer"
      className="inline-flex min-h-[36px] items-center gap-1 rounded-full bg-oat px-3.5 font-mono-label text-[12px] text-espresso hover:bg-mustard/40"
    >
      <span>{label}</span>
      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
    </a>
  );
}

/** Reusable image picker supporting Supabase Storage upload, local WebP conversion, verified library, and HTTPS URLs. */
export function AdminImagePicker({
  label,
  value,
  extraImages,
  onChange,
}: {
  label: string;
  value: string | null | undefined;
  extraImages: string[];
  onChange: (url: string) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const allPaths = Array.from(new Set([...VERIFIED_IMAGES, ...extraImages]));

  async function handleFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    setErr(null);
    try {
      if (isSupabaseConfigured) {
        const url = await uploadMediaToSupabase(file, 'images');
        onChange(url);
      } else {
        onChange(await fileToWebpDataUrl(file));
      }
    } catch (err) {
      setErr(
        err instanceof Error
          ? `Upload failed: ${err.message}`
          : 'Could not upload image. Try JPG, PNG, or WebP.',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-[18px] bg-oat p-3.5">
      <div className="flex flex-wrap items-start gap-3">
        <div className="h-[64px] w-[86px] shrink-0 overflow-hidden rounded-[10px] bg-cream">
          {value ? (
            <img src={value} alt={label} className="h-full w-full object-cover object-[50%_20%]" decoding="async" />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-ink-2/50">
              <ImagePlus className="h-5 w-5" aria-hidden="true" />
            </div>
          )}
        </div>
        <div className="min-w-[200px] flex-1 space-y-2">
          <span className="font-mono-label text-[12px] text-ink-2">{label}</span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => fileRef.current?.click()}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-espresso px-3.5 font-mono-label text-[12px] text-cream disabled:opacity-50"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{busy ? 'Uploading…' : isSupabaseConfigured ? 'Upload to cloud' : 'Upload image'}</span>
            </button>
            <select
              aria-label={`${label} library`}
              value={allPaths.includes(value ?? '') ? (value ?? '') : ''}
              onChange={(e) => e.target.value && onChange(e.target.value)}
              className="h-[36px] max-w-[220px] flex-1 rounded-[10px] border border-rule bg-cream px-2.5 text-[12.5px] text-espresso"
            >
              <option value="">Library…</option>
              {allPaths.map((p) => (
                <option key={p} value={p}>{p.replace('/images/', '')}</option>
              ))}
            </select>
          </div>
          <input
            type="text"
            aria-label={`${label} URL`}
            value={value ?? ''}
            onChange={(e) => onChange(e.target.value)}
            placeholder="/images/... or https://..."
            className="min-h-[36px] w-full rounded-[10px] border border-rule bg-cream px-3 text-[12.5px] text-espresso"
          />
          <input ref={fileRef} type="file" accept="image/*" onChange={handleFile} className="hidden" />
          {err && <p className="text-[12px] text-stamp-ink">{err}</p>}
        </div>
      </div>
    </div>
  );
}

/** Reusable video picker supporting Supabase Storage upload, local /videos/ library, and external MP4 URLs. */
function AdminVideoPicker({
  label,
  value,
  videoLibrary,
  onChange,
}: {
  label: string;
  value: string;
  videoLibrary: string[];
  onChange: (url: string) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function handleVideo(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!isSupabaseConfigured) {
      setErr('Video uploads require Supabase Storage (or place the MP4 inside public/videos/ and paste /videos/name.mp4).');
      return;
    }
    setBusy(true);
    setErr(null);
    try {
      const url = await uploadMediaToSupabase(file, 'videos');
      onChange(url);
    } catch (err) {
      setErr(
        err instanceof Error
          ? `Video upload failed: ${err.message}`
          : 'Video upload failed. Check bucket size limits and admin permissions.',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-[18px] bg-oat p-3.5 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-mono-label text-[12px] text-ink-2">
          <Film className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{label}</span>
        </span>
        <button
          type="button"
          disabled={busy}
          onClick={() => fileRef.current?.click()}
          className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full bg-espresso px-3 font-mono-label text-[11.5px] text-cream disabled:opacity-50"
        >
          <Upload className="h-3 w-3" aria-hidden="true" />
          <span>{busy ? 'Uploading…' : 'Upload MP4'}</span>
        </button>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <select
          aria-label={`${label} library`}
          value={videoLibrary.includes(value) ? value : ''}
          onChange={(e) => e.target.value && onChange(e.target.value)}
          className="h-[38px] rounded-[10px] border border-rule bg-cream px-2.5 text-[12.5px] text-espresso"
        >
          <option value="">Pick from /videos/ library…</option>
          {videoLibrary.map((v) => (
            <option key={v} value={v}>{v.replace('/videos/', '')}</option>
          ))}
        </select>
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="/videos/clip.mp4 or https://..."
          className="h-[38px] rounded-[10px] border border-rule bg-cream px-3 text-[12.5px] text-espresso"
        />
      </div>
      {value && (
        <video
          src={value}
          controls
          muted
          preload="metadata"
          className="h-36 w-full rounded-[10px] bg-espresso object-cover"
        />
      )}
      <input ref={fileRef} type="file" accept="video/mp4,video/webm" onChange={handleVideo} className="hidden" />
      {err && <p className="text-[12px] text-stamp-ink">{err}</p>}
    </div>
  );
}

/** 1. Completed Events & Documentary Chapters (with images, galleries & video reels!) */
export function CompletedEventsCmsPanel({
  cms,
  onChange,
}: {
  cms: SiteContent;
  onChange: (next: SiteContent) => void;
}) {
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const [subTab, setSubTab] = useState<'journey' | 'stories'>('journey');
  const [openStoryIdx, setOpenStoryIdx] = useState<number | null>(null);
  const [journeyQuery, setJourneyQuery] = useState('');
  const [storyQuery, setStoryQuery] = useState('');

  function updateJourney(idx: number, patch: Partial<JourneyChapter>) {
    const next = cms.journeyChapters.map((c, i) => (i === idx ? { ...c, ...patch } : c));
    onChange({ ...cms, journeyChapters: next });
  }

  function moveJourney(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= cms.journeyChapters.length) return;
    onChange({ ...cms, journeyChapters: moveListItem(cms.journeyChapters, idx, dir) });
    setOpenIdx(target);
  }

  function moveStory(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= cms.storyChapters.length) return;
    onChange({ ...cms, storyChapters: moveListItem(cms.storyChapters, idx, dir) });
    setOpenStoryIdx(target);
  }

  function addJourney() {
    const num = String(cms.journeyChapters.length + 1).padStart(2, '0');
    const created: JourneyChapter = {
      id: `ch-${Date.now()}`,
      num,
      month: 'BEYOND',
      date: 'New date 2027',
      title: 'New Completed Drive',
      tagline: 'One line summary of what happened.',
      story: 'Describe the event, volunteers involved, and what changed.',
      location: 'TCET Campus',
      partner: 'TCET-EWT',
      pageRef: 'Admin entry',
      epiphanyPage: 31,
      route: '/stories',
      bgColor: '#1E1510',
      accent: '#FF5A2A',
      layout: 'split-collage',
      highlights: ['Volunteer driven', 'Verified hours'],
      photos: [
        { src: '/images/hero-editorial.webp', alt: 'Event cover photo', caption: 'Cover photo' },
      ],
    };
    onChange({ ...cms, journeyChapters: [created, ...cms.journeyChapters] });
    setOpenIdx(0);
  }

  function updateStory(idx: number, patch: Partial<SiteContent['storyChapters'][number]>) {
    const next = cms.storyChapters.map((s, i) => (i === idx ? { ...s, ...patch } : s));
    onChange({ ...cms, storyChapters: next });
  }

  const filteredJourney = cms.journeyChapters
    .map((ch, idx) => ({ ch, idx }))
    .filter(({ ch }) => {
      const q = journeyQuery.trim().toLowerCase();
      if (!q) return true;
      return [ch.title, ch.num, ch.date, ch.month, ch.partner, ch.location, ch.tagline]
        .some((field) => field?.toLowerCase().includes(q));
    });

  const filteredStories = cms.storyChapters
    .map((s, idx) => ({ s, idx }))
    .filter(({ s }) => {
      const q = storyQuery.trim().toLowerCase();
      if (!q) return true;
      return [s.title, s.slug, s.chapterCode, s.date, s.location, s.category]
        .some((field) => field?.toLowerCase().includes(q));
    });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSubTab('journey')}
          className={cn(
            'min-h-[40px] rounded-full px-4 font-mono-label text-[13px]',
            subTab === 'journey' ? 'bg-espresso text-cream' : 'bg-oat text-espresso',
          )}
        >
          Work &amp; Events Journey ({cms.journeyChapters.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('stories')}
          className={cn(
            'min-h-[40px] rounded-full px-4 font-mono-label text-[13px]',
            subTab === 'stories' ? 'bg-espresso text-cream' : 'bg-oat text-espresso',
          )}
        >
          Story Detail Pages ({cms.storyChapters.length})
        </button>
      </div>

      {subTab === 'journey' && (
        <PanelCard
          title="Completed Events & Documentary Chapters"
          subtitle="Live on /programmes and /stories. Edit titles, dates, stories, galleries, colors, quotes, and MP4 video reels."
          action={
            <button
              type="button"
              onClick={addJourney}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-espresso px-5 font-mono-label text-[13px] text-cream"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add completed event</span>
            </button>
          }
        >
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <div className="relative min-w-[220px] flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-2" aria-hidden="true" />
              <input
                value={journeyQuery}
                onChange={(e) => setJourneyQuery(e.target.value)}
                placeholder="Search completed events by title, date, month, or partner…"
                className={cn(inputCls, '!pl-10')}
              />
            </div>
            {journeyQuery.trim() && (
              <button
                type="button"
                onClick={() => setJourneyQuery('')}
                className="font-mono-label text-[12px] text-espresso underline"
              >
                Clear search to reorder
              </button>
            )}
          </div>
          <div className="space-y-3">
            {filteredJourney.length === 0 && (
              <p className="rounded-[18px] bg-oat px-4 py-8 text-center text-[14px] text-ink-2">
                No completed events match &ldquo;{journeyQuery}&rdquo;.
              </p>
            )}
            {filteredJourney.map(({ ch, idx }) => (
              <div key={ch.id} className="rounded-[20px] bg-oat p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setOpenIdx(openIdx === idx ? null : idx)}
                    className="flex items-center gap-3 text-left"
                  >
                    <span className="h-12 w-16 shrink-0 overflow-hidden rounded-[8px] bg-cream">
                      {ch.photos[0]?.src && (
                        <img src={ch.photos[0].src} alt={ch.title} className="h-full w-full object-cover object-[50%_20%]" decoding="async" />
                      )}
                    </span>
                    <span>
                      <span className="block font-display text-[19px] text-espresso">
                        CH.{ch.num} · {ch.title}
                      </span>
                      <span className="font-mono-label text-[12px] text-ink-2">
                        {ch.date} · {ch.photos.length} photo(s){ch.reel?.src ? ' · 1 video reel' : ''}
                      </span>
                    </span>
                  </button>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      aria-label={`Move ${ch.title} up`}
                      title={journeyQuery.trim() ? 'Clear search to reorder' : 'Move up'}
                      disabled={idx === 0 || Boolean(journeyQuery.trim())}
                      onClick={() => moveJourney(idx, -1)}
                      className="rounded-full bg-cream p-2 disabled:opacity-35"
                    >
                      <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Move ${ch.title} down`}
                      title={journeyQuery.trim() ? 'Clear search to reorder' : 'Move down'}
                      disabled={idx === cms.journeyChapters.length - 1 || Boolean(journeyQuery.trim())}
                      onClick={() => moveJourney(idx, 1)}
                      className="rounded-full bg-cream p-2 disabled:opacity-35"
                    >
                      <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setOpenIdx(openIdx === idx ? null : idx)}
                      className="rounded-full bg-cream px-3.5 py-1.5 font-mono-label text-[12px]"
                    >
                      {openIdx === idx ? 'Close' : 'Edit'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          ...cms,
                          journeyChapters: cms.journeyChapters.filter((_, i) => i !== idx),
                        })
                      }
                      className="rounded-full bg-cream px-3 py-1.5 font-mono-label text-[12px] text-stamp-ink"
                    >
                      Delete
                    </button>
                  </div>
                </div>

                {openIdx === idx && (
                  <div className="mt-5 space-y-4 border-t border-rule pt-5">
                    <div className="grid gap-3 sm:grid-cols-3">
                      <LabeledField label="Title">
                        <input className={inputCls} value={ch.title} onChange={(e) => updateJourney(idx, { title: e.target.value })} />
                      </LabeledField>
                      <LabeledField label="Chapter #">
                        <input className={inputCls} value={ch.num} onChange={(e) => updateJourney(idx, { num: e.target.value })} />
                      </LabeledField>
                      <LabeledField label="Month tab">
                        <select className={inputCls} value={ch.month} onChange={(e) => updateJourney(idx, { month: e.target.value as JourneyChapter['month'] })}>
                          {(['JUL', 'AUG', 'SEP', 'OCT', 'BEYOND'] as const).map((m) => (
                            <option key={m} value={m}>{m}</option>
                          ))}
                        </select>
                      </LabeledField>
                      <LabeledField label="Display date">
                        <input className={inputCls} value={ch.date} onChange={(e) => updateJourney(idx, { date: e.target.value })} />
                      </LabeledField>
                      <LabeledField label="Location">
                        <input className={inputCls} value={ch.location} onChange={(e) => updateJourney(idx, { location: e.target.value })} />
                      </LabeledField>
                      <LabeledField label="Partner">
                        <input className={inputCls} value={ch.partner} onChange={(e) => updateJourney(idx, { partner: e.target.value })} />
                      </LabeledField>
                      <LabeledField label="Layout style">
                        <select className={inputCls} value={ch.layout} onChange={(e) => updateJourney(idx, { layout: e.target.value as JourneyLayoutVariant })}>
                          <option value="split-collage">Split collage</option>
                          <option value="gallery-spread">Gallery spread</option>
                          <option value="reel-left">Video reel left</option>
                          <option value="reel-right">Video reel right</option>
                        </select>
                      </LabeledField>
                      <LabeledField label="Room background hex">
                        <input className={inputCls} value={ch.bgColor} onChange={(e) => updateJourney(idx, { bgColor: e.target.value })} />
                      </LabeledField>
                      <LabeledField label="Accent hex">
                        <input className={inputCls} value={ch.accent} onChange={(e) => updateJourney(idx, { accent: e.target.value })} />
                      </LabeledField>
                    </div>

                    <LabeledField label="Tagline">
                      <input className={inputCls} value={ch.tagline} onChange={(e) => updateJourney(idx, { tagline: e.target.value })} />
                    </LabeledField>
                    <LabeledField label="Full story paragraph">
                      <textarea rows={3} className={textAreaCls} value={ch.story} onChange={(e) => updateJourney(idx, { story: e.target.value })} />
                    </LabeledField>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <LabeledField label="Highlights (comma separated)">
                        <input
                          className={inputCls}
                          value={ch.highlights.join(', ')}
                          onChange={(e) =>
                            updateJourney(idx, {
                              highlights: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                            })
                          }
                        />
                      </LabeledField>
                      <LabeledField label="Page citation / route">
                        <input className={inputCls} value={ch.pageRef} onChange={(e) => updateJourney(idx, { pageRef: e.target.value })} />
                      </LabeledField>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <LabeledField label="Pull quote text (optional)">
                        <input
                          className={inputCls}
                          value={ch.quote?.text ?? ''}
                          onChange={(e) =>
                            updateJourney(idx, {
                              quote: e.target.value ? { text: e.target.value, by: ch.quote?.by ?? 'Field log' } : undefined,
                            })
                          }
                        />
                      </LabeledField>
                      <LabeledField label="Quote attribution">
                        <input
                          className={inputCls}
                          value={ch.quote?.by ?? ''}
                          onChange={(e) =>
                            updateJourney(idx, {
                              quote: ch.quote?.text ? { text: ch.quote.text, by: e.target.value } : undefined,
                            })
                          }
                        />
                      </LabeledField>
                    </div>

                    {/* Video Reel */}
                    <div className="space-y-3 rounded-[18px] border border-rule bg-cream p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-mono-label text-[12px] uppercase text-espresso">MP4 Video Reel (optional)</p>
                        {ch.reel && (
                          <button
                            type="button"
                            onClick={() => updateJourney(idx, { reel: undefined })}
                            className="font-mono-label text-[12px] text-stamp-ink"
                          >
                            Remove video
                          </button>
                        )}
                      </div>
                      {ch.reel ? (
                        <div className="space-y-3">
                          <AdminVideoPicker
                            label="Video file"
                            value={ch.reel.src}
                            videoLibrary={cms.mediaVideos}
                            onChange={(src) => updateJourney(idx, { reel: { ...ch.reel!, src } })}
                          />
                          <div className="grid gap-3 sm:grid-cols-2">
                            <LabeledField label="Reel label">
                              <input className={inputCls} value={ch.reel.label} onChange={(e) => updateJourney(idx, { reel: { ...ch.reel!, label: e.target.value } })} />
                            </LabeledField>
                            <LabeledField label="Duration hint">
                              <input className={inputCls} value={ch.reel.durationHint ?? ''} onChange={(e) => updateJourney(idx, { reel: { ...ch.reel!, durationHint: e.target.value } })} />
                            </LabeledField>
                          </div>
                          <AdminImagePicker
                            label="Video poster image"
                            value={ch.reel.poster}
                            extraImages={cms.extraImages}
                            onChange={(poster) => updateJourney(idx, { reel: { ...ch.reel!, poster } })}
                          />
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            updateJourney(idx, {
                              reel: {
                                src: cms.mediaVideos[0] ?? '/videos/school-visit.mp4',
                                poster: ch.photos[0]?.src ?? '/images/hero-editorial.webp',
                                label: `${ch.title} reel`,
                                durationHint: 'Live loop',
                              },
                            })
                          }
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-oat px-4 font-mono-label text-[12px]"
                        >
                          <Film className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Attach MP4 reel</span>
                        </button>
                      )}
                    </div>

                    {/* Photos Gallery */}
                    <div className="space-y-3 rounded-[18px] border border-rule bg-cream p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-mono-label text-[12px] uppercase text-espresso">
                          Photos gallery ({ch.photos.length})
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            updateJourney(idx, {
                              photos: [...ch.photos, { src: '/images/hero-editorial.webp', alt: ch.title, caption: 'New photo' }],
                            })
                          }
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-full bg-espresso px-3.5 font-mono-label text-[12px] text-cream"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Add photo</span>
                        </button>
                      </div>
                      {ch.photos.map((photo, pIdx) => (
                        <div key={`${ch.id}-p-${pIdx}`} className="space-y-2 rounded-[14px] border border-rule p-3">
                          <div className="flex items-center justify-between">
                            <span className="font-mono-label text-[11.5px] text-ink-2">Photo #{pIdx + 1}</span>
                            <button
                              type="button"
                              onClick={() => updateJourney(idx, { photos: ch.photos.filter((_, j) => j !== pIdx) })}
                              className="font-mono-label text-[11.5px] text-stamp-ink"
                            >
                              Remove
                            </button>
                          </div>
                          <AdminImagePicker
                            label={`Photo #${pIdx + 1}`}
                            value={photo.src}
                            extraImages={cms.extraImages}
                            onChange={(src) =>
                              updateJourney(idx, {
                                photos: ch.photos.map((item, j) => (j === pIdx ? { ...item, src } : item)),
                              })
                            }
                          />
                          <div className="grid gap-2 sm:grid-cols-2">
                            <input
                              className={inputCls}
                              value={photo.caption ?? ''}
                              placeholder="Caption"
                              onChange={(e) =>
                                updateJourney(idx, {
                                  photos: ch.photos.map((item, j) => (j === pIdx ? { ...item, caption: e.target.value } : item)),
                                })
                              }
                            />
                            <input
                              className={inputCls}
                              value={photo.alt}
                              placeholder="Alt text (accessibility)"
                              onChange={(e) =>
                                updateJourney(idx, {
                                  photos: ch.photos.map((item, j) => (j === pIdx ? { ...item, alt: e.target.value } : item)),
                                })
                              }
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </PanelCard>
      )}

      {subTab === 'stories' && (
        <PanelCard
          title="Story Detail Monographs (/stories/:slug)"
          subtitle="Full-length problem, action, outcome, and photo records for individual story pages."
        >
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <div className="relative min-w-[220px] flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-2" aria-hidden="true" />
              <input
                value={storyQuery}
                onChange={(e) => setStoryQuery(e.target.value)}
                placeholder="Search story pages by title, slug, date, or location…"
                className={cn(inputCls, '!pl-10')}
              />
            </div>
            {storyQuery.trim() && (
              <button
                type="button"
                onClick={() => setStoryQuery('')}
                className="font-mono-label text-[12px] text-espresso underline"
              >
                Clear search to reorder
              </button>
            )}
          </div>
          <div className="space-y-3">
            {filteredStories.length === 0 && (
              <p className="rounded-[18px] bg-oat px-4 py-8 text-center text-[14px] text-ink-2">
                No story pages match &ldquo;{storyQuery}&rdquo;.
              </p>
            )}
            {filteredStories.map(({ s, idx }) => (
              <div key={s.slug} className="rounded-[20px] bg-oat p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-display text-[19px] text-espresso">{s.chapterCode} · {s.title}</p>
                    <p className="font-mono-label text-[12px] text-ink-2">/stories/{s.slug} · {s.date}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      aria-label={`Move ${s.title} story up`}
                      disabled={idx === 0 || Boolean(storyQuery.trim())}
                      onClick={() => moveStory(idx, -1)}
                      className="rounded-full bg-cream p-2 disabled:opacity-35"
                    >
                      <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Move ${s.title} story down`}
                      disabled={idx === cms.storyChapters.length - 1 || Boolean(storyQuery.trim())}
                      onClick={() => moveStory(idx, 1)}
                      className="rounded-full bg-cream p-2 disabled:opacity-35"
                    >
                      <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setOpenStoryIdx(openStoryIdx === idx ? null : idx)}
                      className="rounded-full bg-cream px-3.5 py-1.5 font-mono-label text-[12px]"
                    >
                      {openStoryIdx === idx ? 'Close' : 'Edit'}
                    </button>
                  </div>
                </div>
                {openStoryIdx === idx && (
                  <div className="mt-4 space-y-3 border-t border-rule pt-4">
                    <div className="grid gap-3 sm:grid-cols-3">
                      <LabeledField label="Title">
                        <input className={inputCls} value={s.title} onChange={(e) => updateStory(idx, { title: e.target.value })} />
                      </LabeledField>
                      <LabeledField label="Date">
                        <input className={inputCls} value={s.date} onChange={(e) => updateStory(idx, { date: e.target.value })} />
                      </LabeledField>
                      <LabeledField label="Location">
                        <input className={inputCls} value={s.location} onChange={(e) => updateStory(idx, { location: e.target.value })} />
                      </LabeledField>
                    </div>
                    <LabeledField label="Problem">
                      <textarea rows={2} className={textAreaCls} value={s.problem} onChange={(e) => updateStory(idx, { problem: e.target.value })} />
                    </LabeledField>
                    <LabeledField label="Action">
                      <textarea rows={2} className={textAreaCls} value={s.action} onChange={(e) => updateStory(idx, { action: e.target.value })} />
                    </LabeledField>
                    <LabeledField label="What changed">
                      <textarea rows={2} className={textAreaCls} value={s.changed} onChange={(e) => updateStory(idx, { changed: e.target.value })} />
                    </LabeledField>
                    <AdminImagePicker
                      label="Hero image"
                      value={s.heroImage}
                      extraImages={cms.extraImages}
                      onChange={(heroImage) => updateStory(idx, { heroImage })}
                    />
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      <LabeledField label="Chapter code">
                        <input className={inputCls} value={s.chapterCode} onChange={(e) => updateStory(idx, { chapterCode: e.target.value })} />
                      </LabeledField>
                      <LabeledField label="Category">
                        <input className={inputCls} value={s.category} onChange={(e) => updateStory(idx, { category: e.target.value as typeof s.category })} />
                      </LabeledField>
                      <LabeledField label="Field log partner">
                        <input className={inputCls} value={s.fieldLog.partner} onChange={(e) => updateStory(idx, { fieldLog: { ...s.fieldLog, partner: e.target.value } })} />
                      </LabeledField>
                      <LabeledField label="Field log record">
                        <input className={inputCls} value={s.fieldLog.record} onChange={(e) => updateStory(idx, { fieldLog: { ...s.fieldLog, record: e.target.value } })} />
                      </LabeledField>
                    </div>
                    <div className="space-y-3 rounded-[16px] border border-rule bg-cream p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-mono-label text-[12px] uppercase text-espresso">
                          Story gallery ({s.gallery.length})
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            updateStory(idx, {
                              gallery: [
                                ...s.gallery,
                                { src: '/images/hero-editorial.webp', alt: s.title, source: 'Admin upload' },
                              ],
                            })
                          }
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-full bg-espresso px-3.5 font-mono-label text-[12px] text-cream"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Add gallery photo</span>
                        </button>
                      </div>
                      {s.gallery.map((g, gIdx) => (
                        <div key={`${s.slug}-g-${gIdx}`} className="space-y-2 rounded-[12px] border border-rule p-3">
                          <div className="flex items-center justify-between">
                            <span className="font-mono-label text-[11.5px] text-ink-2">Gallery #{gIdx + 1}</span>
                            <button
                              type="button"
                              onClick={() => updateStory(idx, { gallery: s.gallery.filter((_, j) => j !== gIdx) })}
                              className="font-mono-label text-[11.5px] text-stamp-ink"
                            >
                              Remove
                            </button>
                          </div>
                          <AdminImagePicker
                            label={`Gallery photo #${gIdx + 1}`}
                            value={g.src}
                            extraImages={cms.extraImages}
                            onChange={(src) =>
                              updateStory(idx, {
                                gallery: s.gallery.map((item, j) => (j === gIdx ? { ...item, src } : item)),
                              })
                            }
                          />
                          <div className="grid gap-2 sm:grid-cols-2">
                            <input
                              className={inputCls}
                              value={g.alt}
                              placeholder="Alt text / caption"
                              onChange={(e) =>
                                updateStory(idx, {
                                  gallery: s.gallery.map((item, j) => (j === gIdx ? { ...item, alt: e.target.value } : item)),
                                })
                              }
                            />
                            <input
                              className={inputCls}
                              value={g.source}
                              placeholder="Source"
                              onChange={(e) =>
                                updateStory(idx, {
                                  gallery: s.gallery.map((item, j) => (j === gIdx ? { ...item, source: e.target.value } : item)),
                                })
                              }
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                    <label className="flex items-center gap-2 text-[13px] font-medium">
                      <input
                        type="checkbox"
                        checked={s.consentVerified}
                        onChange={(e) => updateStory(idx, { consentVerified: e.target.checked })}
                        className="h-4 w-4 accent-[#1F0B08]"
                      />
                      Photo consent verified (required to display hero/gallery publicly)
                    </label>
                  </div>
                )}
              </div>
            ))}
          </div>
        </PanelCard>
      )}
    </div>
  );
}

/** 2. Upcoming Events Manager (synced live across /member, /calendar, and /programmes!) */
export function UpcomingEventsCmsPanel({
  cms,
  onChange,
}: {
  cms: SiteContent;
  onChange: (next: SiteContent) => void;
}) {
  const [openIdx, setOpenIdx] = useState<number | null>(null);
  const [promotedNote, setPromotedNote] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  function updateEvt(idx: number, patch: Partial<UpcomingMemberEvent>) {
    const next = cms.upcomingEvents.map((e, i) => (i === idx ? { ...e, ...patch } : e));
    onChange({ ...cms, upcomingEvents: next });
  }

  function addEvt() {
    const code = String(cms.upcomingEvents.length + 1).padStart(2, '0');
    const created: UpcomingMemberEvent = {
      id: `up-${Date.now()}`,
      code,
      title: 'New Upcoming Drive',
      date: 'Date TBA',
      location: 'TCET Campus',
      category: 'Campus',
      hours: 4,
      color: '#ffb300',
      note: 'Details will be shared before the drive.',
      route: '/calendar',
      tentative: true,
    };
    onChange({ ...cms, upcomingEvents: [created, ...cms.upcomingEvents] });
    setQuery('');
    setOpenIdx(0);
  }

  function moveEvt(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= cms.upcomingEvents.length) return;
    onChange({ ...cms, upcomingEvents: moveListItem(cms.upcomingEvents, idx, dir) });
    setOpenIdx(target);
  }

  function duplicateEvt(evt: UpcomingMemberEvent) {
    const code = String(cms.upcomingEvents.length + 1).padStart(2, '0');
    const copy: UpcomingMemberEvent = {
      ...evt,
      id: `up-${Date.now()}-copy`,
      code,
      title: `${evt.title} (Copy)`,
    };
    onChange({ ...cms, upcomingEvents: [copy, ...cms.upcomingEvents] });
    setQuery('');
    setOpenIdx(0);
    setPromotedNote(`Duplicated "${evt.title}". Edit the date and details below.`);
  }

  function promoteToCompleted(evt: UpcomingMemberEvent) {
    const num = String(cms.journeyChapters.length + 1).padStart(2, '0');
    const completed: JourneyChapter = {
      id: `ch-from-${evt.id}`,
      num,
      month: 'BEYOND',
      date: evt.date,
      title: evt.title,
      tagline: evt.note || 'Completed drive promoted from upcoming calendar.',
      story: `${evt.title} took place at ${evt.location}. ${evt.note} Volunteers logged ${evt.hours} verified hours (${formatPts(hoursToAictePoints(evt.hours))} AICTE pts).`,
      location: evt.location,
      partner: 'TCET-EWT',
      pageRef: 'Admin entry · 2026-27',
      epiphanyPage: 31,
      route: evt.route || '/stories',
      bgColor: '#1E1510',
      accent: evt.color || '#FF5A2A',
      layout: 'split-collage',
      highlights: [`${evt.hours} verified hrs`, `${formatPts(hoursToAictePoints(evt.hours))} AICTE pts`, evt.category],
      photos: [{ src: '/images/hero-editorial.webp', alt: evt.title, caption: 'Add real drive photos in Completed Events tab' }],
    };
    onChange({
      ...cms,
      upcomingEvents: cms.upcomingEvents.filter((e) => e.id !== evt.id),
      journeyChapters: [...cms.journeyChapters, completed],
    });
    setOpenIdx(null);
    setPromotedNote(`Moved "${evt.title}" to Completed Events & Journey. Open Completed Events to attach real photos/video!`);
  }

  const filteredIndices = cms.upcomingEvents
    .map((evt, idx) => ({ evt, idx }))
    .filter(({ evt }) => {
      const q = query.trim().toLowerCase();
      if (!q) return true;
      return (
        evt.title.toLowerCase().includes(q) ||
        evt.date.toLowerCase().includes(q) ||
        evt.location.toLowerCase().includes(q) ||
        evt.category.toLowerCase().includes(q)
      );
    });

  return (
    <PanelCard
      title={`Upcoming Events (${cms.upcomingEvents.length})`}
      subtitle="Synced live to the Member Portal (/member), Calendar, and Work & Events. Auto-calculates AICTE pts (4 hrs = 1 pt)."
      action={
        <div className="flex flex-wrap items-center gap-2">
          <LivePageLink to="/calendar" label="Open /calendar" />
          <LivePageLink to="/member" label="Open /member" />
          <button
            type="button"
            onClick={addEvt}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-espresso px-5 font-mono-label text-[12.5px] text-cream"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add upcoming event</span>
          </button>
        </div>
      }
    >
      <div className="relative mb-4 max-w-md">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-2" aria-hidden="true" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search upcoming drives by title, date, or category…"
          className={cn(inputCls, '!pl-10')}
        />
      </div>
      {promotedNote && (
        <p role="status" className="mb-4 rounded-[14px] bg-sage-chip/25 px-4 py-2.5 text-[13.5px] font-medium text-espresso">
          {promotedNote}
        </p>
      )}
      <div className="space-y-3">
        {filteredIndices.length === 0 ? (
          <p className="rounded-[18px] bg-oat px-4 py-8 text-center text-[14px] text-ink-2">
            No upcoming events match “{query}”.
          </p>
        ) : (
          filteredIndices.map(({ evt, idx }) => (
          <div key={evt.id} className="rounded-[20px] bg-oat p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="h-9 w-9 shrink-0 rounded-full" style={{ backgroundColor: evt.color }} aria-hidden="true" />
                <div>
                  <p className="font-display text-[19px] text-espresso">{evt.title}</p>
                  <p className="font-mono-label text-[12px] text-ink-2">
                    {evt.date} · {evt.location} · {evt.hours}h = {formatPts(hoursToAictePoints(evt.hours))} pts
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => promoteToCompleted(evt)}
                  className="inline-flex items-center gap-1 rounded-full bg-sage-chip/30 px-3 py-1.5 font-mono-label text-[11.5px] text-espresso hover:bg-sage-chip/50"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Mark completed</span>
                </button>
                <button
                  type="button"
                  aria-label={`Duplicate ${evt.title}`}
                  onClick={() => duplicateEvt(evt)}
                  className="inline-flex items-center gap-1 rounded-full bg-cream px-3 py-1.5 font-mono-label text-[11.5px] text-espresso hover:bg-mustard/35"
                >
                  <Copy className="h-3 w-3" aria-hidden="true" />
                  <span>Duplicate</span>
                </button>
                <button
                  type="button"
                  aria-label={`Move ${evt.title} up`}
                  title={query.trim() ? 'Clear search to reorder' : 'Move up'}
                  disabled={idx === 0 || Boolean(query.trim())}
                  onClick={() => moveEvt(idx, -1)}
                  className="rounded-full bg-cream p-2 disabled:opacity-35"
                >
                  <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label={`Move ${evt.title} down`}
                  title={query.trim() ? 'Clear search to reorder' : 'Move down'}
                  disabled={idx === cms.upcomingEvents.length - 1 || Boolean(query.trim())}
                  onClick={() => moveEvt(idx, 1)}
                  className="rounded-full bg-cream p-2 disabled:opacity-35"
                >
                  <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setOpenIdx(openIdx === idx ? null : idx)}
                  className="rounded-full bg-cream px-3.5 py-1.5 font-mono-label text-[12px]"
                >
                  {openIdx === idx ? 'Close' : 'Edit'}
                </button>
                <button
                  type="button"
                  onClick={() => onChange({ ...cms, upcomingEvents: cms.upcomingEvents.filter((_, i) => i !== idx) })}
                  className="rounded-full bg-cream px-3 py-1.5 font-mono-label text-[12px] text-stamp-ink"
                >
                  Delete
                </button>
              </div>
            </div>
            {openIdx === idx && (
              <div className="mt-4 grid gap-3 border-t border-rule pt-4 sm:grid-cols-3">
                <LabeledField label="Title">
                  <input className={inputCls} value={evt.title} onChange={(e) => updateEvt(idx, { title: e.target.value })} />
                </LabeledField>
                <LabeledField label="Date & time">
                  <input className={inputCls} value={evt.date} onChange={(e) => updateEvt(idx, { date: e.target.value })} />
                </LabeledField>
                <LabeledField label="Location">
                  <input className={inputCls} value={evt.location} onChange={(e) => updateEvt(idx, { location: e.target.value })} />
                </LabeledField>
                <LabeledField label="Category">
                  <select className={inputCls} value={evt.category} onChange={(e) => updateEvt(idx, { category: e.target.value as UpcomingMemberEvent['category'] })}>
                    <option value="School visits">School visits</option>
                    <option value="Campus">Campus</option>
                    <option value="City & online">City &amp; online</option>
                  </select>
                </LabeledField>
                <LabeledField label="Estimated hours" hint={`Auto = +${formatPts(hoursToAictePoints(evt.hours))} AICTE pts`}>
                  <input type="number" step="0.5" min="0.5" className={inputCls} value={evt.hours} onChange={(e) => updateEvt(idx, { hours: Math.max(0.5, Number(e.target.value) || 1) })} />
                </LabeledField>
                <LabeledField label="Badge color hex">
                  <input className={inputCls} value={evt.color} onChange={(e) => updateEvt(idx, { color: e.target.value })} />
                </LabeledField>
                <div className="sm:col-span-3">
                  <LabeledField label="Description note">
                    <textarea rows={2} className={textAreaCls} value={evt.note} onChange={(e) => updateEvt(idx, { note: e.target.value })} />
                  </LabeledField>
                </div>
                <label className="flex items-center gap-2 text-[13px] font-medium sm:col-span-3">
                  <input type="checkbox" checked={Boolean(evt.tentative)} onChange={(e) => updateEvt(idx, { tentative: e.target.checked })} className="h-4 w-4 accent-[#1F0B08]" />
                  Show TENTATIVE badge
                </label>
              </div>
            )}
          </div>
        ))
        )}
      </div>
    </PanelCard>
  );
}

function ReorderButtons({
  idx,
  total,
  searching,
  label,
  onMove,
}: {
  idx: number;
  total: number;
  searching: boolean;
  label: string;
  onMove: (dir: -1 | 1) => void;
}) {
  return (
    <>
      <button
        type="button"
        aria-label={`Move ${label} up`}
        title={searching ? 'Clear search to reorder' : 'Move up'}
        disabled={searching || idx === 0}
        onClick={() => onMove(-1)}
        className="rounded-full bg-cream p-2 disabled:opacity-35"
      >
        <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
      <button
        type="button"
        aria-label={`Move ${label} down`}
        title={searching ? 'Clear search to reorder' : 'Move down'}
        disabled={searching || idx === total - 1}
        onClick={() => onMove(1)}
        className="rounded-full bg-cream p-2 disabled:opacity-35"
      >
        <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </>
  );
}

/** 3. Team Page Full CMS Editor */
export function TeamCmsPanel({
  cms,
  onChange,
}: {
  cms: SiteContent;
  onChange: (next: SiteContent) => void;
}) {
  const [section, setSection] = useState<'managers' | 'members' | 'domains' | 'faculty' | 'wc' | 'hero'>('managers');
  const [query, setQuery] = useState('');
  const [openKey, setOpenKey] = useState<string | null>(null);

  const updateTeam = (patch: Partial<SiteContent['team']>) =>
    onChange({ ...cms, team: { ...cms.team, ...patch } });

  function moveTeamList(
    key: 'managers' | 'members' | 'faculty' | 'contributors' | 'faqs',
    idx: number,
    dir: -1 | 1,
  ) {
    if (key === 'managers') updateTeam({ managers: moveListItem(cms.team.managers, idx, dir) });
    else if (key === 'members') updateTeam({ members: moveListItem(cms.team.members, idx, dir) });
    else if (key === 'faculty') updateTeam({ faculty: moveListItem(cms.team.faculty, idx, dir) });
    else if (key === 'contributors') updateTeam({ contributors: moveListItem(cms.team.contributors, idx, dir) });
    else updateTeam({ faqs: moveListItem(cms.team.faqs, idx, dir) });
  }

  const q = query.trim().toLowerCase();
  const matches = (...fields: Array<string | undefined>) =>
    !q || fields.some((f) => (f ?? '').toLowerCase().includes(q));

  const managers = cms.team.managers.map((m, idx) => ({ item: m, idx })).filter(({ item }) => matches(item.name, item.role, item.number));
  const members = cms.team.members.map((m, idx) => ({ item: m, idx })).filter(({ item }) => matches(item.name, item.role, item.number, item.deskLabel));
  const domains = cms.team.domains.map((d, idx) => ({ item: d, idx })).filter(({ item }) => matches(item.name, item.shortLabel, item.tagline, item.head.name, item.deputyHead?.name));
  const faculty = cms.team.faculty.map((f, idx) => ({ item: f, idx })).filter(({ item }) => matches(item.fullName, item.role));
  const contributors = cms.team.contributors.map((c, idx) => ({ item: c, idx })).filter(({ item }) => matches(item.name, item.division, item.work));
  const faqs = cms.team.faqs.map((f, idx) => ({ item: f, idx })).filter(({ item }) => matches(item.q, item.a));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {([
          ['managers', `Core Managers (${cms.team.managers.length})`],
          ['members', `Core Members (${cms.team.members.length})`],
          ['domains', `Domains (${cms.team.domains.length})`],
          ['faculty', `Faculty (${cms.team.faculty.length})`],
          ['wc', `Working Committee & FAQ`],
          ['hero', 'Hero & Group Photo'],
        ] as const).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => {
              setSection(k);
              setQuery('');
              setOpenKey(null);
            }}
            className={cn(
              'min-h-[40px] rounded-full px-4 font-mono-label text-[12.5px]',
              section === k ? 'bg-espresso text-cream' : 'bg-oat text-espresso',
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {section !== 'hero' && (
        <div className="flex flex-wrap items-center gap-3 rounded-[20px] bg-cream px-4 py-3">
          <div className="relative min-w-[220px] flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-2" aria-hidden="true" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                section === 'managers'
                  ? 'Search core managers by name or role…'
                  : section === 'members'
                    ? 'Search core members by name, role, or desk…'
                    : section === 'faculty'
                      ? 'Search faculty by name or role…'
                      : 'Search working committee or FAQs…'
              }
              className={cn(inputCls, '!pl-10')}
            />
          </div>
          {query.trim() && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="font-mono-label text-[12px] text-espresso underline"
            >
              Clear search to reorder
            </button>
          )}
        </div>
      )}

      {section === 'hero' && (
        <PanelCard
          title="Team page hero & group photo"
          action={<LivePageLink to="/team" label="Open /team" />}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <LabeledField label="Eyebrow">
              <input className={inputCls} value={cms.team.heroEyebrow} onChange={(e) => updateTeam({ heroEyebrow: e.target.value })} />
            </LabeledField>
            <LabeledField label="Highlight phrase (coral italic)">
              <input className={inputCls} value={cms.team.heroHighlight} onChange={(e) => updateTeam({ heroHighlight: e.target.value })} />
            </LabeledField>
            <div className="sm:col-span-2">
              <LabeledField label="Headline opening">
                <input className={inputCls} value={cms.team.heroLead} onChange={(e) => updateTeam({ heroLead: e.target.value })} />
              </LabeledField>
            </div>
            <div className="sm:col-span-2">
              <LabeledField label="Headline trailing">
                <input className={inputCls} value={cms.team.heroTrailing} onChange={(e) => updateTeam({ heroTrailing: e.target.value })} />
              </LabeledField>
            </div>
          </div>
          <div className="mt-4 space-y-3">
            <AdminImagePicker
              label="Panoramic chapter & faculty group photo"
              value={cms.team.huddleImage}
              extraImages={cms.extraImages}
              onChange={(huddleImage) => updateTeam({ huddleImage })}
            />
            <LabeledField label="Group photo alt text">
              <input className={inputCls} value={cms.team.huddleAlt} onChange={(e) => updateTeam({ huddleAlt: e.target.value })} />
            </LabeledField>
          </div>
        </PanelCard>
      )}

      {section === 'domains' && (
        <PanelCard
          title={`Chapter Domains (${cms.team.domains.length})`}
          subtitle="Edit every 3D domain card, staircase team photo, Head/Deputy Head portraits, bios, and event links on /team#domains."
          action={<LivePageLink to="/team#domains" label="Open /team#domains" />}
        >
          <div className="space-y-4">
            {domains.map(({ item: d, idx }) => (
              <div key={d.id} className="space-y-3 rounded-[20px] bg-oat p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button type="button" onClick={() => setOpenKey(openKey === d.id ? null : d.id)} className="flex items-center gap-3 text-left">
                    <span className="h-11 w-16 shrink-0 overflow-hidden rounded-[8px] bg-cream">
                      <img src={d.teamPhoto} alt={d.name} className="h-full w-full object-cover object-[50%_25%]" decoding="async" />
                    </span>
                    <span>
                      <span className="block font-display text-[20px] text-espresso">{d.number} · {d.name}</span>
                      <span className="font-mono-label text-[12px] text-ink-2">{d.head.name}{d.deputyHead ? ` & ${d.deputyHead.name}` : ''}</span>
                    </span>
                  </button>
                  <button type="button" onClick={() => setOpenKey(openKey === d.id ? null : d.id)} className="rounded-full bg-cream px-3.5 py-1.5 font-mono-label text-[12px]">
                    {openKey === d.id ? 'Close' : 'Edit'}
                  </button>
                </div>
                {openKey === d.id && (
                  <div className="space-y-4 border-t border-rule pt-4">
                    <div className="grid gap-3 sm:grid-cols-3">
                      <LabeledField label="Domain name">
                        <input className={inputCls} value={d.name} onChange={(e) => updateTeam({ domains: cms.team.domains.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)) })} />
                      </LabeledField>
                      <LabeledField label="Short tab label">
                        <input className={inputCls} value={d.shortLabel} onChange={(e) => updateTeam({ domains: cms.team.domains.map((x, i) => (i === idx ? { ...x, shortLabel: e.target.value } : x)) })} />
                      </LabeledField>
                      <LabeledField label="Card tone">
                        <select className={inputCls} value={d.tone} onChange={(e) => updateTeam({ domains: cms.team.domains.map((x, i) => (i === idx ? { ...x, tone: e.target.value as DomainProfile['tone'] } : x)) })}>
                          <option value="orange">Orange</option>
                          <option value="black">Black</option>
                          <option value="cream">Cream</option>
                        </select>
                      </LabeledField>
                      <LabeledField label="Outline background word">
                        <input className={inputCls} value={d.bgCode} onChange={(e) => updateTeam({ domains: cms.team.domains.map((x, i) => (i === idx ? { ...x, bgCode: e.target.value } : x)) })} />
                      </LabeledField>
                      <LabeledField label="Tagline">
                        <input className={inputCls} value={d.tagline} onChange={(e) => updateTeam({ domains: cms.team.domains.map((x, i) => (i === idx ? { ...x, tagline: e.target.value } : x)) })} />
                      </LabeledField>
                      <LabeledField label="Tags (comma separated)">
                        <input className={inputCls} value={d.tags.join(', ')} onChange={(e) => updateTeam({ domains: cms.team.domains.map((x, i) => (i === idx ? { ...x, tags: e.target.value.split(',').map((t) => t.trim()).filter(Boolean) } : x)) })} />
                      </LabeledField>
                    </div>
                    <LabeledField label="Description">
                      <textarea rows={2} className={textAreaCls} value={d.description} onChange={(e) => updateTeam({ domains: cms.team.domains.map((x, i) => (i === idx ? { ...x, description: e.target.value } : x)) })} />
                    </LabeledField>
                    <AdminImagePicker
                      label={`${d.name} group photo`}
                      value={d.teamPhoto}
                      extraImages={cms.extraImages}
                      onChange={(teamPhoto) => updateTeam({ domains: cms.team.domains.map((x, i) => (i === idx ? { ...x, teamPhoto } : x)) })}
                    />
                    <div className="grid gap-3 sm:grid-cols-2">
                      <LabeledField label="Photo caption">
                        <input className={inputCls} value={d.teamPhotoCaption} onChange={(e) => updateTeam({ domains: cms.team.domains.map((x, i) => (i === idx ? { ...x, teamPhotoCaption: e.target.value } : x)) })} />
                      </LabeledField>
                      <LabeledField label="Photo alt text">
                        <input className={inputCls} value={d.teamPhotoAlt} onChange={(e) => updateTeam({ domains: cms.team.domains.map((x, i) => (i === idx ? { ...x, teamPhotoAlt: e.target.value } : x)) })} />
                      </LabeledField>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-2 rounded-[14px] border border-rule bg-cream p-3">
                        <p className="font-mono-label text-[11.5px] uppercase text-ink-2">Domain Head</p>
                        <input className={inputCls} value={d.head.name} placeholder="Name" onChange={(e) => updateTeam({ domains: cms.team.domains.map((x, i) => (i === idx ? { ...x, head: { ...x.head, name: e.target.value } } : x)) })} />
                        <input className={inputCls} value={d.head.role} placeholder="Role" onChange={(e) => updateTeam({ domains: cms.team.domains.map((x, i) => (i === idx ? { ...x, head: { ...x.head, role: e.target.value } } : x)) })} />
                        <AdminImagePicker
                          label="Head portrait"
                          value={d.head.image}
                          extraImages={cms.extraImages}
                          onChange={(image) => updateTeam({ domains: cms.team.domains.map((x, i) => (i === idx ? { ...x, head: { ...x.head, image } } : x)) })}
                        />
                      </div>
                      {d.deputyHead && (
                        <div className="space-y-2 rounded-[14px] border border-rule bg-cream p-3">
                          <p className="font-mono-label text-[11.5px] uppercase text-ink-2">Deputy Head</p>
                          <input className={inputCls} value={d.deputyHead.name} placeholder="Name" onChange={(e) => updateTeam({ domains: cms.team.domains.map((x, i) => (i === idx && x.deputyHead ? { ...x, deputyHead: { ...x.deputyHead, name: e.target.value } } : x)) })} />
                          <input className={inputCls} value={d.deputyHead.role} placeholder="Role" onChange={(e) => updateTeam({ domains: cms.team.domains.map((x, i) => (i === idx && x.deputyHead ? { ...x, deputyHead: { ...x.deputyHead, role: e.target.value } } : x)) })} />
                          <AdminImagePicker
                            label="Deputy portrait"
                            value={d.deputyHead.image}
                            extraImages={cms.extraImages}
                            onChange={(image) => updateTeam({ domains: cms.team.domains.map((x, i) => (i === idx && x.deputyHead ? { ...x, deputyHead: { ...x.deputyHead, image } } : x)) })}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </PanelCard>
      )}

      {section === 'managers' && (
        <PanelCard
          title="Core Managers"
          subtitle="Edit roles, quotes, portraits, Instagram links, and card tones on /team."
          action={
            <button
              type="button"
              onClick={() => {
                const next: CoreManagerProfile = {
                  slug: `mgr-${Date.now()}`,
                  number: String(cms.team.managers.length + 1).padStart(2, '0'),
                  name: 'New Manager',
                  role: 'Role title',
                  scheduleMeta: 'Vol. 2026-27',
                  summary: 'Short bio.',
                  povQuote: 'Quote.',
                  povSource: 'Epiphany 8.1',
                  povPage: 42,
                  source: 'Admin entry',
                  instagramUrl: 'https://www.instagram.com/tcet_ewt/',
                  epiphanyPage: 42,
                  image: '/images/hero-editorial.webp',
                  tags: ['Core'],
                  tone: 'cream',
                };
                updateTeam({ managers: [...cms.team.managers, next] });
                setQuery('');
                setOpenKey(next.slug);
              }}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-espresso px-4 font-mono-label text-[12.5px] text-cream"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add manager</span>
            </button>
          }
        >
          <div className="space-y-4">
            {managers.length === 0 && (
              <p className="rounded-[18px] bg-oat px-4 py-8 text-center text-[14px] text-ink-2">No managers match &ldquo;{query}&rdquo;.</p>
            )}
            {managers.map(({ item: m, idx }) => (
              <div key={m.slug} className="space-y-3 rounded-[20px] bg-oat p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button type="button" onClick={() => setOpenKey(openKey === m.slug ? null : m.slug)} className="flex items-center gap-3 text-left">
                    <span className="h-11 w-11 shrink-0 overflow-hidden rounded-[8px] bg-cream">
                      <img src={m.image} alt={m.name} className="h-full w-full object-cover object-[50%_20%]" decoding="async" />
                    </span>
                    <span>
                      <span className="block font-display text-[20px] text-espresso">{m.number} · {m.name}</span>
                      <span className="font-mono-label text-[12px] text-ink-2">{m.role}</span>
                    </span>
                  </button>
                  <div className="flex items-center gap-1.5">
                    <ReorderButtons idx={idx} total={cms.team.managers.length} searching={Boolean(q)} label={m.name} onMove={(dir) => moveTeamList('managers', idx, dir)} />
                    <button type="button" onClick={() => setOpenKey(openKey === m.slug ? null : m.slug)} className="rounded-full bg-cream px-3.5 py-1.5 font-mono-label text-[12px]">
                      {openKey === m.slug ? 'Close' : 'Edit'}
                    </button>
                    <button
                      type="button"
                      onClick={() => updateTeam({ managers: cms.team.managers.filter((_, i) => i !== idx) })}
                      className="rounded-full bg-cream px-3 py-1.5 font-mono-label text-[12px] text-stamp-ink"
                    >
                      Remove
                    </button>
                  </div>
                </div>
                {openKey === m.slug && (
                <div className="space-y-3 border-t border-rule pt-4">
                <div className="grid gap-3 sm:grid-cols-3">
                  <LabeledField label="Name">
                    <input className={inputCls} value={m.name} onChange={(e) => updateTeam({ managers: cms.team.managers.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)) })} />
                  </LabeledField>
                  <LabeledField label="Role">
                    <input className={inputCls} value={m.role} onChange={(e) => updateTeam({ managers: cms.team.managers.map((x, i) => (i === idx ? { ...x, role: e.target.value } : x)) })} />
                  </LabeledField>
                  <LabeledField label="Card tone">
                    <select className={inputCls} value={m.tone} onChange={(e) => updateTeam({ managers: cms.team.managers.map((x, i) => (i === idx ? { ...x, tone: e.target.value as CoreManagerProfile['tone'] } : x)) })}>
                      <option value="orange">Orange</option>
                      <option value="black">Black</option>
                      <option value="cream">Cream</option>
                    </select>
                  </LabeledField>
                  <LabeledField label="Instagram URL">
                    <input className={inputCls} value={m.instagramUrl} onChange={(e) => updateTeam({ managers: cms.team.managers.map((x, i) => (i === idx ? { ...x, instagramUrl: e.target.value } : x)) })} />
                  </LabeledField>
                  <LabeledField label="Tags (comma separated)">
                    <input className={inputCls} value={m.tags.join(', ')} onChange={(e) => updateTeam({ managers: cms.team.managers.map((x, i) => (i === idx ? { ...x, tags: e.target.value.split(',').map((t) => t.trim()).filter(Boolean) } : x)) })} />
                  </LabeledField>
                  <LabeledField label="Desk meta">
                    <input className={inputCls} value={m.scheduleMeta} onChange={(e) => updateTeam({ managers: cms.team.managers.map((x, i) => (i === idx ? { ...x, scheduleMeta: e.target.value } : x)) })} />
                  </LabeledField>
                </div>
                <LabeledField label="Summary">
                  <textarea rows={2} className={textAreaCls} value={m.summary} onChange={(e) => updateTeam({ managers: cms.team.managers.map((x, i) => (i === idx ? { ...x, summary: e.target.value } : x)) })} />
                </LabeledField>
                <LabeledField label="Quote">
                  <textarea rows={2} className={textAreaCls} value={m.povQuote} onChange={(e) => updateTeam({ managers: cms.team.managers.map((x, i) => (i === idx ? { ...x, povQuote: e.target.value } : x)) })} />
                </LabeledField>
                <AdminImagePicker
                  label="Portrait photo"
                  value={m.image}
                  extraImages={cms.extraImages}
                  onChange={(image) => updateTeam({ managers: cms.team.managers.map((x, i) => (i === idx ? { ...x, image } : x)) })}
                />
                </div>
                )}
              </div>
            ))}
          </div>
        </PanelCard>
      )}

      {section === 'members' && (
        <PanelCard
          title="Core Members (3D Ribbon)"
          subtitle="All core leads shown on the horizontal 3D carousel on /team."
          action={
            <button
              type="button"
              onClick={() => {
                const next: CoreMemberProfile = {
                  slug: `lead-${Date.now()}`,
                  number: String(cms.team.members.length + 1).padStart(2, '0'),
                  bgCode: 'CORE',
                  name: 'New Core Member',
                  role: 'Lead role',
                  deskLabel: 'Desk',
                  summary: 'Short bio.',
                  source: 'Admin entry',
                  instagramUrl: 'https://www.instagram.com/tcet_ewt/',
                  image: '/images/hero-editorial.webp',
                  photoTone: 'charcoal',
                };
                updateTeam({ members: [...cms.team.members, next] });
                setQuery('');
                setOpenKey(next.slug);
              }}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-espresso px-4 font-mono-label text-[12.5px] text-cream"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add core member</span>
            </button>
          }
        >
          <div className="space-y-4">
            {members.length === 0 && (
              <p className="rounded-[18px] bg-oat px-4 py-8 text-center text-[14px] text-ink-2">No core members match &ldquo;{query}&rdquo;.</p>
            )}
            {members.map(({ item: m, idx }) => (
              <div key={m.slug} className="space-y-3 rounded-[20px] bg-oat p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button type="button" onClick={() => setOpenKey(openKey === m.slug ? null : m.slug)} className="flex items-center gap-3 text-left">
                    <span className="h-11 w-11 shrink-0 overflow-hidden rounded-[8px] bg-cream">
                      <img src={m.image} alt={m.name} className="h-full w-full object-cover object-[50%_20%]" decoding="async" />
                    </span>
                    <span>
                      <span className="block font-display text-[20px] text-espresso">{m.number} · {m.name}</span>
                      <span className="font-mono-label text-[12px] text-ink-2">{m.role}</span>
                    </span>
                  </button>
                  <div className="flex items-center gap-1.5">
                    <ReorderButtons idx={idx} total={cms.team.members.length} searching={Boolean(q)} label={m.name} onMove={(dir) => moveTeamList('members', idx, dir)} />
                    <button type="button" onClick={() => setOpenKey(openKey === m.slug ? null : m.slug)} className="rounded-full bg-cream px-3.5 py-1.5 font-mono-label text-[12px]">
                      {openKey === m.slug ? 'Close' : 'Edit'}
                    </button>
                    <button type="button" onClick={() => updateTeam({ members: cms.team.members.filter((_, i) => i !== idx) })} className="rounded-full bg-cream px-3 py-1.5 font-mono-label text-[12px] text-stamp-ink">
                      Remove
                    </button>
                  </div>
                </div>
                {openKey === m.slug && (
                <div className="space-y-3 border-t border-rule pt-4">
                <div className="grid gap-3 sm:grid-cols-3">
                  <LabeledField label="Name">
                    <input className={inputCls} value={m.name} onChange={(e) => updateTeam({ members: cms.team.members.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)) })} />
                  </LabeledField>
                  <LabeledField label="Role">
                    <input className={inputCls} value={m.role} onChange={(e) => updateTeam({ members: cms.team.members.map((x, i) => (i === idx ? { ...x, role: e.target.value } : x)) })} />
                  </LabeledField>
                  <LabeledField label="Background word">
                    <input className={inputCls} value={m.bgCode} onChange={(e) => updateTeam({ members: cms.team.members.map((x, i) => (i === idx ? { ...x, bgCode: e.target.value } : x)) })} />
                  </LabeledField>
                  <LabeledField label="Desk label">
                    <input className={inputCls} value={m.deskLabel} onChange={(e) => updateTeam({ members: cms.team.members.map((x, i) => (i === idx ? { ...x, deskLabel: e.target.value } : x)) })} />
                  </LabeledField>
                  <LabeledField label="Instagram URL">
                    <input className={inputCls} value={m.instagramUrl} onChange={(e) => updateTeam({ members: cms.team.members.map((x, i) => (i === idx ? { ...x, instagramUrl: e.target.value } : x)) })} />
                  </LabeledField>
                  <LabeledField label="Photo tone">
                    <select className={inputCls} value={m.photoTone} onChange={(e) => updateTeam({ members: cms.team.members.map((x, i) => (i === idx ? { ...x, photoTone: e.target.value as CoreMemberProfile['photoTone'] } : x)) })}>
                      <option value="charcoal">Charcoal</option>
                      <option value="slate">Slate</option>
                      <option value="cream">Cream</option>
                      <option value="orange">Orange</option>
                    </select>
                  </LabeledField>
                </div>
                <LabeledField label="Summary">
                  <input className={inputCls} value={m.summary} onChange={(e) => updateTeam({ members: cms.team.members.map((x, i) => (i === idx ? { ...x, summary: e.target.value } : x)) })} />
                </LabeledField>
                <AdminImagePicker
                  label="Portrait photo"
                  value={m.image}
                  extraImages={cms.extraImages}
                  onChange={(image) => updateTeam({ members: cms.team.members.map((x, i) => (i === idx ? { ...x, image } : x)) })}
                />
                </div>
                )}
              </div>
            ))}
          </div>
        </PanelCard>
      )}

      {section === 'faculty' && (
        <PanelCard
          title="Faculty Mentors"
          action={
            <button
              type="button"
              onClick={() => {
                const next: FacultyProfile = {
                  slug: `fac-${Date.now()}`,
                  firstName: 'First',
                  lastName: 'Last',
                  fullName: 'Dr. New Mentor',
                  role: 'Programme Officer',
                  quote: 'Quote.',
                  source: 'Admin entry',
                  epiphanyPage: 48,
                  image: null,
                  monogram: 'NM',
                  offsetClass: '',
                };
                updateTeam({ faculty: [...cms.team.faculty, next] });
                setQuery('');
                setOpenKey(next.slug);
              }}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-espresso px-4 font-mono-label text-[12.5px] text-cream"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add faculty</span>
            </button>
          }
        >
          <div className="space-y-4">
            {faculty.length === 0 && (
              <p className="rounded-[18px] bg-oat px-4 py-8 text-center text-[14px] text-ink-2">No faculty match &ldquo;{query}&rdquo;.</p>
            )}
            {faculty.map(({ item: f, idx }) => (
              <div key={f.slug} className="space-y-3 rounded-[20px] bg-oat p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button type="button" onClick={() => setOpenKey(openKey === f.slug ? null : f.slug)} className="text-left">
                    <span className="block font-display text-[20px] text-espresso">{f.fullName}</span>
                    <span className="font-mono-label text-[12px] text-ink-2">{f.role}</span>
                  </button>
                  <div className="flex items-center gap-1.5">
                    <ReorderButtons idx={idx} total={cms.team.faculty.length} searching={Boolean(q)} label={f.fullName} onMove={(dir) => moveTeamList('faculty', idx, dir)} />
                    <button type="button" onClick={() => setOpenKey(openKey === f.slug ? null : f.slug)} className="rounded-full bg-cream px-3.5 py-1.5 font-mono-label text-[12px]">
                      {openKey === f.slug ? 'Close' : 'Edit'}
                    </button>
                    <button type="button" onClick={() => updateTeam({ faculty: cms.team.faculty.filter((_, i) => i !== idx) })} className="rounded-full bg-cream px-3 py-1.5 font-mono-label text-[12px] text-stamp-ink">
                      Remove
                    </button>
                  </div>
                </div>
                {openKey === f.slug && (
                <div className="space-y-3 border-t border-rule pt-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <LabeledField label="Full name">
                    <input className={inputCls} value={f.fullName} onChange={(e) => updateTeam({ faculty: cms.team.faculty.map((x, i) => (i === idx ? { ...x, fullName: e.target.value } : x)) })} />
                  </LabeledField>
                  <LabeledField label="Role / title">
                    <input className={inputCls} value={f.role} onChange={(e) => updateTeam({ faculty: cms.team.faculty.map((x, i) => (i === idx ? { ...x, role: e.target.value } : x)) })} />
                  </LabeledField>
                </div>
                <LabeledField label="Quote">
                  <textarea rows={2} className={textAreaCls} value={f.quote} onChange={(e) => updateTeam({ faculty: cms.team.faculty.map((x, i) => (i === idx ? { ...x, quote: e.target.value } : x)) })} />
                </LabeledField>
                <AdminImagePicker
                  label="Faculty portrait"
                  value={f.image}
                  extraImages={cms.extraImages}
                  onChange={(image) => updateTeam({ faculty: cms.team.faculty.map((x, i) => (i === idx ? { ...x, image } : x)) })}
                />
                </div>
                )}
              </div>
            ))}
          </div>
        </PanelCard>
      )}

      {section === 'wc' && (
        <div className="space-y-6">
          <PanelCard
            title={`Editorial Board (${cms.team.editors.length})`}
            subtitle="Portrait cards shown inside the Working Committee section on /team."
            action={
              <button
                type="button"
                onClick={() => {
                  const next: WorkingEditorProfile = {
                    name: 'New Editor',
                    role: 'Editorial',
                    source: 'Admin entry',
                    epiphanyPage: 46,
                    image: '/images/hero-editorial.webp',
                    alt: 'Editorial member portrait',
                  };
                  updateTeam({ editors: [...cms.team.editors, next] });
                }}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-full bg-espresso px-4 font-mono-label text-[12px] text-cream"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add editor</span>
              </button>
            }
          >
            <div className="space-y-3">
              {cms.team.editors.map((ed, idx) => (
                <div key={`${ed.name}-${idx}`} className="space-y-2 rounded-[16px] bg-oat p-3.5">
                  <div className="grid gap-2 sm:grid-cols-3">
                    <input className={inputCls} value={ed.name} placeholder="Name" onChange={(e) => updateTeam({ editors: cms.team.editors.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)) })} />
                    <input className={inputCls} value={ed.role} placeholder="Role" onChange={(e) => updateTeam({ editors: cms.team.editors.map((x, i) => (i === idx ? { ...x, role: e.target.value } : x)) })} />
                    <div className="flex items-center gap-2">
                      <input className={inputCls} value={ed.source} placeholder="Source" onChange={(e) => updateTeam({ editors: cms.team.editors.map((x, i) => (i === idx ? { ...x, source: e.target.value } : x)) })} />
                      <button type="button" aria-label={`Remove editor ${ed.name}`} onClick={() => updateTeam({ editors: cms.team.editors.filter((_, i) => i !== idx) })} className="rounded-full bg-cream p-2 text-stamp-ink">
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                  <AdminImagePicker
                    label={`${ed.name} portrait`}
                    value={ed.image}
                    extraImages={cms.extraImages}
                    onChange={(image) => updateTeam({ editors: cms.team.editors.map((x, i) => (i === idx ? { ...x, image } : x)) })}
                  />
                </div>
              ))}
            </div>
          </PanelCard>

          <PanelCard
            title={`Working Committee Tracks (${cms.team.tracks.length})`}
          >
            <div className="space-y-2">
              {cms.team.tracks.map((tr, idx) => (
                <div key={`${tr.code}-${idx}`} className="grid gap-2 rounded-[14px] bg-oat p-3 sm:grid-cols-12">
                  <input className={cn(inputCls, 'sm:col-span-2')} value={tr.code} onChange={(e) => updateTeam({ tracks: cms.team.tracks.map((x, i) => (i === idx ? { ...x, code: e.target.value } : x)) })} />
                  <input className={cn(inputCls, 'sm:col-span-4')} value={tr.title} onChange={(e) => updateTeam({ tracks: cms.team.tracks.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x)) })} />
                  <input className={cn(inputCls, 'sm:col-span-6')} value={tr.detail} onChange={(e) => updateTeam({ tracks: cms.team.tracks.map((x, i) => (i === idx ? { ...x, detail: e.target.value } : x)) })} />
                </div>
              ))}
            </div>
          </PanelCard>

          <PanelCard
            title={`Chapter Promises (${cms.team.promises.length})`}
          >
            <div className="space-y-2">
              {cms.team.promises.map((pr, idx) => (
                <div key={idx} className="grid gap-2 rounded-[14px] bg-oat p-3 sm:grid-cols-12">
                  <input className={cn(inputCls, 'sm:col-span-4')} value={pr.headline} onChange={(e) => updateTeam({ promises: cms.team.promises.map((x, i) => (i === idx ? { ...x, headline: e.target.value } : x)) })} />
                  <input className={cn(inputCls, 'sm:col-span-8')} value={pr.detail} onChange={(e) => updateTeam({ promises: cms.team.promises.map((x, i) => (i === idx ? { ...x, detail: e.target.value } : x)) })} />
                </div>
              ))}
            </div>
          </PanelCard>

          <PanelCard
            title={`Working Committee Contributors (${cms.team.contributors.length})`}
            action={
              <button
                type="button"
                onClick={() => {
                  const next: WorkingContributor = {
                    name: 'New Contributor',
                    division: 'IT-A',
                    work: 'Contribution title',
                    kind: 'Article',
                    page: 1,
                  };
                  setQuery('');
                  updateTeam({ contributors: [next, ...cms.team.contributors] });
                }}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-full bg-espresso px-4 font-mono-label text-[12px] text-cream"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add contributor</span>
              </button>
            }
          >
            <div className="space-y-2">
              {contributors.length === 0 && (
                <p className="rounded-[14px] bg-oat px-4 py-6 text-center text-[13px] text-ink-2">No contributors match &ldquo;{query}&rdquo;.</p>
              )}
              {contributors.map(({ item: c, idx }) => (
                <div key={`${c.name}-${idx}`} className="grid gap-2 rounded-[14px] bg-oat p-3 sm:grid-cols-12">
                  <input aria-label={`Contributor ${idx + 1} name`} className={cn(inputCls, 'sm:col-span-3')} value={c.name} onChange={(e) => updateTeam({ contributors: cms.team.contributors.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)) })} />
                  <input aria-label={`Contributor ${idx + 1} division`} className={cn(inputCls, 'sm:col-span-2')} value={c.division} onChange={(e) => updateTeam({ contributors: cms.team.contributors.map((x, i) => (i === idx ? { ...x, division: e.target.value } : x)) })} />
                  <input aria-label={`Contributor ${idx + 1} work`} className={cn(inputCls, 'sm:col-span-4')} value={c.work} onChange={(e) => updateTeam({ contributors: cms.team.contributors.map((x, i) => (i === idx ? { ...x, work: e.target.value } : x)) })} />
                  <div className="flex items-center justify-end gap-1.5 sm:col-span-3">
                    <ReorderButtons idx={idx} total={cms.team.contributors.length} searching={Boolean(q)} label={c.name} onMove={(dir) => moveTeamList('contributors', idx, dir)} />
                    <button type="button" aria-label={`Remove contributor ${c.name}`} onClick={() => updateTeam({ contributors: cms.team.contributors.filter((_, i) => i !== idx) })} className="rounded-full bg-cream p-2 text-stamp-ink">
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </PanelCard>

          <PanelCard
            title={`Volunteer FAQs (${cms.team.faqs.length})`}
            action={
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  updateTeam({ faqs: [...cms.team.faqs, { q: 'New question?', a: 'Answer.' }] });
                }}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-full bg-espresso px-4 font-mono-label text-[12px] text-cream"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add FAQ</span>
              </button>
            }
          >
            <div className="space-y-3">
              {faqs.length === 0 && (
                <p className="rounded-[16px] bg-oat px-4 py-6 text-center text-[13px] text-ink-2">No FAQs match &ldquo;{query}&rdquo;.</p>
              )}
              {faqs.map(({ item: faq, idx }) => (
                <div key={idx} className="space-y-2 rounded-[16px] bg-oat p-3.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <input aria-label={`FAQ question`} className={cn(inputCls, 'flex-1 min-w-[200px]')} value={faq.q} onChange={(e) => updateTeam({ faqs: cms.team.faqs.map((x, i) => (i === idx ? { ...x, q: e.target.value } : x)) })} />
                    <ReorderButtons idx={idx} total={cms.team.faqs.length} searching={Boolean(q)} label={`FAQ ${idx + 1}`} onMove={(dir) => moveTeamList('faqs', idx, dir)} />
                    <button type="button" aria-label={`Remove FAQ ${idx + 1}`} onClick={() => updateTeam({ faqs: cms.team.faqs.filter((_, i) => i !== idx) })} className="rounded-[12px] bg-cream p-2.5 text-stamp-ink">
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                  <textarea rows={2} aria-label={`FAQ answer`} className={textAreaCls} value={faq.a} onChange={(e) => updateTeam({ faqs: cms.team.faqs.map((x, i) => (i === idx ? { ...x, a: e.target.value } : x)) })} />
                </div>
              ))}
            </div>
          </PanelCard>
        </div>
      )}
    </div>
  );
}

/** 4. All Pages Copy Editor (Home, WorkHub, About, Contact, Join) */
export function PagesCmsPanel({
  cms,
  onChange,
}: {
  cms: SiteContent;
  onChange: (next: SiteContent) => void;
}) {
  const wh = cms.pages.workHub;
  return (
    <div className="space-y-6">
      <PanelCard
        title="Work & Events Page (/programmes)"
        action={<LivePageLink to="/programmes" label="Open /programmes" />}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledField label="Prologue eyebrow">
            <input className={inputCls} value={wh.prologueEyebrow} onChange={(e) => onChange({ ...cms, pages: { ...cms.pages, workHub: { ...wh, prologueEyebrow: e.target.value } } })} />
          </LabeledField>
          <LabeledField label="Prologue accent line (italic)">
            <input className={inputCls} value={wh.prologueAccent} onChange={(e) => onChange({ ...cms, pages: { ...cms.pages, workHub: { ...wh, prologueAccent: e.target.value } } })} />
          </LabeledField>
          <LabeledField label="Prologue line 1">
            <input className={inputCls} value={wh.prologueLine1} onChange={(e) => onChange({ ...cms, pages: { ...cms.pages, workHub: { ...wh, prologueLine1: e.target.value } } })} />
          </LabeledField>
          <LabeledField label="Prologue line 2">
            <input className={inputCls} value={wh.prologueLine2} onChange={(e) => onChange({ ...cms, pages: { ...cms.pages, workHub: { ...wh, prologueLine2: e.target.value } } })} />
          </LabeledField>
          <div className="sm:col-span-2">
            <LabeledField label="Prologue subtitle">
              <textarea rows={2} className={textAreaCls} value={wh.prologueSub} onChange={(e) => onChange({ ...cms, pages: { ...cms.pages, workHub: { ...wh, prologueSub: e.target.value } } })} />
            </LabeledField>
          </div>
          <LabeledField label="Top marquee ribbon words (comma separated)">
            <input
              className={inputCls}
              value={wh.ribbonTop.join(', ')}
              onChange={(e) =>
                onChange({ ...cms, pages: { ...cms.pages, workHub: { ...wh, ribbonTop: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) } } })
              }
            />
          </LabeledField>
          <LabeledField label="Bottom marquee ribbon words (comma separated)">
            <input
              className={inputCls}
              value={wh.ribbonBottom.join(', ')}
              onChange={(e) =>
                onChange({ ...cms, pages: { ...cms.pages, workHub: { ...wh, ribbonBottom: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) } } })
              }
            />
          </LabeledField>
          <LabeledField label="Recurring section heading">
            <input className={inputCls} value={wh.recurringHeading} onChange={(e) => onChange({ ...cms, pages: { ...cms.pages, workHub: { ...wh, recurringHeading: e.target.value } } })} />
          </LabeledField>
          <LabeledField label="Recurring gold accent line">
            <input className={inputCls} value={wh.recurringSub} onChange={(e) => onChange({ ...cms, pages: { ...cms.pages, workHub: { ...wh, recurringSub: e.target.value } } })} />
          </LabeledField>
        </div>
        <div className="mt-4 space-y-2 border-t border-rule pt-4">
          <p className="font-mono-label text-[12px] uppercase text-ink-2">Big achievement strips</p>
          {wh.achievements.map((ach, idx) => (
            <div key={idx} className="grid gap-2 sm:grid-cols-3">
              <input className={inputCls} value={ach.value} placeholder="Value" onChange={(e) => onChange({ ...cms, pages: { ...cms.pages, workHub: { ...wh, achievements: wh.achievements.map((x, i) => (i === idx ? { ...x, value: e.target.value } : x)) } } })} />
              <input className={inputCls} value={ach.label} placeholder="Label" onChange={(e) => onChange({ ...cms, pages: { ...cms.pages, workHub: { ...wh, achievements: wh.achievements.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x)) } } })} />
              <input className={inputCls} value={ach.detail} placeholder="Detail" onChange={(e) => onChange({ ...cms, pages: { ...cms.pages, workHub: { ...wh, achievements: wh.achievements.map((x, i) => (i === idx ? { ...x, detail: e.target.value } : x)) } } })} />
            </div>
          ))}
        </div>
      </PanelCard>

      <PanelCard
        title="Home Page (/)"
        subtitle="Headline, subtitle, and hero buttons shown above the fold."
        action={<LivePageLink to="/" label="Open /" />}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledField label="Home eyebrow">
            <input className={inputCls} value={cms.pages.home.eyebrow} onChange={(e) => onChange({ ...cms, pages: { ...cms.pages, home: { ...cms.pages.home, eyebrow: e.target.value } } })} />
          </LabeledField>
          <LabeledField label="Home headline">
            <input className={inputCls} value={cms.pages.home.headline} onChange={(e) => onChange({ ...cms, pages: { ...cms.pages, home: { ...cms.pages.home, headline: e.target.value } } })} />
          </LabeledField>
          <LabeledField label="Home subtitle">
            <input className={inputCls} value={cms.pages.home.subtitle} onChange={(e) => onChange({ ...cms, pages: { ...cms.pages, home: { ...cms.pages.home, subtitle: e.target.value } } })} />
          </LabeledField>
          <LabeledField label="Primary CTA button">
            <input className={inputCls} value={cms.pages.home.primaryCta} onChange={(e) => onChange({ ...cms, pages: { ...cms.pages, home: { ...cms.pages.home, primaryCta: e.target.value } } })} />
          </LabeledField>
          <LabeledField label="Secondary CTA button">
            <input className={inputCls} value={cms.pages.home.secondaryCta} onChange={(e) => onChange({ ...cms, pages: { ...cms.pages, home: { ...cms.pages.home, secondaryCta: e.target.value } } })} />
          </LabeledField>
        </div>
      </PanelCard>

      <PanelCard
        title="All Page Hero & Feature Images"
        subtitle="Swap every hero, banner, programme card, gallery photo, and launch reel across Home, About, Team, Join, Member Portal, WorkHub, and Epiphany."
      >
        <div className="grid gap-3 lg:grid-cols-2">
          <AdminImagePicker label="About hero banner (/about)" value={cms.pageImages.aboutHero} extraImages={cms.extraImages} onChange={(aboutHero) => onChange({ ...cms, pageImages: { ...cms.pageImages, aboutHero } })} />
          <AdminImagePicker label="Join page visual (/join)" value={cms.pageImages.joinVisual} extraImages={cms.extraImages} onChange={(joinVisual) => onChange({ ...cms, pageImages: { ...cms.pageImages, joinVisual } })} />
          <AdminImagePicker label="Member portal banner (/member)" value={cms.pageImages.memberBanner} extraImages={cms.extraImages} onChange={(memberBanner) => onChange({ ...cms, pageImages: { ...cms.pageImages, memberBanner } })} />
          <AdminImagePicker label="WorkHub finale photo (/programmes)" value={cms.pageImages.workHubFinale} extraImages={cms.extraImages} onChange={(workHubFinale) => onChange({ ...cms, pageImages: { ...cms.pageImages, workHubFinale } })} />
          <AdminImagePicker label="Working Committee cohort (/team)" value={cms.pageImages.teamWorkingCommitteeCohort} extraImages={cms.extraImages} onChange={(teamWorkingCommitteeCohort) => onChange({ ...cms, pageImages: { ...cms.pageImages, teamWorkingCommitteeCohort } })} />
          <AdminImagePicker label="Core Managers group photo" value={cms.pageImages.teamCoreManagersBanner} extraImages={cms.extraImages} onChange={(teamCoreManagersBanner) => onChange({ ...cms, pageImages: { ...cms.pageImages, teamCoreManagersBanner } })} />
          <AdminImagePicker label="Home focus: Weekend schools" value={cms.pageImages.homeFocusSchool} extraImages={cms.extraImages} onChange={(homeFocusSchool) => onChange({ ...cms, pageImages: { ...cms.pageImages, homeFocusSchool } })} />
          <AdminImagePicker label="Home focus: Writing & print" value={cms.pageImages.homeFocusPrint} extraImages={cms.extraImages} onChange={(homeFocusPrint) => onChange({ ...cms, pageImages: { ...cms.pageImages, homeFocusPrint } })} />
          <AdminImagePicker label="Home focus: Art & livelihoods" value={cms.pageImages.homeFocusArt} extraImages={cms.extraImages} onChange={(homeFocusArt) => onChange({ ...cms, pageImages: { ...cms.pageImages, homeFocusArt } })} />
          <AdminImagePicker label="Home focus: City & campus" value={cms.pageImages.homeFocusCity} extraImages={cms.extraImages} onChange={(homeFocusCity) => onChange({ ...cms, pageImages: { ...cms.pageImages, homeFocusCity } })} />
          <AdminImagePicker label="Epiphany launch poster (/epiphany)" value={cms.pageImages.epiphanyLaunchPoster} extraImages={cms.extraImages} onChange={(epiphanyLaunchPoster) => onChange({ ...cms, pageImages: { ...cms.pageImages, epiphanyLaunchPoster } })} />
          <AdminVideoPicker label="Epiphany launch video (/epiphany)" value={cms.pageImages.epiphanyLaunchVideo} videoLibrary={cms.mediaVideos} onChange={(epiphanyLaunchVideo) => onChange({ ...cms, pageImages: { ...cms.pageImages, epiphanyLaunchVideo } })} />
        </div>
        <div className="mt-5 space-y-3 border-t border-rule pt-4">
          <p className="font-mono-label text-[12px] uppercase text-ink-2">Team page 4-photo strip (/team)</p>
          <div className="grid gap-3 lg:grid-cols-2">
            {cms.pageImages.teamGallery.map((shot, idx) => (
              <div key={`tg-${idx}`} className="space-y-2 rounded-[14px] border border-rule bg-oat/60 p-3">
                <input
                  className={inputCls}
                  value={shot.label}
                  placeholder="Label"
                  onChange={(e) =>
                    onChange({
                      ...cms,
                      pageImages: {
                        ...cms.pageImages,
                        teamGallery: cms.pageImages.teamGallery.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x)),
                      },
                    })
                  }
                />
                <AdminImagePicker
                  label={`Strip photo #${idx + 1}`}
                  value={shot.src}
                  extraImages={cms.extraImages}
                  onChange={(src) =>
                    onChange({
                      ...cms,
                      pageImages: {
                        ...cms.pageImages,
                        teamGallery: cms.pageImages.teamGallery.map((x, i) => (i === idx ? { ...x, src } : x)),
                      },
                    })
                  }
                />
              </div>
            ))}
          </div>
        </div>
      </PanelCard>

      <div className="grid gap-6 lg:grid-cols-3">
        <PanelCard title="About (/about)" action={<LivePageLink to="/about" label="Open" />}>
          <div className="space-y-3">
            <LabeledField label="Eyebrow">
              <input className={inputCls} value={cms.pages.about.eyebrow} onChange={(e) => onChange({ ...cms, pages: { ...cms.pages, about: { ...cms.pages.about, eyebrow: e.target.value } } })} />
            </LabeledField>
            <LabeledField label="Headline">
              <input className={inputCls} value={cms.pages.about.headline} onChange={(e) => onChange({ ...cms, pages: { ...cms.pages, about: { ...cms.pages.about, headline: e.target.value } } })} />
            </LabeledField>
            <LabeledField label="Lead paragraph">
              <textarea rows={3} className={textAreaCls} value={cms.pages.about.lead} onChange={(e) => onChange({ ...cms, pages: { ...cms.pages, about: { ...cms.pages.about, lead: e.target.value } } })} />
            </LabeledField>
            <LabeledField label="Source note">
              <input className={inputCls} value={cms.pages.about.storyNote} onChange={(e) => onChange({ ...cms, pages: { ...cms.pages, about: { ...cms.pages.about, storyNote: e.target.value } } })} />
            </LabeledField>
          </div>
        </PanelCard>

        <PanelCard title="Contact (/contact)" action={<LivePageLink to="/contact" label="Open" />}>
          <div className="space-y-3">
            <LabeledField label="Eyebrow">
              <input className={inputCls} value={cms.pages.contact.eyebrow} onChange={(e) => onChange({ ...cms, pages: { ...cms.pages, contact: { ...cms.pages.contact, eyebrow: e.target.value } } })} />
            </LabeledField>
            <LabeledField label="Headline">
              <input className={inputCls} value={cms.pages.contact.headline} onChange={(e) => onChange({ ...cms, pages: { ...cms.pages, contact: { ...cms.pages.contact, headline: e.target.value } } })} />
            </LabeledField>
            <LabeledField label="Lead text">
              <textarea rows={2} className={textAreaCls} value={cms.pages.contact.lead} onChange={(e) => onChange({ ...cms, pages: { ...cms.pages, contact: { ...cms.pages.contact, lead: e.target.value } } })} />
            </LabeledField>
            <LabeledField label="Office hours">
              <input className={inputCls} value={cms.pages.contact.officeHours} onChange={(e) => onChange({ ...cms, pages: { ...cms.pages, contact: { ...cms.pages.contact, officeHours: e.target.value } } })} />
            </LabeledField>
          </div>
        </PanelCard>

        <PanelCard title="Join (/join)" action={<LivePageLink to="/join" label="Open" />}>
          <div className="space-y-3">
            <LabeledField label="Eyebrow">
              <input className={inputCls} value={cms.pages.join.eyebrow} onChange={(e) => onChange({ ...cms, pages: { ...cms.pages, join: { ...cms.pages.join, eyebrow: e.target.value } } })} />
            </LabeledField>
            <LabeledField label="Headline">
              <input className={inputCls} value={cms.pages.join.headline} onChange={(e) => onChange({ ...cms, pages: { ...cms.pages, join: { ...cms.pages.join, headline: e.target.value } } })} />
            </LabeledField>
            <LabeledField label="Lead text">
              <textarea rows={2} className={textAreaCls} value={cms.pages.join.lead} onChange={(e) => onChange({ ...cms, pages: { ...cms.pages, join: { ...cms.pages.join, lead: e.target.value } } })} />
            </LabeledField>
            <LabeledField label="Checklist badges (one per line)">
              <textarea
                rows={3}
                className={textAreaCls}
                value={cms.pages.join.checklist.join('\n')}
                onChange={(e) =>
                  onChange({
                    ...cms,
                    pages: {
                      ...cms.pages,
                      join: {
                        ...cms.pages.join,
                        checklist: e.target.value.split('\n').map((s) => s.trim()).filter(Boolean),
                      },
                    },
                  })
                }
              />
            </LabeledField>
          </div>
        </PanelCard>
      </div>
    </div>
  );
}

/** 5. Media Library + Draft/Publish, Version History Rollback & JSON Backup */
export function MediaAndPublishPanel({
  cms,
  onChange,
  hasDraft,
  revisions = [],
  onPublish,
  onDiscard,
  onRollback,
}: {
  cms: SiteContent;
  onChange: (next: SiteContent) => void;
  hasDraft?: boolean;
  revisions?: CmsRevision[];
  onPublish?: (note?: string) => Promise<{ ok: true; remoteSynced: boolean; remoteError?: string }>;
  onDiscard?: () => void;
  onRollback?: (revisionId: string) => Promise<{ ok: true; remoteSynced: boolean } | { ok: false; error: string }>;
}) {
  const [newVideoUrl, setNewVideoUrl] = useState('');
  const [newImageUrl, setNewImageUrl] = useState('');
  const [releaseNote, setReleaseNote] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const importRef = useRef<HTMLInputElement>(null);

  const pendingDraft = hasDraft ?? hasLocalCmsDraft();

  async function handlePublishLive() {
    setBusy(true);
    setMsg(null);
    const res = onPublish
      ? await onPublish(releaseNote)
      : await publishDraftSiteContent(releaseNote, cms);
    setBusy(false);
    setReleaseNote('');
    if (res.remoteSynced) {
      setMsg('Published live to Supabase! Every visitor will now see your updates (previous version saved for rollback).');
    } else if (res.remoteError) {
      setMsg(`Published locally with rollback snapshot, but Supabase sync failed: ${res.remoteError}`);
    } else {
      setMsg('Published locally & saved previous version for rollback. Connect Supabase env vars to publish globally across all devices.');
    }
  }

  function handleDiscardDraft() {
    if (onDiscard) {
      onDiscard();
    } else {
      onChange(discardCmsDraft());
    }
    setMsg('Draft discarded. Editor now matches the live published site.');
  }

  async function handleRollback(rev: CmsRevision) {
    if (!onRollback) return;
    setBusy(true);
    setMsg(null);
    const res = await onRollback(rev.id);
    setBusy(false);
    if (res.ok) {
      setMsg(
        res.remoteSynced
          ? `Rolled back live site to "${rev.note}" and synced to Supabase.`
          : `Rolled back live site locally to "${rev.note}". Previous state was also saved so rollback is reversible.`,
      );
    } else {
      setMsg(res.error);
    }
  }

  function handleDownloadCms() {
    const blob = new Blob([JSON.stringify(cms, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'site-content.json';
    a.click();
    URL.revokeObjectURL(url);
    setMsg('Downloaded site-content.json. Place it in public/data/site-content.json and redeploy to bake edits into static hosting.');
  }

  function handleImportFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    file.text().then((raw) => {
      const res = mergeSiteContentFromJson(raw);
      if (res.ok) {
        onChange(res.content);
        setMsg('Imported site-content.json into your Draft. Click "Publish changes" when ready.');
      } else {
        setMsg(`Import failed: ${res.error}`);
      }
    });
  }

  return (
    <div className="space-y-6">
      <PanelCard
        title="Draft, Publish & Backup"
        subtitle={
          isSupabaseConfigured
            ? 'Every text edit and uploaded image/video auto-syncs live to Supabase across all phones automatically. Click Save live snapshot anytime to archive a rollback checkpoint.'
            : 'Edits auto-save as a Draft first. Click Publish changes to apply to the live site and save a rollback snapshot (connect Supabase for multi-device publishing).'
        }
        action={
          <span
            className={cn(
              'inline-flex rounded-full px-3.5 py-1 font-mono-label text-[12px] font-semibold',
              pendingDraft ? 'bg-mustard text-espresso' : 'bg-sage-chip/35 text-espresso',
            )}
          >
            {pendingDraft ? 'Unpublished draft' : 'Live & published'}
          </span>
        }
      >
        <div className="mb-4 max-w-xl">
          <LabeledField label="Release note (optional)" hint="Saved in version history so you can identify this snapshot later.">
            <input
              className={inputCls}
              value={releaseNote}
              onChange={(e) => setReleaseNote(e.target.value)}
              placeholder="e.g., Added Trishool 2.0 photos & updated team"
            />
          </LabeledField>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={handlePublishLive}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-coral px-6 font-mono-label text-[13px] font-semibold text-espresso disabled:opacity-45"
          >
            <CloudUpload className="h-4 w-4" aria-hidden="true" />
            <span>{busy ? 'Publishing…' : isSupabaseConfigured ? 'Publish live to Supabase' : 'Publish changes'}</span>
          </button>
          {pendingDraft && (
            <button
              type="button"
              disabled={busy}
              onClick={handleDiscardDraft}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-espresso/30 px-5 font-mono-label text-[13px] text-espresso hover:bg-oat"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Discard draft</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleDownloadCms}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-espresso px-6 font-mono-label text-[13px] text-cream"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Download site-content.json</span>
          </button>
          <button
            type="button"
            onClick={() => importRef.current?.click()}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-oat px-5 font-mono-label text-[13px] text-espresso"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>Import JSON backup</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onChange(resetSiteContent());
              setMsg('Restored factory default site content.');
            }}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-rule px-5 font-mono-label text-[13px] text-stamp-ink"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Reset to defaults</span>
          </button>
          <input ref={importRef} type="file" accept="application/json" onChange={handleImportFile} className="hidden" />
        </div>
        {msg && <p role="status" className="mt-4 rounded-[14px] bg-mustard/25 px-4 py-3 text-[14px]">{msg}</p>}
      </PanelCard>

      <PanelCard
        title={`Version history & rollback (${revisions.length})`}
        subtitle="Up to 10 previous published snapshots are kept automatically. Restoring any version is reversible."
      >
        {revisions.length === 0 ? (
          <p className="rounded-[16px] bg-oat px-4 py-4 text-[14px] text-ink-2">
            No rollback snapshots yet. Each time you click <strong>Publish changes</strong>, the previous live version is archived here automatically.
          </p>
        ) : (
          <ul className="space-y-2.5">
            {revisions.map((rev, idx) => (
              <li
                key={rev.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-rule bg-oat/70 px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="flex items-center gap-2 text-[14px] font-semibold text-espresso">
                    <History className="h-4 w-4 shrink-0 text-brass-ink" aria-hidden="true" />
                    <span className="truncate">{rev.note}</span>
                    {idx === 0 && (
                      <span className="rounded-full bg-mustard/40 px-2 py-0.5 font-mono-label text-[11px] text-espresso">
                        Most recent
                      </span>
                    )}
                  </p>
                  <p className="mt-0.5 font-mono-label text-[11.5px] text-ink-2">
                    {new Date(rev.publishedAt).toLocaleString()} · {rev.content.upcomingEvents.length} upcoming · {rev.content.storyChapters.length} stories · {rev.content.team.managers.length + rev.content.team.members.length} core
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busy || !onRollback}
                  onClick={() => handleRollback(rev)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-espresso px-4 font-mono-label text-[12px] text-cream hover:bg-espresso/90 disabled:opacity-45"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Restore</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </PanelCard>

      <PanelCard title="Video & Extra Image Library">
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-3">
            <p className="font-mono-label text-[12px] uppercase text-ink-2">Videos ({cms.mediaVideos.length})</p>
            <div className="flex gap-2">
              <input
                className={inputCls}
                value={newVideoUrl}
                onChange={(e) => setNewVideoUrl(e.target.value)}
                placeholder="/videos/new-reel.mp4 or https://..."
              />
              <button
                type="button"
                onClick={() => {
                  if (!newVideoUrl.trim()) return;
                  onChange({ ...cms, mediaVideos: Array.from(new Set([...cms.mediaVideos, newVideoUrl.trim()])) });
                  setNewVideoUrl('');
                }}
                className="shrink-0 rounded-full bg-espresso px-4 font-mono-label text-[12px] text-cream"
              >
                Add
              </button>
            </div>
            <div className="space-y-1.5">
              {cms.mediaVideos.map((v) => (
                <div key={v} className="flex items-center justify-between gap-2 rounded-[10px] bg-oat px-3 py-2 text-[12.5px] font-mono">
                  <span className="truncate">{v}</span>
                  <button type="button" onClick={() => onChange({ ...cms, mediaVideos: cms.mediaVideos.filter((x) => x !== v) })} className="text-stamp-ink">
                    Remove
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <p className="font-mono-label text-[12px] uppercase text-ink-2">Custom image URLs ({cms.extraImages.length})</p>
            <div className="flex gap-2">
              <input
                className={inputCls}
                value={newImageUrl}
                onChange={(e) => setNewImageUrl(e.target.value)}
                placeholder="https://... or /images/drive/..."
              />
              <button
                type="button"
                onClick={() => {
                  if (!newImageUrl.trim()) return;
                  onChange({ ...cms, extraImages: Array.from(new Set([...cms.extraImages, newImageUrl.trim()])) });
                  setNewImageUrl('');
                }}
                className="shrink-0 rounded-full bg-espresso px-4 font-mono-label text-[12px] text-cream"
              >
                Add
              </button>
            </div>
            <div className="space-y-1.5">
              {cms.extraImages.map((img) => (
                <div key={img} className="flex items-center justify-between gap-2 rounded-[10px] bg-oat px-3 py-2 text-[12.5px] font-mono">
                  <span className="truncate">{img}</span>
                  <button type="button" onClick={() => onChange({ ...cms, extraImages: cms.extraImages.filter((x) => x !== img) })} className="text-stamp-ink">
                    Remove
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </PanelCard>
    </div>
  );
}
