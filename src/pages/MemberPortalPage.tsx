import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import {
  ArrowUpRight,
  Check,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { BookLogo } from '@/components/BookLogo';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useLocalStorageState } from '@/hooks/useLocalStorageState';
import { useSiteContent } from '@/lib/cms-store';
import {
  CORRECTIONS_UPDATED_EVENT,
  loadCorrectionRequests,
  submitCorrectionRequest,
  type CorrectionRequest,
} from '@/lib/corrections';
import { isSupabaseConfigured } from '@/lib/supabase';
import {
  AICTE_TARGET_POINTS,
  DLLE_GRACE_MARKS,
  DLLE_TARGET_HOURS,
  HOURS_PER_AICTE_POINT,
  MEMBER_SESSION_KEY,
  ROADMAP_LANES,
  ROSTER_BROADCAST_CHANNEL,
  ROSTER_UPDATED_EVENT,
  TUNNEL_PHOTOS,
  authenticateMember,
  changeMemberPassword,
  formatPts,
  hoursToAictePoints,
  isSameMemberSnapshot,
  loadMemberRoster,
  logoutMemberFromSupabase,
  refreshMemberFromSupabase,
  resolveActiveMember,
  subscribeMemberUpdatesRemote,
  type MemberProfile,
  type UpcomingMemberEvent,
} from '@/data/memberPortal';
import type { LocalRsvp } from '@/types/snapshot';
import { cn } from '@/lib/utils';

const MEMBER_STORAGE_KEY = MEMBER_SESSION_KEY;
const RSVP_STORAGE_KEY = 'ewt_calendar_rsvps_v1';

const NAV_TILES = [
  { num: '01', label: 'Roadmap', target: 'opening', bg: '#3d84f7' },
  { num: '02', label: 'Hours', target: 'hours', bg: '#ffb300' },
  { num: '03', label: 'Events', target: 'events', bg: '#ff5b37' },
  { num: '04', label: 'Activity', target: 'log', bg: '#22c35d' },
] as const;

const EVENT_FILTERS = ['All', 'School visits', 'Campus', 'City & online'] as const;
type EventFilter = (typeof EVENT_FILTERS)[number];

function getMemberRolePoster(member: MemberProfile): {
  topLine: string;
  bottomLine: string;
  tierCode: string;
  bandBg: string;
  bandText: string;
  bottomColor: string;
  badgeText: string;
} {
  const roleType = member.roleType ?? 'Member';
  const rawPos = (member.position ?? '').trim();
  const cleanPos = rawPos
    ? rawPos
        .replace(/\bhead\b/gi, 'Head')
        .replace(/\bmanager\b/gi, 'Manager')
        .replace(/\bsponsorship\b/gi, 'Sponsorship')
        .replace(/\bDy\s+(?!\.)/g, 'Dy. ')
        .replace(/\s*\/\s*/g, ' & ')
    : '';

  if (roleType === 'Core') {
    return {
      topLine: cleanPos && cleanPos.toLowerCase() !== 'core' ? cleanPos : 'Core Team',
      bottomLine: 'CORE · 2026-27',
      tierCode: 'CORE',
      bandBg: '#ffb300',
      bandText: '#0e0e10',
      bottomColor: '#b45309',
      badgeText: cleanPos ? `${cleanPos} · Core` : 'Core',
    };
  }
  if (roleType === 'Working Committee') {
    const shortCommittee = cleanPos
      .replace(/\s*committee\s*$/i, '')
      .trim();
    return {
      topLine: shortCommittee || 'Working',
      bottomLine: 'WORKING COMMITTEE',
      tierCode: 'WC',
      bandBg: '#1d4ed8',
      bandText: '#ffffff',
      bottomColor: '#2563eb',
      badgeText: cleanPos ? `${cleanPos} · Working Committee` : 'Working Committee',
    };
  }
  return {
    topLine: 'MEMBER',
    bottomLine: 'EWT · 2026-27',
    tierCode: 'MEM',
    bandBg: '#22c35d',
    bandText: '#0e0e10',
    bottomColor: '#15803d',
    badgeText: 'Member',
  };
}

/** Crisp Merge-style square block grid animating sequentially with ONE IntersectionObserver instead of 120. */
function SquareProgressGrid({
  totalCells,
  filledCells,
  colsClass,
  label,
}: {
  totalCells: number;
  filledCells: number;
  colsClass: string;
  label: string;
}) {
  const reduced = Boolean(useReducedMotion());
  const gridRef = useRef<HTMLDivElement>(null);
  const [revealed, setRevealed] = useState(reduced);
  const clampedFilled = Math.max(0, Math.min(totalCells, Math.round(filledCells)));

  useEffect(() => {
    if (reduced) {
      setRevealed(true);
      return;
    }
    const el = gridRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setRevealed(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setRevealed(true);
          io.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reduced]);

  return (
    <div
      ref={gridRef}
      role="img"
      aria-label={`${label}: ${clampedFilled} of ${totalCells} blocks completed`}
      className={cn('grid gap-1.5', colsClass)}
    >
      {Array.from({ length: totalCells }).map((_, idx) => {
        const isFilled = idx < clampedFilled;
        return (
          <span
            key={idx}
            style={
              reduced
                ? undefined
                : {
                    transitionDelay: revealed ? `${Math.min(idx * 10, 520)}ms` : '0ms',
                  }
            }
            className={cn(
              'block aspect-square w-full rounded-[3px] border-[1.5px] transition-[transform,opacity,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
              revealed ? 'scale-100 opacity-100' : 'scale-50 opacity-0',
              isFilled
                ? 'border-[#0e0e10] bg-[#0e0e10]'
                : 'border-[#0e0e10]/45 bg-transparent',
            )}
          />
        );
      })}
    </div>
  );
}

/** Merge #fleet-inspired 4-face CSS 3D perspective corridor filled with real TCET-EWT photos. */
function MergeEventTunnel() {
  const sectionRef = useRef<HTMLElement>(null);
  const reduced = Boolean(useReducedMotion());
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });

  const leftX = useTransform(scrollYProgress, [0, 1], reduced ? ['0%', '0%'] : ['-18%', '10%']);
  const rightX = useTransform(scrollYProgress, [0, 1], reduced ? ['0%', '0%'] : ['18%', '-10%']);
  const floorY = useTransform(scrollYProgress, [0, 1], reduced ? ['0%', '0%'] : ['16%', '-12%']);
  const ceilY = useTransform(scrollYProgress, [0, 1], reduced ? ['0%', '0%'] : ['-16%', '12%']);
  const centerScale = useTransform(scrollYProgress, [0, 0.5, 1], reduced ? [1, 1, 1] : [0.88, 1.02, 0.94]);

  const rowA = TUNNEL_PHOTOS.slice(0, 6);
  const rowB = TUNNEL_PHOTOS.slice(6, 12);
  const rowC = TUNNEL_PHOTOS.slice(10, 16);

  return (
    <section
      ref={sectionRef}
      aria-label="Field archive 3D showcase"
      className="py-12 lg:py-20"
    >
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="inline-flex rounded-full border-[1.5px] border-[#0e0e10] px-3.5 py-1 text-[12px] font-semibold text-[#0e0e10]">
            Real campus archive
          </span>
          <h2 className="merge-font-display mt-3 text-[clamp(2rem,4.2vw,3.4rem)] text-[#0e0e10]">
            Every hour looks like this.
          </h2>
        </div>
        <p className="max-w-[36ch] text-[15px] leading-relaxed text-[#575a62]">
          Real Saturday school visits, lobby craft stalls, awareness rallies, and Epiphany press days from TCET-EWT.
        </p>
      </div>

      <div className="merge-tunnel-stage relative h-[430px] rounded-[28px] bg-[#0e0e10] sm:h-[520px]">
        <div className="merge-tunnel-box">
          {/* Ceiling strip */}
          <motion.div
            style={{ x: ceilY }}
            className="pointer-events-none absolute -top-6 left-0 right-0 flex gap-3 opacity-55"
          >
            {rowA.map((src, i) => (
              <div
                key={`c-${src}`}
                className="h-24 w-40 shrink-0 overflow-hidden rounded-[12px] border border-white/15 sm:h-28 sm:w-52"
                style={{ transform: `rotateX(-38deg) translateY(${i % 2 === 0 ? '4px' : '0px'})` }}
              >
                <img src={src} alt="" aria-hidden="true" loading="lazy" className="h-full w-full object-cover object-[50%_20%]" decoding="async" />
              </div>
            ))}
          </motion.div>

          {/* Left wall strip */}
          <motion.div
            style={{ x: leftX }}
            className="pointer-events-none absolute left-2 top-1/2 hidden -translate-y-1/2 flex-col gap-3 opacity-75 md:flex"
          >
            {rowB.slice(0, 3).map((src) => (
              <div
                key={`l-${src}`}
                className="h-24 w-36 overflow-hidden rounded-[12px] border border-white/20"
                style={{ transform: 'perspective(600px) rotateY(32deg)' }}
              >
                <img src={src} alt="" aria-hidden="true" loading="lazy" className="h-full w-full object-cover object-[50%_20%]" decoding="async" />
              </div>
            ))}
          </motion.div>

          {/* Right wall strip */}
          <motion.div
            style={{ x: rightX }}
            className="pointer-events-none absolute right-2 top-1/2 hidden -translate-y-1/2 flex-col gap-3 opacity-75 md:flex"
          >
            {rowC.slice(0, 3).map((src) => (
              <div
                key={`r-${src}`}
                className="h-24 w-36 overflow-hidden rounded-[12px] border border-white/20"
                style={{ transform: 'perspective(600px) rotateY(-32deg)' }}
              >
                <img src={src} alt="" aria-hidden="true" loading="lazy" className="h-full w-full object-cover object-[50%_20%]" decoding="async" />
              </div>
            ))}
          </motion.div>

          {/* Floor strip */}
          <motion.div
            style={{ x: floorY }}
            className="pointer-events-none absolute -bottom-6 left-0 right-0 flex gap-3 opacity-55"
          >
            {[...rowC].reverse().map((src) => (
              <div
                key={`f-${src}`}
                className="h-24 w-40 shrink-0 overflow-hidden rounded-[12px] border border-white/15 sm:h-28 sm:w-52"
                style={{ transform: 'rotateX(38deg)' }}
              >
                <img src={src} alt="" aria-hidden="true" loading="lazy" className="h-full w-full object-cover object-[50%_20%]" decoding="async" />
              </div>
            ))}
          </motion.div>

          {/* Center portal anchor card */}
          <motion.div
            style={{ scale: centerScale }}
            className="relative z-10 flex h-full items-center justify-center px-4"
          >
            <div className="max-w-md rounded-[26px] border-2 border-white bg-[#eef0f3] p-6 text-center text-[#0e0e10] shadow-[0_28px_72px_rgba(0,0,0,0.48)] sm:p-8">
              <p className="inline-flex rounded-full bg-[#ffb300] px-3 py-1 font-mono-label text-[11.5px] font-semibold uppercase tracking-[0.06em] text-[#0e0e10]">
                Ord. 229-A &amp; AICTE
              </p>
              <p className="merge-font-display mt-3 text-[clamp(1.65rem,3vw,2.35rem)] text-[#0e0e10]">
                4 hrs = 1 point.
              </p>
              <p className="mt-2.5 text-[14.5px] leading-relaxed text-[#575a62]">
                Every verified Saturday drive counts toward both your 120-hour +10 grace marks benefit and your 100 cumulative AICTE graduation points.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <a
                  href="#events"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#0e0e10] px-5 text-[14px] font-semibold text-white transition-transform hover:scale-[1.03]"
                >
                  <span>See upcoming drives</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

/** Read-only member sign-in gate. Authenticated via username + salted SHA-256 password hash. */
function MemberLoginGate({
  roster,
  initialIdentifier = '',
  onLogin,
}: {
  roster: MemberProfile[];
  initialIdentifier?: string;
  onLogin: (profile: MemberProfile) => void;
}) {
  const [identifier, setIdentifier] = useState(initialIdentifier);
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const result = await authenticateMember(identifier, password, roster);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onLogin(result.member);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-svh bg-[#eef0f3] px-4 pb-20 pt-[104px] text-[#0e0e10] sm:px-8 sm:pt-[120px]">
      <div className="mx-auto grid max-w-[1160px] gap-8 lg:grid-cols-12 lg:items-start">
        {/* Left column: Merge color-block intro */}
        <div className="lg:col-span-5">
          <div className="mb-5">
            <BookLogo className="h-11" />
          </div>
          <span className="inline-flex items-center gap-2 rounded-full border-[1.5px] border-[#0e0e10] bg-white px-3.5 py-1 text-[12px] font-semibold">
            <span className="h-2 w-2 rounded-full bg-[#22c35d]" aria-hidden="true" />
            Read-only member record
          </span>
          <h1 className="merge-font-display mt-4 text-[clamp(2.4rem,5vw,4rem)] text-[#0e0e10]">
            View your hours.
          </h1>
          <p className="mt-4 max-w-[40ch] text-[16px] leading-relaxed text-[#575a62]">
            Sign in with the username and password issued by TCET-EWT to check your verified hours, auto-calculated AICTE points (4 hrs = 1 pt), and upcoming drives.
          </p>

          <div className="mt-7 grid grid-cols-2 gap-3">
            <div className="rounded-[22px] bg-[#ffb300] p-5 text-[#0e0e10]">
              <p className="merge-font-display text-[32px]">120</p>
              <p className="mt-1 text-[13px] font-semibold leading-snug">Hours for +10 grace marks</p>
            </div>
            <div className="rounded-[22px] bg-[#3d84f7] p-5 text-[#0e0e10]">
              <p className="merge-font-display text-[32px]">100</p>
              <p className="mt-1 text-[13px] font-semibold leading-snug">AICTE pts (4 hrs = 1 pt)</p>
            </div>
          </div>

          <div className="mt-6 rounded-[22px] border-[1.5px] border-[#0e0e10]/12 bg-white p-5">
            <p className="font-mono-label text-[11.5px] uppercase tracking-[0.06em] text-[#575a62]">
              Active roster · A.Y. 2026-27
            </p>
            <p className="merge-font-display mt-2 text-[26px] text-[#0e0e10]">
              {roster.length} verified members
            </p>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#575a62]">
              Forgot your password or see a missing drive? Ask an EWT Admin to reset your credentials or update your hours.
            </p>
          </div>
        </div>

        {/* Right column: Clean Merge Sign-In Form */}
        <div className="lg:col-span-7">
          <form
            onSubmit={handleSubmit}
            className="rounded-[28px] border-[1.5px] border-[#0e0e10]/10 bg-white p-6 shadow-[0_24px_60px_rgba(14,14,16,0.06)] sm:p-9"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#0e0e10]/10 pb-5">
              <div>
                <h2 className="merge-font-display text-[28px] text-[#0e0e10]">Login as Member</h2>
                <p className="mt-1 text-[14px] text-[#575a62]">
                  Use the username &amp; password from your TCET-EWT credentials sheet.
                </p>
              </div>
              <Link
                to="/admin"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#0e0e10]/20 px-3.5 py-1.5 text-[12.5px] font-semibold text-[#0e0e10] hover:bg-[#eef0f3]"
              >
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Admin gate</span>
              </Link>
            </div>

            <div className="mt-6 space-y-4">
              <label className="block">
                <span className="text-[13px] font-semibold text-[#0e0e10]">Username, email, or roll no.</span>
                <input
                  required
                  type="text"
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => {
                    setIdentifier(e.target.value);
                    setError(null);
                  }}
                  placeholder="e.g. soumili.das"
                  className="mt-1.5 min-h-[50px] w-full rounded-[14px] border-[1.5px] border-[#0e0e10]/18 bg-[#eef0f3] px-4 font-mono text-[14.5px] text-[#0e0e10] placeholder:font-sans placeholder:text-[#575a62]/70 focus:border-[#0e0e10] focus:bg-white focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="text-[13px] font-semibold text-[#0e0e10]">Password</span>
                <div className="relative mt-1.5">
                  <input
                    required
                    type={showPw ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setError(null);
                    }}
                    placeholder="Enter your issued password"
                    className="min-h-[50px] w-full rounded-[14px] border-[1.5px] border-[#0e0e10]/18 bg-[#eef0f3] pl-4 pr-12 font-mono text-[14.5px] text-[#0e0e10] placeholder:font-sans placeholder:text-[#575a62]/70 focus:border-[#0e0e10] focus:bg-white focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label={showPw ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPw((v) => !v)}
                    className="absolute right-1.5 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-[#575a62] hover:bg-white hover:text-[#0e0e10]"
                  >
                    {showPw ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                  </button>
                </div>
              </label>
            </div>

            {error && (
              <p role="alert" className="mt-4 rounded-[12px] border border-[#ec3b41]/30 bg-[#ec3b41]/10 px-4 py-3 text-[13.5px] font-medium text-[#9f1d22]">
                {error}
              </p>
            )}

            <div className="mt-7 flex flex-wrap items-center justify-between gap-4">
              <button
                type="submit"
                disabled={busy}
                className="inline-flex min-h-[52px] items-center gap-2.5 rounded-full bg-[#0e0e10] px-7 text-[15px] font-semibold text-white transition-transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-60"
              >
                <span>{busy ? 'Checking…' : 'Open my record'}</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="inline-flex items-center gap-1.5 font-mono-label text-[12px] text-[#575a62]">
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Read-only · Admin allots hours</span>
              </span>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

/** Merge #included-inspired scroll-linked gathering cards for MU Ord. 229-A & AICTE rules. */
function RulesCollageSection() {
  const cms = useSiteContent();
  const ref = useRef<HTMLElement>(null);
  const reduced = Boolean(useReducedMotion());
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });
  const yAmber = useTransform(scrollYProgress, [0, 0.55], reduced ? [0, 0] : [48, 0]);
  const ySky = useTransform(scrollYProgress, [0, 0.55], reduced ? [0, 0] : [78, 0]);
  const yPhoto = useTransform(scrollYProgress, [0, 0.6], reduced ? [0, 0] : [36, 0]);

  return (
    <section
      ref={ref}
      id="included"
      aria-labelledby="rules-heading"
      className="py-16 lg:py-24"
    >
      <div className="grid gap-6 lg:grid-cols-12 lg:items-stretch">
        <div className="flex flex-col justify-between rounded-[28px] bg-white p-7 sm:p-9 lg:col-span-5">
          <div>
            <span className="inline-flex rounded-full border-[1.5px] border-[#0e0e10] px-3.5 py-1 text-[12px] font-semibold">
              MU Ord. 229-A &amp; AICTE
            </span>
            <h2
              id="rules-heading"
              className="merge-font-display mt-5 text-[clamp(2.1rem,4vw,3.3rem)] text-[#0e0e10]"
            >
              120 hrs. +10 marks. Every rule clear.
            </h2>
          </div>
          <div className="mt-6 space-y-3 text-[15px] leading-relaxed text-[#575a62]">
            <p>
              Students who complete <strong className="text-[#0e0e10]">120 verified extension hours</strong> in an academic year and submit the final report qualify for up to <strong className="text-[#0e0e10]">10 grace marks</strong> under MU Ordinance 229-A.
            </p>
            <p>
              Hours can exceed 120. Across your engineering degree, <strong className="text-[#0e0e10]">4 hours convert to 1 AICTE point</strong> toward your mandatory <strong className="text-[#0e0e10]">100 activity points</strong>.
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
          <motion.article
            style={{ y: yAmber }}
            className="flex flex-col justify-between rounded-[26px] bg-[#ffb300] p-6 text-[#0e0e10]"
          >
            <div>
              <p className="font-mono-label text-[11.5px] font-semibold uppercase tracking-[0.06em]">
                MU Rule · Ord. 229-A
              </p>
              <h3 className="merge-font-display mt-2 text-[26px]">+10 grace marks</h3>
            </div>
            <ul className="mt-6 space-y-2 border-t border-[#0e0e10]/20 pt-4 text-[14px] font-medium">
              <li>• 120 hours per academic year</li>
              <li>• Cannot combine with NSS, NCC, or Sports</li>
              <li>• Allotted and verified by EWT Admin</li>
              <li>• Does not count toward medals or ranks</li>
            </ul>
          </motion.article>

          <motion.article
            style={{ y: ySky }}
            className="flex flex-col justify-between rounded-[26px] bg-[#3d84f7] p-6 text-[#0e0e10]"
          >
            <div>
              <p className="font-mono-label text-[11.5px] font-semibold uppercase tracking-[0.06em]">
                AICTE Rule
              </p>
              <h3 className="merge-font-display mt-2 text-[26px]">100 activity pts</h3>
            </div>
            <ul className="mt-6 space-y-2 border-t border-[#0e0e10]/20 pt-4 text-[14px] font-medium">
              <li>• 4 verified hours = 1 activity point</li>
              <li>• Cumulative across 4-year B.E. / B.Tech</li>
              <li>• Spread across categories (20 pts max typical)</li>
              <li>• Required pass/fail credit for graduation</li>
            </ul>
          </motion.article>

          <motion.figure
            style={{ y: yPhoto }}
            className="overflow-hidden rounded-[26px] bg-[#0e0e10] sm:col-span-2"
          >
            <div className="relative h-[220px] sm:h-[260px]">
              <img
                src={cms.pageImages.memberBanner}
                alt="TCET-EWT volunteers and Vidya Vikas School students grouped together during a Saturday session"
                loading="lazy"
                className="h-full w-full object-cover object-[50%_25%]" decoding="async"
              />
              <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 rounded-full bg-white px-4 py-2 text-[12.5px] font-semibold text-[#0e0e10]">
                <span>Verified hours · Admin-allotted records · Report annexures</span>
                <span className="font-mono-label text-[11px] text-[#575a62]">Epiphany 8.1</span>
              </div>
            </div>
          </motion.figure>
        </div>
      </div>
    </section>
  );
}

export default function MemberPortalPage() {
  const cms = useSiteContent();
  const upcomingEvents = cms.upcomingEvents;
  const [roster, setRoster] = useState<MemberProfile[]>(() => loadMemberRoster());
  const [sessionMember, setMember] = useLocalStorageState<MemberProfile | null>(MEMBER_STORAGE_KEY, null);
  const [rsvps, setRsvps] = useLocalStorageState<LocalRsvp[]>(RSVP_STORAGE_KEY, []);
  const [eventFilter, setEventFilter] = useState<EventFilter>('All');

  const [refreshing, setRefreshing] = useState(false);
  const [refreshNote, setRefreshNote] = useState<string | null>(null);
  const [pollSupported, setPollSupported] = useState(true);
  const [preFillIdentifier, setPreFillIdentifier] = useState('');

  useEffect(() => {
    const sync = () => setRoster(loadMemberRoster());
    window.addEventListener(ROSTER_UPDATED_EVENT, sync);
    window.addEventListener('storage', sync);
    let ch: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        ch = new BroadcastChannel(ROSTER_BROADCAST_CHANNEL);
        ch.onmessage = sync;
      }
    } catch {
      ch = null;
    }
    return () => {
      window.removeEventListener(ROSTER_UPDATED_EVENT, sync);
      window.removeEventListener('storage', sync);
      ch?.close();
    };
  }, []);

  // Resolve the freshest member record without letting the stale static seed overwrite Supabase data
  const member = useMemo(
    () => resolveActiveMember(sessionMember, roster),
    [sessionMember, roster],
  );

  // Instant cross-device refresh when sessionToken is issued by Supabase ewt_member_login
  useEffect(() => {
    const token = sessionMember?.sessionToken;
    const myUser = (sessionMember?.username ?? '').toLowerCase();
    if (!token || !pollSupported) return;
    let cancelled = false;

    const pullLatest = async () => {
      if (document.visibilityState === 'hidden') return;
      const res = await refreshMemberFromSupabase(token);
      if (cancelled) return;
      if (res.ok) {
        setMember((prev) => (isSameMemberSnapshot(prev, res.member) ? prev : res.member));
        return;
      }
      if (res.unsupported) {
        setPollSupported(false);
      } else if (res.expired) {
        setPreFillIdentifier(sessionMember?.username ?? sessionMember?.email ?? '');
        setMember(null);
      }
    };

    pullLatest();
    const interval = window.setInterval(pullLatest, 10000);
    const onFocus = () => { void pullLatest(); };
    const onOnline = () => { void pullLatest(); };
    window.addEventListener('focus', onFocus);
    window.addEventListener('online', onOnline);
    document.addEventListener('visibilitychange', onFocus);

    // Realtime broadcast listener: updates in <200ms the moment Admin saves hours
    const unsubRealtime = subscribeMemberUpdatesRemote((usernames) => {
      if (usernames.includes('*') || (myUser && usernames.includes(myUser))) {
        void pullLatest();
      }
    });

    return () => {
      cancelled = true;
      window.clearInterval(interval);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('online', onOnline);
      document.removeEventListener('visibilitychange', onFocus);
      unsubRealtime();
    };
  }, [sessionMember?.sessionToken, sessionMember?.username, sessionMember?.email, pollSupported, setMember]);

  const needsReconnectForLiveSync = Boolean(
    isSupabaseConfigured && sessionMember && !sessionMember.sessionToken,
  );

  const handleReconnectForSync = () => {
    const nextId = sessionMember?.username ?? sessionMember?.email ?? '';
    setPreFillIdentifier(nextId);
    void logoutMemberFromSupabase(sessionMember?.sessionToken);
    setMember(null);
  };

  const handleManualRefresh = async () => {
    setRefreshing(true);
    setRefreshNote(null);
    const freshRoster = loadMemberRoster();
    setRoster(freshRoster);

    const token = sessionMember?.sessionToken;
    if (token) {
      const res = await refreshMemberFromSupabase(token);
      if (res.ok) {
        setMember(res.member);
        setRefreshNote('Synced latest hours from server.');
      } else if (res.expired) {
        setPreFillIdentifier(sessionMember?.username ?? sessionMember?.email ?? '');
        setMember(null);
      } else if (res.unsupported) {
        setRefreshNote('Sign out and sign back in to pull the latest server update.');
      } else {
        setRefreshNote('Could not reach server. Showing last saved record.');
      }
    } else if (isSupabaseConfigured) {
      setRefreshNote('Tap "Sign in to sync" above once to connect this device to live server updates.');
    } else {
      setRefreshNote('Refreshed local record.');
    }
    setRefreshing(false);
  };

  const handleSignOut = () => {
    void logoutMemberFromSupabase(sessionMember?.sessionToken);
    setMember(null);
  };

  // Self-service correction request drawer & member history
  const [allCorrections, setAllCorrections] = useState<CorrectionRequest[]>(() => loadCorrectionRequests());
  const [showCorrForm, setShowCorrForm] = useState(false);
  const [corrEvent, setCorrEvent] = useState('');
  const [corrHours, setCorrHours] = useState('');
  const [corrMessage, setCorrMessage] = useState('');
  const [corrFeedback, setCorrFeedback] = useState<string | null>(null);

  // Self-service change password drawer
  const [showPwForm, setShowPwForm] = useState(false);
  const [curPw, setCurPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [pwBusy, setPwBusy] = useState(false);
  const [pwFeedback, setPwFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    const syncCorr = () => setAllCorrections(loadCorrectionRequests());
    window.addEventListener(CORRECTIONS_UPDATED_EVENT, syncCorr);
    window.addEventListener('storage', syncCorr);
    return () => {
      window.removeEventListener(CORRECTIONS_UPDATED_EVENT, syncCorr);
      window.removeEventListener('storage', syncCorr);
    };
  }, []);

  const myCorrections = useMemo(() => {
    if (!member) return [];
    const u = (member.username ?? '').toLowerCase();
    return allCorrections.filter(
      (r) => (u && r.username.toLowerCase() === u) || r.rollNo === member.rollNo,
    );
  }, [allCorrections, member]);

  async function handleSubmitCorrection(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!member || corrMessage.trim().length < 5) {
      setCorrFeedback('Describe the missing or incorrect event in at least 5 characters.');
      return;
    }
    const hrs = corrHours.trim() === '' ? null : Number(corrHours);
    await submitCorrectionRequest({
      username: member.username ?? member.email.split('@')[0],
      memberName: member.name,
      rollNo: member.rollNo,
      classDiv: member.classDiv ?? member.branchYear,
      eventTitle: corrEvent.trim() || 'General hour record',
      requestedHours: hrs !== null && Number.isFinite(hrs) ? hrs : null,
      message: corrMessage,
    });
    setAllCorrections(loadCorrectionRequests());
    setCorrEvent('');
    setCorrHours('');
    setCorrMessage('');
    setCorrFeedback('Submitted! EWT Admin will review your request inside the Correction Inbox.');
  }

  async function handleChangePassword(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!member) return;
    if (newPw !== confirmPw) {
      setPwFeedback({ ok: false, text: 'New password and confirmation do not match.' });
      return;
    }
    setPwBusy(true);
    setPwFeedback(null);
    const res = await changeMemberPassword(
      member.username ?? member.email,
      curPw,
      newPw,
      roster,
    );
    setPwBusy(false);
    if (!res.ok) {
      setPwFeedback({ ok: false, text: res.error });
      return;
    }
    setRoster(res.updatedRoster);
    setCurPw('');
    setNewPw('');
    setConfirmPw('');
    setPwFeedback({ ok: true, text: 'Password updated! Use your new password next time you sign in.' });
  }

  usePageMeta(
    'Member Portal · Hours & AICTE Points',
    'Read-only TCET-EWT member record displaying official admin-allotted hours toward 120 (+10 grace marks under MU Ord. 229-A), 100 AICTE points (4 hrs = 1 pt), and upcoming drives.',
  );

  const totalHours = useMemo(
    () => (member ? member.activities.reduce((sum, a) => sum + (Number(a.hours) || 0), 0) : 0),
    [member],
  );
  const ewtAictePts = hoursToAictePoints(totalHours);
  const totalAictePts = member
    ? Math.round((member.previousAictePts + ewtAictePts) * 100) / 100
    : 0;
  const extraHours = Math.max(0, totalHours - DLLE_TARGET_HOURS);
  const graceUnlocked = totalHours >= DLLE_TARGET_HOURS;
  const dllePct = Math.min(100, Math.round((totalHours / DLLE_TARGET_HOURS) * 100));

  const rsvpIds = useMemo(() => new Set(rsvps.map((r) => r.eventId)), [rsvps]);

  const upcomingRsvpHours = useMemo(
    () =>
      upcomingEvents.filter((e) => rsvpIds.has(e.id)).reduce(
        (sum, e) => sum + e.hours,
        0,
      ),
    [upcomingEvents, rsvpIds],
  );

  const filteredEvents = useMemo(
    () =>
      eventFilter === 'All'
        ? upcomingEvents
        : upcomingEvents.filter((e) => e.category === eventFilter),
    [upcomingEvents, eventFilter],
  );

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleToggleRsvp = (evt: UpcomingMemberEvent) => {
    setRsvps((prev) => {
      if (prev.some((item) => item.eventId === evt.id)) {
        return prev.filter((item) => item.eventId !== evt.id);
      }
      return [
        {
          eventId: evt.id,
          eventTitle: evt.title,
          date: evt.date,
          createdAt: new Date().toISOString().slice(0, 10),
        },
        ...prev,
      ];
    });
  };

  const handleExportCsv = () => {
    if (!member) return;
    const header = 'Title,Category,Date,Hours,AICTE Points (4h=1pt),Status,Source\n';
    const rows = member.activities
      .map(
        (a) =>
          `"${a.title.replace(/"/g, '""')}","${a.category}","${a.date}",${a.hours},${formatPts(
            hoursToAictePoints(a.hours),
          )},"${a.verified ? 'Verified by Admin' : 'Pending review'}","${a.source}"`,
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ewt-hours-${member.rollNo.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (!member) {
    return (
      <MemberLoginGate
        roster={roster}
        initialIdentifier={preFillIdentifier}
        onLogin={(profile) => {
          setPreFillIdentifier('');
          setMember(profile);
        }}
      />
    );
  }

  const rolePoster = getMemberRolePoster(member);

  return (
    <div className="min-h-svh bg-[#eef0f3] pb-16 pt-[82px] text-[#0e0e10] sm:pt-[94px]">
      <div className="mx-auto flex max-w-[1420px] flex-col gap-6 px-4 sm:px-6 lg:flex-row lg:items-start lg:gap-7">
        {/* STICKY LEFT COLOR-TILE RAIL with official TCET-EWT logo */}
        <aside
          aria-label="Member portal navigation"
          className="lg:sticky lg:top-[92px] lg:flex lg:w-[162px] lg:shrink-0 lg:flex-col lg:gap-2.5"
        >
          <div className="flex items-center justify-between gap-3 py-2 lg:block lg:pb-2">
            <div>
              <Link
                to="/"
                aria-label="TCET-EWT Students' Chapter, back to home"
                className="inline-flex items-center rounded-xl bg-white px-2.5 py-1.5 shadow-[0_4px_14px_rgba(14,14,16,0.06)] transition-opacity hover:opacity-85"
              >
                <BookLogo className="h-9" />
              </Link>
              <p className="mt-2 text-[11px] font-semibold leading-tight text-[#575a62]">
                Member portal, TCET
              </p>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border-[1.5px] border-[#0e0e10]/20 bg-white px-3.5 text-[12px] font-semibold text-[#0e0e10] lg:hidden"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign out</span>
            </button>
          </div>

          {/* 4 vivid slide-wipe square tiles */}
          <nav aria-label="Portal sections" className="grid grid-cols-4 gap-2 lg:grid-cols-1 lg:gap-2.5">
            {NAV_TILES.map((tile) => (
              <button
                key={tile.num}
                type="button"
                onClick={() => scrollTo(tile.target)}
                style={{ backgroundColor: tile.bg }}
                className="merge-nav-tile group grid min-h-[68px] grid-rows-[auto_1fr_auto] rounded-[14px] p-2.5 text-left text-[#0e0e10] lg:min-h-[94px] lg:p-3.5"
              >
                <span className="flex w-full items-center justify-between text-[11px] font-bold tracking-[0.02em] tabular-nums">
                  <span>{tile.num}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 opacity-75" aria-hidden="true" />
                </span>
                <span className="merge-font-display row-start-3 text-[12.5px] lg:text-[15.5px]">
                  {tile.label}
                </span>
              </button>
            ))}
          </nav>

          <button
            type="button"
            onClick={() => scrollTo('events')}
            className="merge-font-display mt-2 hidden min-h-[50px] w-full items-center justify-center rounded-[14px] bg-[#ec3b41] px-3 text-[13px] tracking-[-0.02em] text-white transition-transform hover:scale-[1.02] lg:inline-flex"
          >
            Upcoming drives
          </button>

          <div className="hidden rounded-[14px] border-[1.5px] border-[#0e0e10]/18 bg-white px-3 py-3 text-center lg:block">
            <p className="merge-font-display text-[17px] tabular-nums text-[#0e0e10]">
              {totalHours}{' '}
              <span className="text-[12.5px] font-bold text-[#575a62]">
                / {DLLE_TARGET_HOURS} hrs
              </span>
            </p>
            <button
              type="button"
              onClick={handleSignOut}
              className="mt-2 inline-flex min-h-[28px] items-center justify-center gap-1 rounded-full bg-[#eef0f3] px-3 text-[11.5px] font-bold tracking-[-0.01em] text-[#0e0e10] transition-colors hover:bg-[#0e0e10] hover:text-white"
            >
              <LogOut className="h-3 w-3" aria-hidden="true" />
              <span>Sign out</span>
            </button>
          </div>
        </aside>

        {/* MAIN MERGE PORTAL CONTENT */}
        <div className="min-w-0 flex-1 space-y-12 pb-10">
          {/* SECTION 1: #opening ("Five lanes to 120 hours." + bold condensed poster Role Pass) */}
          <section id="opening" aria-labelledby="member-hero-title" className="pt-2 lg:pt-4">
            {needsReconnectForLiveSync && (
              <div
                role="status"
                className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-[18px] border-[1.5px] border-[#0e0e10] bg-[#ffb300] px-4 py-3 text-[#0e0e10]"
              >
                <p className="text-[13.5px] font-semibold leading-snug">
                  This device is using an older cached session. Sign in once to pull live hours from the server automatically.
                </p>
                <button
                  type="button"
                  onClick={handleReconnectForSync}
                  className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full bg-[#0e0e10] px-4 text-[12.5px] font-semibold text-white transition-transform hover:scale-[1.03]"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Sign in to sync</span>
                </button>
              </div>
            )}
            <div className="grid gap-6 lg:grid-cols-12 lg:items-center lg:gap-8">
              <div className="lg:col-span-7">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-2 rounded-full border-[1.5px] border-[#0e0e10] bg-white px-3.5 py-1 text-[12px] font-semibold">
                    <span className="h-2 w-2 rounded-full bg-[#22c35d]" aria-hidden="true" />
                    {member.name} · {member.rollNo}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0e0e10]/8 px-3 py-1 font-mono-label text-[11.5px] text-[#0e0e10]">
                    <Lock className="h-3 w-3" aria-hidden="true" />
                    <span>Allotted by Admin</span>
                  </span>
                  <button
                    type="button"
                    disabled={refreshing}
                    onClick={handleManualRefresh}
                    className="inline-flex min-h-[30px] items-center gap-1.5 rounded-full border border-[#0e0e10]/20 bg-white px-3 py-1 font-mono-label text-[11.5px] text-[#0e0e10] transition-colors hover:bg-[#0e0e10] hover:text-white disabled:opacity-60"
                  >
                    <RefreshCw className={cn('h-3 w-3', refreshing && 'animate-spin')} aria-hidden="true" />
                    <span>{refreshing ? 'Syncing…' : 'Refresh'}</span>
                  </button>
                </div>
                {refreshNote && (
                  <p role="status" className="mt-2 text-[12.5px] font-medium text-[#575a62]">
                    {refreshNote}
                  </p>
                )}
                <h1
                  id="member-hero-title"
                  className="merge-font-display mt-4 max-w-[14ch] text-[clamp(2.35rem,4.7vw,4.15rem)] text-[#0e0e10]"
                >
                  Five lanes to 120 hours.
                </h1>
                <p className="mt-3 max-w-[48ch] text-[15.5px] leading-relaxed text-[#575a62]">
                  {graceUnlocked
                    ? `You have ${totalHours} verified hours recorded by EWT Admin, qualifying you for the +${DLLE_GRACE_MARKS} grace marks benefit. Extra hours keep building your ${AICTE_TARGET_POINTS} AICTE points.`
                    : `You have ${totalHours} of ${DLLE_TARGET_HOURS} verified hours (${formatPts(totalAictePts)} / ${AICTE_TARGET_POINTS} AICTE pts). Complete ${DLLE_TARGET_HOURS - totalHours} more hrs to unlock +${DLLE_GRACE_MARKS} grace marks.`}
                </p>
                <div className="mt-5 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => scrollTo('hours')}
                    className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[#0e0e10] px-6 text-[14.5px] font-semibold text-white transition-transform hover:scale-[1.03]"
                  >
                    <span>See my hours</span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollTo('events')}
                    className="inline-flex min-h-[48px] items-center rounded-full border-[1.5px] border-[#0e0e10] bg-transparent px-5 text-[14.5px] font-semibold text-[#0e0e10] transition-colors hover:bg-[#0e0e10] hover:text-white"
                  >
                    Upcoming drives
                  </button>
                </div>
              </div>

              {/* Poster Role Credential Pass — ultra-condensed stacked CRUNCHED-2026 style */}
              <div className="lg:col-span-5">
                <div className="overflow-hidden rounded-[22px] border-[2px] border-[#0e0e10] bg-[#f8f6f0] shadow-[6px_6px_0_#0e0e10]">
                  <div
                    style={{ backgroundColor: rolePoster.bandBg, color: rolePoster.bandText }}
                    className="flex items-center justify-between border-b-[2px] border-[#0e0e10] px-5 py-2"
                  >
                    <span className="inline-flex items-center gap-1.5 font-mono-label text-[11px] font-bold uppercase tracking-[0.08em]">
                      <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>TCET-EWT · Chapter Role</span>
                    </span>
                    <span className="font-mono-label text-[11px] font-bold uppercase tracking-[0.08em] tabular-nums">
                      {rolePoster.tierCode}
                    </span>
                  </div>

                  <div className="px-5 py-4 sm:px-6 sm:py-5">
                    <p
                      className="font-poster font-black uppercase text-[#0e0e10] leading-[0.82] tracking-[-0.01em] break-words"
                      style={{ fontSize: 'clamp(2.65rem, 4.6vw, 4.25rem)' }}
                    >
                      {rolePoster.topLine}
                    </p>
                    <p
                      className="mt-1 font-poster font-black uppercase leading-[0.84] tracking-[-0.005em]"
                      style={{
                        color: rolePoster.bottomColor,
                        fontSize: 'clamp(1.9rem, 3.2vw, 2.85rem)',
                      }}
                    >
                      {rolePoster.bottomLine}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t-[1.5px] border-dashed border-[#0e0e10]/35 bg-white px-5 py-2.5 font-mono-label text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[#0e0e10]">
                    <span className="truncate">{member.name}</span>
                    <span className="tabular-nums text-[#575a62]">
                      {member.rollNo} · {totalHours} HRS
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* 5 full-width rounded stadium-pill lanes arriving from alternating sides */}
            <ol className="mt-8 space-y-3 overflow-x-clip">
              {ROADMAP_LANES.map((lane, idx) => {
                const isDone =
                  lane.num === '05'
                    ? totalAictePts >= AICTE_TARGET_POINTS
                    : totalHours >= lane.minHours;
                return (
                  <li
                    key={lane.num}
                    style={{
                      backgroundColor: lane.color,
                      color: lane.text,
                      animationDelay: `${0.1 + idx * 0.08}s`,
                    }}
                    className={cn(
                      'grid items-center gap-3 rounded-[36px] px-6 py-5 sm:rounded-full sm:px-8 sm:py-6 md:grid-cols-12',
                      idx % 2 === 0 ? 'merge-lane-odd' : 'merge-lane-even',
                    )}
                  >
                    <span className="font-mono-label text-[13px] font-semibold md:col-span-1">
                      {lane.num}
                    </span>
                    <h2 className="merge-font-display text-[clamp(1.3rem,2.1vw,1.7rem)] md:col-span-3">
                      {lane.title}
                    </h2>
                    <p className="text-[14.5px] leading-snug text-[#0e0e10]/88 md:col-span-6">
                      {lane.detail}
                    </p>
                    <div className="flex items-center justify-between gap-2 md:col-span-2 md:justify-end">
                      <span className="font-mono-label text-[12.5px] font-semibold whitespace-nowrap">
                        {isDone ? 'Done ✓' : lane.range}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>

          {/* SECTION 2: #included — Scroll-linked MU Ord. 229-A & AICTE Rules Collage */}
          <RulesCollageSection />

          {/* SECTION 3: #hours — Merge Black Square Progress Grid Cards (READ-ONLY) */}
          <section id="hours" aria-labelledby="hours-heading" className="scroll-mt-24 py-8 lg:py-14">
            <div>
              <span className="inline-flex rounded-full border-[1.5px] border-[#0e0e10] bg-white px-3.5 py-1 text-[12px] font-semibold">
                Hours &amp; AICTE tracker
              </span>
              <h2
                id="hours-heading"
                className="merge-font-display mt-4 max-w-[16ch] text-[clamp(2.2rem,4.8vw,3.9rem)] text-[#0e0e10]"
              >
                Your progress, nothing hidden.
              </h2>
              <p className="mt-3 max-w-[54ch] text-[15.5px] leading-relaxed text-[#575a62]">
                Each filled black square represents verified hours or points allotted by EWT Admin. You can go beyond 120 hours: reaching 120 hrs unlocks your 10 grace marks benefit, and every 4 hours earns 1 AICTE point toward 100.
              </p>
            </div>

            <div className="mt-8 grid gap-5 lg:grid-cols-3">
              {/* Card 1: Amber — Hours completed so far (NOT "DLLE extension hours") */}
              <article className="flex flex-col justify-between rounded-[28px] bg-[#ffb300] p-6 text-[#0e0e10] sm:p-7">
                <div>
                  <h3 className="merge-font-display text-[22px]">Hours completed so far</h3>
                  <p className="merge-font-display mt-3 text-[clamp(2.8rem,4.4vw,3.8rem)] tabular-nums">
                    {totalHours}
                    <span className="ml-1.5 text-[22px] font-bold opacity-70">
                      / {DLLE_TARGET_HOURS}
                    </span>
                  </p>
                  <p className="mt-1.5 text-[13px] font-semibold">
                    {graceUnlocked
                      ? `+${extraHours} hrs past 120 · verified by Admin`
                      : `${DLLE_TARGET_HOURS - totalHours} hrs left · ${dllePct}% complete`}
                  </p>

                  <div className="mt-5">
                    <SquareProgressGrid
                      totalCells={60}
                      filledCells={Math.floor(totalHours / 2)}
                      colsClass="grid-cols-12"
                      label="Hours completed so far (1 square = 2 hrs)"
                    />
                    <p className="mt-2 font-mono-label text-[11px] font-semibold opacity-75">
                      Each square = 2 hours · 60 squares = 120 hrs
                    </p>
                  </div>

                  <p className="mt-5 text-[14.5px] leading-relaxed text-[#0e0e10]/85">
                    Only EWT Admin updates this count after verifying event attendance and photos.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => scrollTo('log')}
                  className="mt-6 inline-flex min-h-[46px] w-fit items-center gap-2 rounded-full bg-[#0e0e10] px-5 text-[14px] font-semibold text-white transition-transform hover:scale-[1.03]"
                >
                  <span>View activity log</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </article>

              {/* Card 2: Cobalt Blue — AICTE 100 Activity Points (4 hrs = 1 pt) */}
              <article className="flex flex-col justify-between rounded-[28px] bg-[#3d84f7] p-6 text-[#0e0e10] sm:p-7">
                <div>
                  <h3 className="merge-font-display text-[22px]">AICTE activity points</h3>
                  <p className="merge-font-display mt-3 text-[clamp(2.8rem,4.4vw,3.8rem)] tabular-nums">
                    {formatPts(totalAictePts)}
                    <span className="ml-1.5 text-[22px] font-bold opacity-70">
                      / {AICTE_TARGET_POINTS}
                    </span>
                  </p>
                  <p className="mt-1.5 text-[13px] font-semibold">
                    {totalHours} ÷ {HOURS_PER_AICTE_POINT} = {formatPts(ewtAictePts)} EWT pts + {member.previousAictePts} prior
                  </p>

                  <div className="mt-5">
                    <SquareProgressGrid
                      totalCells={50}
                      filledCells={Math.floor(totalAictePts / 2)}
                      colsClass="grid-cols-10"
                      label="AICTE activity points (1 square = 2 points)"
                    />
                    <p className="mt-2 font-mono-label text-[11px] font-semibold opacity-75">
                      Each square = 2 pts · 50 squares = 100 pts
                    </p>
                  </div>

                  <p className="mt-5 text-[14.5px] leading-relaxed text-[#0e0e10]/85">
                    Required 100 cumulative points across your college degree. {Math.max(0, Math.round((AICTE_TARGET_POINTS - totalAictePts) * 10) / 10)} pts left to graduate.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => scrollTo('events')}
                  className="mt-6 inline-flex min-h-[46px] w-fit items-center gap-2 rounded-full bg-[#0e0e10] px-5 text-[14px] font-semibold text-white transition-transform hover:scale-[1.03]"
                >
                  <span>See upcoming drives</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </article>

              {/* Card 3: Emerald Green — 10-Mark Exam Benefit (NO fake "completed" squares!) */}
              <article className="flex flex-col justify-between rounded-[28px] bg-[#22c35d] p-6 text-[#0e0e10] sm:p-7">
                <div>
                  <h3 className="merge-font-display text-[22px]">Exam grace benefit</h3>
                  <p className="merge-font-display mt-3 text-[clamp(2.8rem,4.4vw,3.8rem)] tabular-nums">
                    {DLLE_GRACE_MARKS}
                    <span className="ml-1.5 text-[22px] font-bold opacity-75">
                      marks
                    </span>
                  </p>
                  <p className="mt-1.5 text-[13px] font-semibold">
                    {graceUnlocked && member.facultySignedOff && member.reportSubmitted
                      ? 'All steps complete · Ready for grace marks'
                      : graceUnlocked
                        ? 'Unlocked · Eligible once report is submitted'
                        : `Unlocks at 120 hrs (${DLLE_TARGET_HOURS - totalHours} hrs remaining)`}
                  </p>

                  <div className="mt-5 rounded-[18px] border-[1.5px] border-[#0e0e10]/20 bg-[#0e0e10]/8 p-4">
                    <ul className="space-y-2.5 text-[13.5px] font-semibold text-[#0e0e10]">
                      <li className="flex items-center gap-2.5">
                        <span
                          className={cn(
                            'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-[1.5px] border-[#0e0e10]',
                            graceUnlocked ? 'bg-[#0e0e10] text-white' : 'bg-transparent text-transparent',
                          )}
                        >
                          <Check className="h-3 w-3" strokeWidth={2.8} aria-hidden="true" />
                        </span>
                        <span>Complete 120 verified hours</span>
                      </li>
                      <li className="flex items-center gap-2.5">
                        <span
                          className={cn(
                            'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-[1.5px] border-[#0e0e10]',
                            member.facultySignedOff ? 'bg-[#0e0e10] text-white' : 'bg-transparent text-transparent',
                          )}
                        >
                          <Check className="h-3 w-3" strokeWidth={2.8} aria-hidden="true" />
                        </span>
                        <span>Faculty &amp; Admin final sign-off</span>
                      </li>
                      <li className="flex items-center gap-2.5">
                        <span
                          className={cn(
                            'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-[1.5px] border-[#0e0e10]',
                            member.reportSubmitted ? 'bg-[#0e0e10] text-white' : 'bg-transparent text-transparent',
                          )}
                        >
                          <Check className="h-3 w-3" strokeWidth={2.8} aria-hidden="true" />
                        </span>
                        <span>Submit MU Ord. 229-A report</span>
                      </li>
                    </ul>
                  </div>

                  <p className="mt-5 text-[14.5px] leading-relaxed text-[#0e0e10]/85">
                    {upcomingRsvpHours > 0
                      ? `You RSVP'd for drives worth +${upcomingRsvpHours} hrs (+${formatPts(hoursToAictePoints(upcomingRsvpHours))} AICTE pts) once verified by Admin.`
                      : 'Awarded as up to 10 grace marks when your 120 hours and final report are approved.'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="mt-6 inline-flex min-h-[46px] w-fit items-center gap-2 rounded-full bg-[#0e0e10] px-5 text-[14px] font-semibold text-white transition-transform hover:scale-[1.03]"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>Export CSV record</span>
                </button>
              </article>
            </div>
          </section>

          {/* SECTION 4: #showcase — Merge 3D CSS Perspective Event Corridor */}
          <MergeEventTunnel />

          {/* SECTION 5: #events — Upcoming Events (RSVP only — Admin allots hours!) */}
          <section id="events" aria-labelledby="events-heading" className="scroll-mt-24 py-10 lg:py-16">
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
              <div>
                <span className="inline-flex rounded-full border-[1.5px] border-[#0e0e10] bg-white px-3.5 py-1 text-[12px] font-semibold">
                  Even Semester A.Y. 2026-27 · {upcomingEvents.length} upcoming drives
                </span>
                <h2
                  id="events-heading"
                  className="merge-font-display mt-4 text-[clamp(2.2rem,4.8vw,3.9rem)] text-[#0e0e10]"
                >
                  Pick a drive. Earn your hours.
                </h2>
                <p className="mt-3 max-w-[54ch] text-[15.5px] leading-relaxed text-[#575a62]">
                  Official tentative Even Semester schedule (Jan-Apr 2027). Dates may change as per EWT Field Co-ordinators. RSVP to save your spot; EWT Admin credits verified hours after you attend (4 hrs = 1 AICTE pt).
                </p>
              </div>

              <div className="flex shrink-0 flex-wrap gap-1.5 lg:flex-nowrap" role="group" aria-label="Filter upcoming events">
                {EVENT_FILTERS.map((f) => (
                  <button
                    key={f}
                    type="button"
                    aria-pressed={eventFilter === f}
                    onClick={() => setEventFilter(f)}
                    className={cn(
                      'min-h-[38px] whitespace-nowrap rounded-full border-[1.5px] px-4 text-[13px] font-bold tracking-[-0.015em] transition-colors',
                      eventFilter === f
                        ? 'border-[#0e0e10] bg-[#0e0e10] text-white'
                        : 'border-[#0e0e10]/18 bg-white text-[#0e0e10] hover:border-[#0e0e10]',
                    )}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-8 space-y-3">
              {filteredEvents.map((evt) => {
                const isJoined = rsvpIds.has(evt.id);
                const pts = hoursToAictePoints(evt.hours);
                return (
                  <motion.div
                    key={evt.id}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.25 }}
                    transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                    className="grid gap-2.5 lg:grid-cols-12"
                  >
                    {/* Left white pill — red horizontal strikethrough animates when RSVP'd */}
                    <div className="flex flex-col justify-center rounded-[28px] bg-white px-6 py-5 sm:px-8 lg:col-span-5 lg:rounded-full">
                      <div className="flex flex-nowrap items-center justify-between gap-2 text-[11.5px] font-medium text-[#575a62]">
                        <span className="min-w-0 truncate">
                          {evt.date} · {evt.location}
                        </span>
                        {evt.tentative && (
                          <span className="shrink-0 rounded-full bg-[#ffb300]/30 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.04em] text-[#0e0e10]">
                            Tentative
                          </span>
                        )}
                      </div>
                      <div className="relative mt-1.5 w-fit">
                        <span
                          className={cn(
                            'merge-font-display block text-[clamp(1.12rem,1.65vw,1.38rem)] leading-[1.08] transition-colors',
                            isJoined ? 'text-[#575a62]' : 'text-[#0e0e10]',
                          )}
                        >
                          {evt.title}
                        </span>
                        <span
                          aria-hidden="true"
                          data-active={isJoined ? 'true' : 'false'}
                          className="merge-strike-line"
                        />
                      </div>
                    </div>

                    {/* Right vivid color pill — hours/points value + RSVP only */}
                    <div
                      style={{ backgroundColor: evt.color }}
                      className="flex flex-col justify-between gap-4 rounded-[28px] px-6 py-5 text-[#0e0e10] sm:flex-row sm:items-center sm:px-8 lg:col-span-7 lg:rounded-full"
                    >
                      <div className="min-w-0">
                        <p className="merge-font-display text-[clamp(1.22rem,1.95vw,1.54rem)] tabular-nums">
                          +{evt.hours} hrs · +{formatPts(pts)} AICTE pts
                        </p>
                        <p className="mt-1.5 text-[13.5px] font-medium leading-snug text-[#0e0e10]/85">
                          {evt.note}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleToggleRsvp(evt)}
                        className={cn(
                          'merge-font-display inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-full px-5 text-[12.5px] tracking-[-0.015em] transition-transform hover:scale-[1.03]',
                          isJoined
                            ? 'bg-[#0e0e10] text-white'
                            : 'border-[1.5px] border-[#0e0e10] bg-white/95 text-[#0e0e10]',
                        )}
                      >
                        {isJoined && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                        <span>{isJoined ? 'Spot saved' : 'RSVP spot'}</span>
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </section>

          {/* SECTION 6: #log — Strictly Read-Only Activity Record (Allotted by EWT Admin) */}
          <section id="log" aria-labelledby="log-heading" className="scroll-mt-24 py-10 lg:py-16">
            <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
              <div className="rounded-[28px] bg-white p-6 sm:p-8 lg:col-span-8">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#0e0e10]/10 pb-5">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex rounded-full border-[1.5px] border-[#0e0e10] px-3 py-0.5 text-[11.5px] font-semibold">
                        Verified activity record
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#eef0f3] px-3 py-0.5 font-mono-label text-[11px] font-semibold text-[#575a62]">
                        <Lock className="h-3 w-3" aria-hidden="true" />
                        <span>Read-only · Allotted by Admin</span>
                      </span>
                    </div>
                    <h2 id="log-heading" className="merge-font-display mt-3 text-[clamp(1.9rem,3.4vw,2.7rem)] text-[#0e0e10]">
                      {totalHours} hrs · {formatPts(ewtAictePts)} EWT pts
                    </h2>
                    <p className="mt-1.5 text-[14px] text-[#575a62]">
                      Official TCET-EWT record imported from the chapter AICTE Hours Sheet (2026-27 · auto-computed at 4 hrs = 1 pt). Members cannot add or edit hours directly; EWT Admin updates this record after verifying attendance.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleExportCsv}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#0e0e10] px-5 text-[13.5px] font-semibold text-white transition-transform hover:scale-[1.03]"
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    <span>Export CSV</span>
                  </button>
                </div>

                <ul className="mt-4 divide-y divide-[#0e0e10]/10">
                  {member.activities.map((act) => (
                    <li
                      key={act.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-4"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-[15px] font-semibold text-[#0e0e10]">{act.title}</p>
                        <p className="mt-0.5 font-mono-label text-[11.5px] text-[#575a62]">
                          {act.category} · {act.date} · {act.source}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span
                          className={cn(
                            'rounded-full px-3 py-0.5 font-mono-label text-[11px] font-semibold',
                            act.verified
                              ? 'bg-[#22c35d]/22 text-[#0e0e10]'
                              : 'bg-[#ffb300]/30 text-[#0e0e10]',
                          )}
                        >
                          {act.verified ? 'Verified by Admin' : 'Pending'}
                        </span>
                        <span className="min-w-[96px] text-right font-mono-label text-[13px] font-semibold tabular-nums text-[#0e0e10]">
                          {act.hours}h · {formatPts(hoursToAictePoints(act.hours))}p
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>

                <div className="mt-6 rounded-[20px] bg-[#eef0f3] p-5 text-[13.5px] text-[#575a62]">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span>Spot a missing event or wrong hour count on your record?</span>
                    <button
                      type="button"
                      onClick={() => {
                        setShowCorrForm((v) => !v);
                        setCorrFeedback(null);
                      }}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#0e0e10] px-4 text-[12.5px] font-semibold text-white hover:bg-[#0e0e10]/85"
                    >
                      <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{showCorrForm ? 'Close form' : 'Request correction'}</span>
                    </button>
                  </div>

                  {showCorrForm && (
                    <form onSubmit={handleSubmitCorrection} className="mt-4 space-y-3 border-t border-black/10 pt-4 text-[#0e0e10]">
                      <div className="grid gap-3 sm:grid-cols-3">
                        <input
                          value={corrEvent}
                          onChange={(e) => setCorrEvent(e.target.value)}
                          placeholder="Event / drive name (e.g., Trishool 2.0)"
                          className="min-h-[40px] rounded-[10px] border border-black/15 bg-white px-3 text-[13.5px] sm:col-span-2"
                        />
                        <input
                          type="number"
                          min="0"
                          step="0.5"
                          value={corrHours}
                          onChange={(e) => setCorrHours(e.target.value)}
                          placeholder="Claimed hrs (optional)"
                          className="min-h-[40px] rounded-[10px] border border-black/15 bg-white px-3 text-[13.5px]"
                        />
                      </div>
                      <textarea
                        rows={3}
                        required
                        value={corrMessage}
                        onChange={(e) => setCorrMessage(e.target.value)}
                        placeholder="Briefly explain what needs correcting (date attended, role, screenshot reference, etc.)"
                        className="w-full rounded-[10px] border border-black/15 bg-white p-3 text-[13.5px]"
                      />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="submit"
                          className="inline-flex min-h-[40px] items-center rounded-full bg-[#ff5b37] px-5 text-[13px] font-semibold text-[#0e0e10]"
                        >
                          Send to Admin inbox
                        </button>
                        <a
                          href={`mailto:tcetewt@gmail.com?subject=${encodeURIComponent(`Hour record correction: ${member.rollNo} (${member.name})`)}`}
                          className="text-[12.5px] font-medium text-[#575a62] underline underline-offset-4 hover:text-[#0e0e10]"
                        >
                          Or email tcetewt@gmail.com
                        </a>
                      </div>
                      {corrFeedback && (
                        <p role="status" className="rounded-[10px] bg-white px-3 py-2 text-[13px] font-medium text-[#0e0e10]">
                          {corrFeedback}
                        </p>
                      )}
                    </form>
                  )}

                  {myCorrections.length > 0 && (
                    <ul className="mt-4 space-y-2 border-t border-black/10 pt-4">
                      {myCorrections.slice(0, 5).map((req) => (
                        <li key={req.id} className="rounded-[12px] bg-white px-3.5 py-2.5 text-[12.5px] text-[#0e0e10]">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-semibold">{req.eventTitle}</span>
                            <span
                              className={cn(
                                'rounded-full px-2.5 py-0.5 font-mono-label text-[11px] font-semibold capitalize',
                                req.status === 'pending'
                                  ? 'bg-[#ffb300]/35'
                                  : req.status === 'resolved'
                                    ? 'bg-[#22c35d]/25'
                                    : 'bg-[#ff5b37]/25',
                              )}
                            >
                              {req.status}
                            </span>
                          </div>
                          {req.adminNote && (
                            <p className="mt-1 text-[#575a62]">Admin reply: {req.adminNote}</p>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              {/* Right sidebar card: Ord. 229-A Checklist & Project summary */}
              <aside className="space-y-4 lg:col-span-4">
                <div className="rounded-[28px] bg-[#0e0e10] p-6 text-white sm:p-7">
                  <p className="font-mono-label text-[11.5px] uppercase tracking-[0.06em] text-[#ffb300]">
                    10-Mark Exam Benefit
                  </p>
                  <h3 className="merge-font-display mt-2 text-[24px] text-white">
                    MU Ord. 229-A
                  </h3>
                  <ul className="mt-5 space-y-3 text-[14px] text-white/85">
                    <li className="flex items-start gap-2.5">
                      <span
                        className={cn(
                          'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full',
                          graceUnlocked ? 'bg-[#22c35d] text-[#0e0e10]' : 'bg-white/25 text-white',
                        )}
                      >
                        <Check className="h-3 w-3" strokeWidth={2.8} aria-hidden="true" />
                      </span>
                      <span>
                        {graceUnlocked
                          ? `120+ hours reached (${totalHours} hrs)`
                          : `${DLLE_TARGET_HOURS - totalHours} hours remaining to reach 120`}
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#ffb300] text-[#0e0e10]">
                        <Check className="h-3 w-3" strokeWidth={2.8} aria-hidden="true" />
                      </span>
                      <span>Project: {member.dlleProject}</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#3d84f7] text-[#0e0e10]">
                        <Check className="h-3 w-3" strokeWidth={2.8} aria-hidden="true" />
                      </span>
                      <span>No NSS, NCC, or Sports claim in the same academic year</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#ff5b37] text-[#0e0e10]">
                        <Lock className="h-3 w-3" strokeWidth={2.4} aria-hidden="true" />
                      </span>
                      <span>All hours are allotted and signed off by EWT Admin</span>
                    </li>
                  </ul>
                  <div className="mt-6 flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={handleExportCsv}
                      className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-white px-5 text-[14px] font-semibold text-[#0e0e10] hover:bg-[#eef0f3]"
                    >
                      <Download className="h-4 w-4" aria-hidden="true" />
                      <span>Download report CSV</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowPwForm((v) => !v);
                        setPwFeedback(null);
                      }}
                      className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-full border border-white/25 px-5 text-[13px] font-medium text-white hover:bg-white/10"
                    >
                      <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{showPwForm ? 'Close password form' : 'Change password'}</span>
                    </button>
                    {showPwForm && (
                      <form onSubmit={handleChangePassword} className="space-y-2.5 rounded-[18px] bg-white/10 p-4 text-left">
                        <input
                          type="password"
                          required
                          autoComplete="current-password"
                          value={curPw}
                          onChange={(e) => setCurPw(e.target.value)}
                          placeholder="Current password"
                          className="min-h-[38px] w-full rounded-[10px] border border-white/20 bg-white/95 px-3 text-[13px] text-[#0e0e10]"
                        />
                        <input
                          type="password"
                          required
                          minLength={8}
                          autoComplete="new-password"
                          value={newPw}
                          onChange={(e) => setNewPw(e.target.value)}
                          placeholder="New password (min 8 chars)"
                          className="min-h-[38px] w-full rounded-[10px] border border-white/20 bg-white/95 px-3 text-[13px] text-[#0e0e10]"
                        />
                        <input
                          type="password"
                          required
                          minLength={8}
                          autoComplete="new-password"
                          value={confirmPw}
                          onChange={(e) => setConfirmPw(e.target.value)}
                          placeholder="Confirm new password"
                          className="min-h-[38px] w-full rounded-[10px] border border-white/20 bg-white/95 px-3 text-[13px] text-[#0e0e10]"
                        />
                        <button
                          type="submit"
                          disabled={pwBusy}
                          className="min-h-[38px] w-full rounded-full bg-[#ffb300] px-4 text-[13px] font-semibold text-[#0e0e10] disabled:opacity-50"
                        >
                          {pwBusy ? 'Updating…' : 'Update password'}
                        </button>
                        {pwFeedback && (
                          <p
                            role="status"
                            className={cn(
                              'rounded-[10px] px-3 py-2 text-[12px] font-medium',
                              pwFeedback.ok ? 'bg-[#22c35d]/25 text-white' : 'bg-[#ff5b37]/35 text-white',
                            )}
                          >
                            {pwFeedback.text}
                          </p>
                        )}
                      </form>
                    )}
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-full border border-white/25 px-5 text-[13px] font-medium text-white/85 hover:bg-white/10"
                    >
                      <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Switch / sign out member</span>
                    </button>
                  </div>
                </div>
              </aside>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
