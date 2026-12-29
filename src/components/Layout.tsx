import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowUpRight,
  BookOpen,
  BookText,
  CalendarClock,
  ChevronDown,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import { BrandLockup } from '@/components/BookLogo';
import { BlankLastPage } from '@/components/BlankLastPage';
import { JoinSpreadSection } from '@/components/JoinSpreadSection';
import { ConnectFlipLinks } from '@/components/ui/flip-links';
import type { NavItem } from '@/components/ui/tubelight-navbar';
import { useSnapshot } from '@/hooks/useSnapshot';
import { useSmoothScroll } from '@/hooks/useSmoothScroll';
import { cn } from '@/lib/utils';

const ROUTE_PREFETCH: Record<string, () => Promise<unknown>> = {
  '/programmes': () => import('@/pages/WorkHubPage'),
  '/upcoming': () => import('@/pages/UpcomingEventsPage'),
  '/team': () => import('@/pages/TeamPage'),
  '/epiphany': () => import('@/pages/EpiphanyPage'),
  '/join': () => import('@/pages/JoinPage'),
  '/member': () => import('@/pages/MemberPortalPage'),
  '/admin': () => import('@/pages/AdminPage'),
};

const TOP_NAV: readonly (NavItem & { shortName: string; tabletName: string })[] = [
  { name: 'Work & Events', tabletName: 'Work', shortName: 'Work', url: '/programmes', icon: BookOpen },
  { name: 'Upcoming Events', tabletName: 'Upcoming', shortName: 'Next', url: '/upcoming', icon: CalendarClock },
  { name: 'Team', tabletName: 'Team', shortName: 'Team', url: '/team', icon: Users },
  { name: 'Epiphany', tabletName: 'Epiphany', shortName: 'Mag', url: '/epiphany', icon: BookText },
];

type PillBox = { x: number; y: number; width: number; height: number };

const NAV_PILL_TRANSITION =
  'transform 360ms cubic-bezier(0.22, 1, 0.36, 1), width 360ms cubic-bezier(0.22, 1, 0.36, 1), height 240ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease-out';

const NAV_HOVER_TRANSITION =
  'transform 260ms cubic-bezier(0.22, 1, 0.36, 1), width 260ms cubic-bezier(0.22, 1, 0.36, 1), height 200ms cubic-bezier(0.22, 1, 0.36, 1), opacity 150ms ease-out';

function resolveActiveNavUrl(pathname: string): string | null {
  if (
    pathname === '/programmes' ||
    pathname.startsWith('/stories') ||
    pathname === '/calendar'
  ) {
    return '/programmes';
  }
  const match = TOP_NAV.find(
    (item) => pathname === item.url || (item.url !== '/' && pathname.startsWith(`${item.url}/`)),
  );
  return match?.url ?? null;
}

const FOOTER_GROUPS = [
  {
    heading: 'Explore',
    links: [
      ['/programmes', 'Our work'],
      ['/upcoming', 'Upcoming events'],
      ['/stories', 'Stories'],
      ['/calendar', 'Calendar'],
      ['/epiphany', 'Epiphany'],
    ],
  },
  {
    heading: 'Chapter',
    links: [
      ['/about', 'About'],
      ['/team', 'Team'],
      ['/wada', 'Wada chapter'],
      ['/admin', 'Admin gate'],
    ],
  },
  {
    heading: 'Participate',
    links: [
      ['/passport', 'Passport'],
      ['/contact', 'Contact'],
      ['/join', 'Join in 5 fields'],
    ],
  },
] as const;

interface LayoutProps {
  children: ReactNode;
  hideBlankPage?: boolean;
}

export function Layout({ children, hideBlankPage = false }: LayoutProps) {
  const { pathname, hash } = useLocation();
  const snapshot = useSnapshot();
  const [loginOpen, setLoginOpen] = useState(false);
  const [navScrolled, setNavScrolled] = useState(false);
  const [optimisticUrl, setOptimisticUrl] = useState<string | null>(null);
  const [hoveredUrl, setHoveredUrl] = useState<string | null>(null);
  const [activePill, setActivePill] = useState<PillBox | null>(null);
  const [hoverPill, setHoverPill] = useState<PillBox | null>(null);
  const [pillAnimated, setPillAnimated] = useState(false);
  const loginRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const tabRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const lenisRef = useSmoothScroll();

  const routeActiveUrl = useMemo(() => resolveActiveNavUrl(pathname), [pathname]);
  const visualActiveUrl = optimisticUrl ?? routeActiveUrl;

  const measureTab = useCallback((url: string | null): PillBox | null => {
    if (!url) return null;
    const navEl = navRef.current;
    const tabEl = tabRefs.current[url];
    if (!navEl || !tabEl) return null;
    const navRect = navEl.getBoundingClientRect();
    const tabRect = tabEl.getBoundingClientRect();
    return {
      x: Math.round((tabRect.left - navRect.left) * 100) / 100,
      y: Math.round((tabRect.top - navRect.top) * 100) / 100,
      width: Math.round(tabRect.width * 100) / 100,
      height: Math.round(tabRect.height * 100) / 100,
    };
  }, []);

  // Clear optimistic selection as soon as the router lands on the new path
  useEffect(() => {
    setOptimisticUrl(null);
  }, [pathname]);

  // Measure active pill cleanly on route changes, font load, and viewport resizes
  useLayoutEffect(() => {
    if (!visualActiveUrl) return;
    const next = measureTab(visualActiveUrl);
    if (!next) return;
    setActivePill(next);
    if (!pillAnimated) {
      const raf = requestAnimationFrame(() => setPillAnimated(true));
      return () => cancelAnimationFrame(raf);
    }
  }, [visualActiveUrl, measureTab, pillAnimated]);

  useEffect(() => {
    const navEl = navRef.current;
    if (!navEl) return;
    const sync = () => {
      if (visualActiveUrl) {
        const next = measureTab(visualActiveUrl);
        if (next) setActivePill(next);
      }
      if (hoveredUrl) {
        const nextHover = measureTab(hoveredUrl);
        if (nextHover) setHoverPill(nextHover);
      }
    };
    const ro = new ResizeObserver(sync);
    ro.observe(navEl);
    window.addEventListener('resize', sync);
    document.fonts?.ready?.then(sync).catch(() => {});
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', sync);
    };
  }, [visualActiveUrl, hoveredUrl, measureTab]);

  useLayoutEffect(() => {
    if (!hoveredUrl) return;
    const nextHover = measureTab(hoveredUrl);
    if (nextHover) setHoverPill(nextHover);
  }, [hoveredUrl, measureTab]);

  useEffect(() => {
    setLoginOpen(false);
    setNavScrolled(false);
    if (hash) {
      const targetId = hash.slice(1);
      let attempts = 0;
      let timer = 0;
      const tryScroll = () => {
        const el = document.getElementById(targetId);
        if (el) {
          if (lenisRef.current) {
            lenisRef.current.scrollTo(el, { duration: 0.9 });
          } else {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
          return;
        }
        if (attempts < 15) {
          attempts += 1;
          timer = window.setTimeout(tryScroll, 80);
        }
      };
      tryScroll();
      return () => window.clearTimeout(timer);
    }
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [pathname, hash, lenisRef]);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      setNavScrolled(window.scrollY > 32);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    if (!loginOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (loginRef.current && !loginRef.current.contains(e.target as Node)) {
        setLoginOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLoginOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [loginOpen]);

  return (
    <div className="relative min-h-svh bg-cream text-espresso">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>

      {/* Unified floating white pill navbar pinned and always visible across every page */}
      <header
        data-scrolled={navScrolled ? 'true' : 'false'}
        className="smart-header pointer-events-none fixed inset-x-0 top-0 z-40 border-b-0 px-1 pt-[max(0.75rem,env(safe-area-inset-top))] min-[360px]:px-1.5 sm:px-5 sm:pt-[max(1rem,env(safe-area-inset-top))] lg:px-6"
      >
        <div
          className={cn(
            'pointer-events-auto relative mx-auto flex h-[44px] max-w-[1140px] items-center justify-between gap-0.5 rounded-full bg-[#FFFFFF] pl-1 pr-0.5 text-[#141414] ring-1 ring-[#141414]/8 transition-shadow duration-300 min-[360px]:h-[46px] min-[360px]:pl-1.5 min-[360px]:pr-1 sm:h-[58px] sm:gap-2 sm:pl-2.5 sm:pr-1.5 lg:h-[60px] lg:gap-3 lg:pl-3 lg:pr-2',
            navScrolled
              ? 'shadow-[0_18px_46px_rgba(0,0,0,0.28)]'
              : 'shadow-[0_12px_34px_rgba(0,0,0,0.18)]',
          )}
        >
          <Link
            to="/"
            onPointerDown={() => setOptimisticUrl(null)}
            aria-label={`${snapshot.site.name}, back to home`}
            className="inline-flex shrink-0 items-center rounded-full px-0.5 py-1 transition-opacity hover:opacity-80 active:scale-[0.96] sm:px-1.5 lg:px-2 [-webkit-tap-highlight-color:transparent]"
          >
            <img
              src="/images/brand/ewt-logo.png"
              alt="EWT TCET Extension Work Team"
              width={168}
              height={78}
              decoding="async"
              className="h-[17px] w-auto shrink-0 object-contain min-[360px]:h-[20px] min-[390px]:h-[22px] sm:h-[34px] lg:h-[42px]"
            />
          </Link>

          <nav
            ref={navRef}
            aria-label="Primary navigation"
            onMouseLeave={() => setHoveredUrl(null)}
            className="relative isolate flex shrink-0 items-center gap-0 md:gap-0.5 lg:gap-1"
          >
            {/* Desktop soft magnetic hover pill gliding effortlessly between tabs */}
            {hoverPill && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-0 top-0 -z-20 hidden rounded-full bg-[#141414]/[0.05] md:block"
                style={{
                  transform: `translate3d(${hoverPill.x}px, ${hoverPill.y}px, 0)`,
                  width: `${hoverPill.width}px`,
                  height: `${hoverPill.height}px`,
                  opacity: hoveredUrl && hoveredUrl !== visualActiveUrl ? 1 : 0,
                  transition: NAV_HOVER_TRANSITION,
                  willChange: 'transform, width, opacity',
                }}
              />
            )}

            {/* Shared compositor-gliding active pill (zero JS freeze during lazy route loads!) */}
            {activePill && (
              <span
                data-nav-active-pill="true"
                aria-hidden="true"
                className="pointer-events-none absolute left-0 top-0 -z-10 rounded-full bg-[#141414]/[0.095] shadow-[inset_0_0_0_1px_rgba(20,20,20,0.06)]"
                style={{
                  transform: `translate3d(${activePill.x}px, ${activePill.y}px, 0)`,
                  width: `${activePill.width}px`,
                  height: `${activePill.height}px`,
                  opacity: visualActiveUrl ? 1 : 0,
                  transition: pillAnimated ? NAV_PILL_TRANSITION : 'none',
                  willChange: 'transform, width, opacity',
                }}
              />
            )}

            {TOP_NAV.map((item) => {
              const active = visualActiveUrl === item.url;
              return (
                <Link
                  key={item.url}
                  ref={(el) => {
                    tabRefs.current[item.url] = el;
                  }}
                  to={item.url}
                  onPointerDown={() => setOptimisticUrl(item.url)}
                  onMouseEnter={() => {
                    setHoveredUrl(item.url);
                    ROUTE_PREFETCH[item.url]?.();
                  }}
                  onFocus={() => ROUTE_PREFETCH[item.url]?.()}
                  aria-current={routeActiveUrl === item.url ? 'page' : undefined}
                  className={cn(
                    'relative inline-flex h-[30px] shrink-0 touch-manipulation select-none items-center justify-center whitespace-nowrap rounded-full px-1 text-[10.5px] font-medium transition-[color,transform] duration-150 ease-out active:scale-[0.95] min-[360px]:h-[32px] min-[360px]:px-1.5 min-[360px]:text-[11px] min-[390px]:px-2 min-[390px]:text-[11.5px] sm:h-[36px] sm:px-3 sm:text-[13px] md:h-[38px] md:px-3.5 md:text-[13.5px] lg:h-[40px] lg:px-4 lg:text-[14px] [-webkit-tap-highlight-color:transparent]',
                    active
                      ? 'text-[#141414]'
                      : 'text-[#141414]/65 hover:text-[#141414]',
                  )}
                >
                  <span className="md:hidden">{item.shortName}</span>
                  <span className="hidden md:inline lg:hidden">{item.tabletName}</span>
                  <span className="hidden lg:inline">{item.name}</span>
                </Link>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-1 sm:gap-1.5 lg:gap-2">
            {/* Sleek Login dropdown pill inside the floating navbar (Member / Admin) */}
            <div ref={loginRef} className="sm:relative">
              <button
                type="button"
                aria-expanded={loginOpen}
                aria-haspopup="menu"
                onClick={() => setLoginOpen((v) => !v)}
                onMouseEnter={() => {
                  ROUTE_PREFETCH['/member']?.();
                  ROUTE_PREFETCH['/admin']?.();
                }}
                className={cn(
                  'inline-flex h-[28px] items-center gap-0.5 rounded-full bg-[#141414] px-1.5 text-[10px] font-semibold text-[#FFFFFF] transition-colors hover:bg-[#232323] min-[360px]:h-[30px] min-[360px]:px-2 min-[360px]:text-[10.5px] min-[390px]:h-[32px] min-[390px]:px-2.5 min-[390px]:text-[11.5px] sm:h-[40px] sm:gap-1.5 sm:px-3.5 sm:text-[13.5px] sm:font-medium lg:h-[44px] lg:px-4 lg:text-[14px]',
                  pathname !== '/member' &&
                    pathname !== '/admin' &&
                    'sm:border sm:border-[#141414]/14 sm:bg-[#F5F4F0] sm:text-[#141414] sm:hover:bg-[#EAE8E1]',
                )}
              >
                <span>Login</span>
                <ChevronDown
                  className={cn('h-3 w-3 transition-transform duration-200 sm:h-4 sm:w-4', loginOpen && 'rotate-180')}
                  aria-hidden="true"
                />
              </button>

              {loginOpen && (
                <div
                  role="menu"
                  aria-label="Login options"
                  className="absolute right-0 top-[calc(100%+10px)] z-50 w-[min(264px,calc(100vw-24px))] origin-top-right overflow-hidden rounded-[22px] border border-[#141414]/10 bg-[#FFFFFF] p-2 text-[#141414] shadow-[0_24px_60px_rgba(0,0,0,0.22)]"
                >
                  <Link
                    role="menuitem"
                    to="/member"
                    onClick={() => setLoginOpen(false)}
                    onMouseEnter={() => ROUTE_PREFETCH['/member']?.()}
                    className="group flex items-start gap-3 rounded-[16px] p-3 transition-colors hover:bg-[#EEF0F3]"
                  >
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-[#3d84f7] text-[#0e0e10]">
                      <UserCheck className="h-4.5 w-4.5" strokeWidth={2.2} aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between text-[14px] font-semibold text-[#0e0e10]">
                        <span>Login as Member</span>
                        <ArrowUpRight className="h-3.5 w-3.5 opacity-60 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                      </span>
                      <span className="mt-0.5 block text-[12px] leading-snug text-[#575a62]">
                        120 hrs, AICTE pts &amp; upcoming drives
                      </span>
                    </span>
                  </Link>

                  <Link
                    role="menuitem"
                    to="/admin"
                    onClick={() => setLoginOpen(false)}
                    onMouseEnter={() => ROUTE_PREFETCH['/admin']?.()}
                    className="group mt-1 flex items-start gap-3 rounded-[16px] p-3 transition-colors hover:bg-[#EEF0F3]"
                  >
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-[#ffb300] text-[#0e0e10]">
                      <ShieldCheck className="h-4.5 w-4.5" strokeWidth={2.2} aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between text-[14px] font-semibold text-[#0e0e10]">
                        <span>Login as Admin</span>
                        <ArrowUpRight className="h-3.5 w-3.5 opacity-60 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                      </span>
                      <span className="mt-0.5 block text-[12px] leading-snug text-[#575a62]">
                        Site editor &amp; verification gate
                      </span>
                    </span>
                  </Link>
                </div>
              )}
            </div>

            <Link
              to="/join"
              onMouseEnter={() => ROUTE_PREFETCH['/join']?.()}
              onFocus={() => ROUTE_PREFETCH['/join']?.()}
              className="kf-cta-btn kf-cta-dark kf-cta-nav-compact !min-h-[28px] !gap-0.5 !py-0.5 !pl-1.5 !pr-0.5 !text-[10px] min-[360px]:!min-h-[30px] min-[360px]:!gap-1 min-[360px]:!pl-2 min-[360px]:!text-[10.5px] min-[390px]:!min-h-[32px] min-[390px]:!pl-2.5 min-[390px]:!text-[11.5px] sm:!min-h-[42px] sm:!gap-2.5 sm:!py-1 sm:!pl-4 sm:!pr-1 sm:!text-[13.5px] lg:!min-h-[46px] lg:!gap-3.5 lg:!py-[5px] lg:!pl-[22px] lg:!pr-[5px] lg:!text-[14px]"
            >
              <span className="kf-cta-label">
                <span>
                  <span className="lg:hidden">Join</span>
                  <span className="hidden lg:inline">Join us</span>
                </span>
                <span aria-hidden="true">
                  <span className="lg:hidden">Join</span>
                  <span className="hidden lg:inline">Join us</span>
                </span>
              </span>
              <span className="kf-cta-circle !h-[22px] !w-[22px] min-[360px]:!h-[24px] min-[360px]:!w-[24px] min-[390px]:!h-[26px] min-[390px]:!w-[26px] sm:!h-[34px] sm:!w-[34px] lg:!h-[36px] lg:!w-[36px]" aria-hidden="true">
                <ArrowUpRight className="kf-cta-arrow kf-cta-arrow-out !h-[12px] !w-[12px] sm:!h-[15px] sm:!w-[15px]" strokeWidth={2.2} />
                <ArrowUpRight className="kf-cta-arrow kf-cta-arrow-in !h-[12px] !w-[12px] sm:!h-[15px] sm:!w-[15px]" strokeWidth={2.2} />
              </span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main content (top padding clears fixed pill navbar on non-dark-hero routes) */}
      <main
        id="main-content"
        className={
          pathname === '/team' ||
          pathname === '/about' ||
          pathname === '/epiphany' ||
          pathname === '/passport' ||
          pathname === '/programmes' ||
          pathname === '/stories' ||
          pathname === '/calendar' ||
          pathname === '/upcoming' ||
          pathname === '/member' ||
          pathname === '/admin'
            ? undefined
            : 'pt-[78px] sm:pt-[90px]'
        }
      >
        {children}
        {!hideBlankPage && <BlankLastPage />}
      </main>

      {/* Full-bleed Espresso Connect Flip Links band followed by Come in. Join spread on every public page */}
      <div className="relative z-[35]">
        {pathname !== '/admin' && (
          <>
            <ConnectFlipLinks
              email={snapshot.site.email}
              instagram={snapshot.site.instagram}
              instagramUrl={snapshot.site.instagramUrl}
              linkedin={snapshot.site.linkedin}
              linkedinUrl={snapshot.site.linkedinUrl}
              heading={`Connect with ${snapshot.site.shortName}`}
              tone="dark"
              bleed
            />
            {pathname !== '/join' && pathname !== '/member' && <JoinSpreadSection />}
          </>
        )}

        {/* Warm airy cream footer */}
        <footer className="border-t border-rule bg-cream text-espresso">
          <div className="spread py-14 lg:py-16">
            <div className="grid gap-10 md:grid-cols-12 md:items-start">
              <div className="md:col-span-5">
                <Link
                  to="/"
                  aria-label="Thakur College of Engineering and Technology, EWT Students' Chapter, back to home"
                  className="inline-flex items-center"
                >
                  <BrandLockup size="lg" />
                </Link>
                <p className="mt-4 max-w-[38ch] text-[15px] leading-relaxed text-ink-2">
                  {snapshot.site.tagline}. A UGC Lifelong Learning and Extension student chapter at Thakur College of Engineering and Technology, Mumbai.
                </p>
              </div>

              <nav
                aria-label="Footer navigation"
                className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:col-span-7"
              >
                {FOOTER_GROUPS.map((group) => (
                  <div key={group.heading}>
                    <p className="font-mono-label text-[13px] text-brass-ink">
                      {group.heading}
                    </p>
                    <ul className="mt-3 space-y-1">
                      {group.links.map(([href, label]) => (
                        <li key={href}>
                          <Link
                            to={href}
                            className="inline-flex min-h-[36px] items-center text-[15px] text-ink-2 transition-colors duration-150 hover:text-espresso"
                          >
                            {label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </nav>
            </div>

            <div className="mt-12 flex flex-col justify-between gap-3 border-t border-rule pt-6 text-[13px] text-ink-2 sm:flex-row sm:items-center">
              <p>A Block, Thakur Educational Campus, Thakur Village, Kandivali East, Mumbai 400101</p>
              <p className="font-mono-label">Issues · Innovation · Impact · Vol. 2026-27</p>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
