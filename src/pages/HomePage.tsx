import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Plus } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useSnapshot } from '@/hooks/useSnapshot';
import { useSiteContent } from '@/lib/cms-store';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useMobileAutoScroll } from '@/hooks/useMobileRibbon';
import { SourceChip } from '@/components/SourceChip';
import { ScrollMorphHero, type ScrollMorphItem } from '@/components/ui/scroll-morph-hero';
import { cn } from '@/lib/utils';

gsap.registerPlugin(ScrollTrigger);

const STEPS = [
  {
    step: 'Step 1',
    title: 'Pick one Saturday',
    body: 'Browse 19 tentative even-semester rows and 12 completed odd-semester drives on the calendar.',
    shape: 'circle',
    color: 'bg-mustard',
  },
  {
    step: 'Step 2',
    title: 'Show up on campus',
    body: 'Meet volunteers at TCET A Block or head straight to the partner school gate.',
    shape: 'arch',
    color: 'bg-coral',
  },
  {
    step: 'Step 3',
    title: 'Teach, paint, or perform',
    body: 'Help with homework, art mornings, awareness plays, or campus outreach stalls.',
    shape: 'diamond',
    color: 'bg-sky-chip',
  },
  {
    step: 'Step 4',
    title: 'Recorded in print',
    body: 'Every drive lands in Epiphany Vol. 8.1 with dates, partners, and page citations.',
    shape: 'quarter',
    color: 'bg-sage-chip',
  },
] as const;

const FOCUS_CARDS = [
  {
    title: 'Weekend schools',
    body: 'Steady homework help and classroom games at Vidya Vikas and Matrubhumi School.',
    img: '/images/p35_x2859.webp',
    alt: 'Smiling Vidya Vikas School student seated in class during a weekend session',
    mask: 'cutout-arch',
    to: '/stories/school-visits',
  },
  {
    title: 'Writing and print',
    body: 'Student essays and posters from Pen & Pixel collected inside Epiphany Vol. 8.1.',
    img: '/images/p36_x2868.webp',
    alt: 'Pen and Pixel winners holding certificates beside the competition smartboard',
    mask: 'cutout-circle',
    to: '/stories/pen-and-pixel',
  },
  {
    title: 'Art and livelihoods',
    body: 'Handmade rakhis with Seva Vivek and Ganesha sketching with Save Art Foundation.',
    img: '/images/p37_x2873.webp',
    alt: 'TCET volunteers browsing handmade rakhis at the Seva Vivek lobby stall',
    mask: 'cutout-qtr-tr',
    to: '/stories/rakhi-stall',
  },
  {
    title: 'City and campus',
    body: 'TSDW awareness plays, Tiranga Rally, and Bhajan Sandhya at Gateway of India.',
    img: '/images/p41_x2896.webp',
    alt: 'TCET-EWT volunteers gathered at the Gateway of India for Bhajan Sandhya',
    mask: 'cutout-qtr-tl',
    to: '/stories/bhajan-sandhya',
  },
] as const;

const CHAPTER_ROWS = [
  {
    title: 'Karnival pre-membership event',
    body: 'Campus kickoff with foot bowling, ring toss, karaoke, stand-up comedy, and music to welcome new students into the chapter.',
    meta: '3 Jul 2026 · p.31',
    img: '/images/p31_x2827.webp',
    alt: 'EWT volunteers speaking on stage during Karnival',
    to: '/stories/karnival',
  },
  {
    title: 'EWT orientation',
    body: 'Dr. Ela Agarkar, Dr. Nidhi Tiwari, and Mr. Mahesh Biradar walked new volunteers through duties, extension goals, and semester roles.',
    meta: '24 Jul 2026 · p.34',
    img: '/images/p34_x2850.webp',
    alt: 'Faculty guides and newly joined EWT volunteers at orientation',
    to: '/stories/orientation',
  },
  {
    title: 'Pen & Pixel',
    body: 'Article writing and digital poster making on road safety, addiction, competitive exams, and AI in education. Entries filled pages 8 to 27.',
    meta: '7 Aug 2026 · p.36',
    img: '/images/drive/pen-pixel-lab.webp',
    alt: 'Students designing digital posters in the computer lab during Pen and Pixel',
    to: '/stories/pen-and-pixel',
  },
  {
    title: 'Rakhi stall with Seva Vivek',
    body: 'A TCET Lobby stall displaying and selling handmade rakhis crafted by tribal women, connecting campus buyers directly with rural artisans.',
    meta: '21 Aug 2026 · p.37',
    img: '/images/drive/rakhi-stall-lobby.webp',
    alt: 'Students browsing handmade rakhis at the sunlit TCET lobby stall with Seva Vivek',
    to: '/stories/rakhi-stall',
  },
  {
    title: 'Swachhata Pakhwada',
    body: 'A cleanliness and sustainability session at Matrubhumi School featuring the hands-on Clean Classroom activity and student artworks.',
    meta: 'Sep 2026 · p.38',
    img: '/images/drive/swachhata-drawings.webp',
    alt: 'Students holding their Ganesha drawings high during Swachhata Pakhwada',
    to: '/stories/swachhata-pakhwada',
  },
  {
    title: 'Bhajan Sandhya',
    body: 'Eight student singers represented TCET-EWT at the Mumbai University musical evening at the Gateway of India on 1 October 2026.',
    meta: '1 Oct 2026 · p.41',
    img: '/images/p41_x2896.webp',
    alt: 'Volunteers gathered in front of the Gateway of India',
    to: '/stories/bhajan-sandhya',
  },
] as const;

interface TeamSpotlightItem {
  name: string;
  role: string;
  img: string;
  alt: string;
  mask: string;
  dot: string;
  to: string;
  imgClass?: string;
  lightFrame?: boolean;
}

const TEAM_SPOTLIGHT: readonly TeamSpotlightItem[] = [
  {
    name: 'Dr. Nidhi Tiwari',
    role: 'Programme Officer, ES&H · Epiphany p.6',
    img: '/images/team/faculty-nidhi-tiwari.webp',
    alt: 'Dr. Nidhi Tiwari, TCET-EWT Programme Officer and Assistant Professor',
    mask: 'cutout-circle',
    dot: 'bg-orchid-chip',
    to: '/team#faculty',
    imgClass: 'object-cover object-[50%_16%]',
  },
  {
    name: 'Mr. Mahesh Biradar',
    role: 'Programme Officer, ES&H · Epiphany p.7',
    img: '/images/team/faculty-mahesh-biradar.webp',
    alt: 'Mr. Mahesh Biradar, TCET-EWT Programme Officer and Assistant Professor',
    mask: 'cutout-qtr-tl',
    dot: 'bg-sky-chip',
    to: '/team#faculty',
    imgClass: 'object-cover object-[50%_18%]',
    lightFrame: true,
  },
  {
    name: 'Soumili Das',
    role: 'President · Core 2026-27',
    img: '/images/team/mgr-soumili-das.webp?v=studio2',
    alt: 'Soumili Das, TCET-EWT President 2026-27 official Instagram reveal card',
    mask: 'cutout-qtr-tr',
    dot: 'bg-coral',
    to: '/team#leaders',
    imgClass: 'object-cover object-center',
  },
  {
    name: 'Harsh Singh',
    role: 'Vice President · Core 2026-27',
    img: '/images/team/mgr-harsh-singh.webp?v=studio2',
    alt: 'Harsh Singh, TCET-EWT Vice President 2026-27 official Instagram reveal card',
    mask: 'cutout-arch',
    dot: 'bg-mustard',
    to: '/team#leaders',
    imgClass: 'object-cover object-center',
  },
];

const MORPH_FRAMES: ScrollMorphItem[] = [
  { src: '/images/hero-editorial.webp', alt: 'Thirteen TCET-EWT 2026-27 volunteers behind illuminated EWT letters', title: 'The 2026-27 Team', meta: 'p.30', to: '/team' },
  { src: '/images/p31_x2827.webp', alt: 'EWT volunteers speaking on stage during Karnival', title: 'Karnival Kickoff', meta: '3 Jul · p.31', to: '/stories/karnival' },
  { src: '/images/p30_x2815.webp', alt: 'Core volunteers standing on the auditorium stage', title: 'Stage Crew', meta: 'p.30-31', to: '/stories/karnival' },
  { src: '/images/p30_x2814.webp', alt: 'EWT volunteer team in the brick courtyard', title: 'Trishool 3.0', meta: '17 Jul · p.32', to: '/stories/trishool-3' },
  { src: '/images/p33_x2847.webp', alt: 'Classroom briefing during July Membership Drive', title: 'Membership Drive', meta: '13 Jul · p.33', to: '/join' },
  { src: '/images/p33_x2848.webp', alt: 'Volunteers presenting EWT programmes in class', title: 'Campus Briefing', meta: '14 Jul · p.33', to: '/join' },
  { src: '/images/p34_x2850.webp', alt: 'Faculty guides and new volunteers at orientation', title: 'EWT Orientation', meta: '24 Jul · p.34', to: '/stories/orientation' },
  { src: '/images/p34_x2851.webp', alt: 'Orientation cohort under University of Mumbai slide', title: 'Extension Mandate', meta: '24 Jul · p.34', to: '/about' },
  { src: '/images/p35_x2858.webp', alt: 'Matrubhumi School students holding alphabet notebooks', title: 'Alphabet Notebooks', meta: 'p.35', to: '/stories/school-visits' },
  { src: '/images/p35_x2859.webp', alt: 'Smiling Vidya Vikas School student seated in class', title: 'Vidya Vikas Visit', meta: 'p.35', to: '/stories/school-visits' },
  { src: '/images/p28_x2806.webp', alt: 'Vidya Vikas School students colouring sketches together', title: 'Sketching Morning', meta: 'p.28', to: '/stories/school-visits' },
  { src: '/images/p36_x2868.webp', alt: 'Pen and Pixel winners holding certificates', title: 'Pen & Pixel', meta: '7 Aug · p.36', to: '/stories/pen-and-pixel' },
  { src: '/images/p36_x2869.webp', alt: 'Students writing longhand essays during Pen and Pixel', title: 'Article Writing', meta: '7 Aug · p.36', to: '/stories/pen-and-pixel' },
  { src: '/images/p36_x2870.webp', alt: 'Students designing digital posters in computer lab', title: 'Digital Posters', meta: '7 Aug · p.36', to: '/stories/pen-and-pixel' },
  { src: '/images/p37_x2873.webp', alt: 'Students browsing handmade rakhis at Seva Vivek stall', title: 'Rakhi Stall', meta: '21 Aug · p.37', to: '/stories/rakhi-stall' },
  { src: '/images/p38_swachhata_1.webp', alt: 'Volunteers and Matrubhumi students during Swachhata Pakhwada', title: 'Swachhata Pakhwada', meta: 'Sep · p.38', to: '/stories/swachhata-pakhwada' },
  { src: '/images/p38_swachhata_2.webp', alt: 'Volunteers presenting cleanliness slides on a laptop', title: 'Clean Classroom', meta: 'Sep · p.38', to: '/stories/swachhata-pakhwada' },
  { src: '/images/p39_x2888.webp', alt: 'Students displaying Ganesha drawings with Save Art Foundation', title: 'Save Art Visit', meta: 'Sep · p.39', to: '/stories/save-art-foundation' },
  { src: '/images/p40_x2892.webp', alt: 'Volunteers performing Anti-Ragging Week street play', title: 'TSDW Street Play', meta: '14 Aug · p.40', to: '/stories/awareness' },
  { src: '/images/p41_x2896.webp', alt: 'Eight EWT singers at Gateway of India for Bhajan Sandhya', title: 'Bhajan Sandhya', meta: '1 Oct · p.41', to: '/stories/bhajan-sandhya' },
];

const LEDGER_ROWS = [
  { label: 'Children reached each month', note: 'Published magazine claim, Epiphany p.3', value: '50 to 100' },
  { label: 'Dated Epiphany events', note: 'Documented across pages 31 to 41', value: '12' },
  { label: 'Even-semester calendar rows', note: 'Signed A.Y. 2026-27 tentative plan on /calendar', value: '19' },
  { label: 'Named core volunteers', note: 'Instagram reveal captions, 25 Sep 2026', value: '16' },
  { label: 'Pages in Epiphany Vol. 8.1', note: 'Readable in-site or 13.7 MB web PDF', value: '50' },
  { label: 'Chapters in the stamp book', note: 'Collect local stamps on /passport', value: '10' },
  { label: 'Cost to join TCET-EWT', note: 'Open to TCET students across branches', value: 'Free' },
] as const;

const FAQS = [
  {
    q: 'Who can join TCET-EWT?',
    a: 'Any student at Thakur College of Engineering and Technology across branches and years can join. Fill in the five fields below to save your note and email programme officers.',
  },
  {
    q: 'Do I have to commit every single weekend?',
    a: 'No. Pick one Saturday drive that fits your schedule on the calendar, RSVP in three fields, and export an .ics file straight to your phone.',
  },
  {
    q: 'Where can I read Epiphany Vol. 8.1?',
    a: 'All 50 pages are open right inside our in-site flipbook reader on /epiphany, with an article-to-drive index and a direct 13.7 MB PDF download.',
  },
  {
    q: 'Where does this site save my join form and passport stamps?',
    a: 'Everything stays locally in your browser on this device. No tracking, no pop-ups, and no paid tiers. When you want to send your join request, one button opens a prefilled email to tcetewt@gmail.com.',
  },
] as const;

function StepMark({ shape, color }: { shape: string; color: string }) {
  if (shape === 'circle') {
    return <span aria-hidden="true" className={cn('inline-block h-6 w-6 rounded-full', color)} />;
  }
  if (shape === 'arch') {
    return <span aria-hidden="true" className={cn('inline-block h-6 w-5 rounded-t-full', color)} />;
  }
  if (shape === 'diamond') {
    return <span aria-hidden="true" className={cn('inline-block h-5 w-5 rotate-45 rounded-[3px]', color)} />;
  }
  return <span aria-hidden="true" className={cn('inline-block h-6 w-6 rounded-tr-full', color)} />;
}

export default function HomePage() {
  const snapshot = useSnapshot();
  const cms = useSiteContent();
  const rootRef = useRef<HTMLDivElement>(null);
  const teamRailRef = useRef<HTMLUListElement>(null);
  const voicesRailRef = useRef<HTMLDivElement>(null);

  const liveLedgerRows = LEDGER_ROWS.map((row) => {
    if (row.label === 'Even-semester calendar rows') {
      return { ...row, value: String(cms.upcomingEvents.length) };
    }
    if (row.label === 'Dated Epiphany events') {
      return { ...row, value: String(cms.journeyChapters.length) };
    }
    if (row.label === 'Chapters in the stamp book') {
      return { ...row, value: String(cms.storyChapters.length) };
    }
    if (row.label === 'Named core volunteers') {
      return { ...row, value: String(cms.team.managers.length + cms.team.members.length) };
    }
    return row;
  });

  // Voices rail keeps gentle mobile auto-scroll; #team uses GPU CSS marquee below for 60fps zero-jitter glide
  useMobileAutoScroll(voicesRailRef, { maxWidth: 640, speedPxPerSec: 32, pauseAtEdgeMs: 1100, resumeIdleMs: 2200 });

  usePageMeta(
    'The Open Book',
    "TCET-EWT Students' Chapter in Mumbai. Weekend school visits, 12 dated drives, 16 core volunteers, all 50 pages of Epiphany Vol. 8.1, and a volunteer passport.",
  );

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !rootRef.current) return;

    const ctx = gsap.context(() => {
      // 1. Crisp opening stagger
      gsap.from('.hero-stagger', {
        y: 22,
        opacity: 0,
        duration: 0.7,
        stagger: 0.08,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
      });

      // 2. Burrow opening-door parallax on confetti shapes + expanding hero arch
      gsap.to('.confetti-a', {
        y: -70,
        x: -36,
        rotate: 18,
        ease: 'none',
        scrollTrigger: { trigger: '#opening', start: 'top top', end: 'bottom top', scrub: 0.6 },
      });
      gsap.to('.confetti-b', {
        y: 95,
        x: 34,
        rotate: 22,
        ease: 'none',
        scrollTrigger: { trigger: '#opening', start: 'top top', end: 'bottom top', scrub: 0.6 },
      });
      gsap.to('.confetti-c', {
        y: -52,
        rotate: 120,
        ease: 'none',
        scrollTrigger: { trigger: '#opening', start: 'top top', end: 'bottom top', scrub: 0.6 },
      });
      gsap.to('.confetti-d', {
        y: 78,
        rotate: 85,
        ease: 'none',
        scrollTrigger: { trigger: '#opening', start: 'top top', end: 'bottom top', scrub: 0.6 },
      });
      gsap.to('.confetti-e', {
        y: -64,
        x: 24,
        rotate: -40,
        ease: 'none',
        scrollTrigger: { trigger: '#opening', start: 'top top', end: 'bottom top', scrub: 0.6 },
      });
      gsap.fromTo(
        '.hero-arch-frame',
        { scale: 0.94, y: 28 },
        {
          scale: 1,
          y: 0,
          ease: 'none',
          scrollTrigger: { trigger: '.hero-arch-frame', start: 'top 95%', end: 'top 25%', scrub: 0.7 },
        },
      );

      // 3. Burrow doors-open scrub: both arches literally swing open from center
      const mm = gsap.matchMedia();
      mm.add('(min-width: 1024px)', () => {
        gsap.fromTo(
          '.door-left',
          { x: 96, rotate: -4 },
          {
            x: 0,
            rotate: 0,
            ease: 'none',
            scrollTrigger: { trigger: '#doors', start: 'top 88%', end: 'center 52%', scrub: 0.7 },
          },
        );
        gsap.fromTo(
          '.door-right',
          { x: -96, rotate: 4 },
          {
            x: 0,
            rotate: 0,
            ease: 'none',
            scrollTrigger: { trigger: '#doors', start: 'top 88%', end: 'center 52%', scrub: 0.7 },
          },
        );

        // 4. Burrow species-deal scrub: 4 focus cutouts deal outward from center
        const cards = gsap.utils.toArray<HTMLElement>('.deal-card');
        const offsets = [165, 55, -55, -165];
        const tilts = [-8, -3, 3, 8];
        cards.forEach((card, i) => {
          gsap.fromTo(
            card,
            { x: offsets[i] ?? 0, y: 42, rotate: tilts[i] ?? 0 },
            {
              x: 0,
              y: 0,
              rotate: 0,
              ease: 'none',
              scrollTrigger: { trigger: '#focus-strip', start: 'top 88%', end: 'center 50%', scrub: 0.7 },
            },
          );
        });
      });

      // Mobile & tablet tuned scroll choreography (doors swing, 2x2 focus fan-out)
      mm.add('(max-width: 1023px)', () => {
        gsap.fromTo(
          '.door-left',
          { x: 34, rotate: -3.5, scale: 0.95 },
          {
            x: 0,
            rotate: 0,
            scale: 1,
            ease: 'none',
            scrollTrigger: { trigger: '.door-left', start: 'top 92%', end: 'top 42%', scrub: 0.6 },
          },
        );
        gsap.fromTo(
          '.door-right',
          { x: -34, rotate: 3.5, scale: 0.95 },
          {
            x: 0,
            rotate: 0,
            scale: 1,
            ease: 'none',
            scrollTrigger: { trigger: '.door-right', start: 'top 92%', end: 'top 42%', scrub: 0.6 },
          },
        );

        const cards = gsap.utils.toArray<HTMLElement>('.deal-card');
        cards.forEach((card, i) => {
          const fromX = i % 2 === 0 ? -24 : 24;
          const fromRot = i % 2 === 0 ? -5 : 5;
          gsap.fromTo(
            card,
            { x: fromX, y: 26, rotate: fromRot, scale: 0.92 },
            {
              x: 0,
              y: 0,
              rotate: 0,
              scale: 1,
              ease: 'none',
              scrollTrigger: { trigger: card, start: 'top 95%', end: 'top 58%', scrub: 0.55 },
            },
          );
        });
      });

      // 6. Floating espresso shapes + rising giant coral arch
      gsap.to('.record-dot-a', {
        y: -50,
        rotate: 45,
        ease: 'none',
        scrollTrigger: { trigger: '#records', start: 'top bottom', end: 'bottom top', scrub: 0.8 },
      });
      gsap.to('.record-dot-b', {
        y: 44,
        rotate: -65,
        ease: 'none',
        scrollTrigger: { trigger: '#records', start: 'top bottom', end: 'bottom top', scrub: 0.8 },
      });

      // Gentle entrance on remaining editorial sections
      gsap.utils.toArray<HTMLElement>('.reveal-band').forEach((el) => {
        gsap.from(el, {
          y: 26,
          opacity: 0,
          duration: 0.6,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: el,
            start: 'top 86%',
            once: true,
          },
        });
      });
    }, rootRef);

    return () => ctx.revert();
  }, []);

  const soumiliQuote = snapshot.quotes.find((q) => q.id === 'soumili-das-p28') ?? snapshot.quotes[0];
  const harshQuote = snapshot.quotes.find((q) => q.id === 'harsh-singh-p42') ?? snapshot.quotes[1];

  return (
    <div ref={rootRef} className="overflow-x-clip bg-cream text-espresso">
      {/* 1. OPENING HERO + RISING ARCH PHOTO + 4-STEP ROW */}
      <section id="opening" aria-labelledby="hero-title" className="relative pt-5 sm:pt-10 lg:pt-14">
        {/* Flat playful matte geometric confetti framing the headline (zero glows, zero gradients) */}
        <div aria-hidden="true" className="pointer-events-none hidden md:block">
          <span className="confetti-a absolute left-[7%] top-[76px] h-14 w-14 rounded-full bg-mustard/90 will-change-transform" />
          <span className="confetti-b absolute right-[9%] top-[44px] h-14 w-24 rounded-t-full bg-coral will-change-transform" />
          <span className="confetti-c absolute left-[18%] top-[210px] h-10 w-10 rotate-45 rounded-[3px] bg-sky-chip will-change-transform" />
          <span className="confetti-d absolute right-[14%] top-[210px] h-12 w-12 will-change-transform">
            <span className="absolute left-1/2 top-0 h-12 w-3.5 -translate-x-1/2 rotate-12 bg-orchid-chip" />
            <span className="absolute left-0 top-1/2 h-3.5 w-12 -translate-y-1/2 rotate-12 bg-orchid-chip" />
          </span>
          <span className="confetti-e absolute right-[19%] top-[328px] h-8 w-8 -rotate-12 rounded-[3px] bg-mustard will-change-transform" />
        </div>

        <div className="spread relative z-10 text-center">
          <h1
            id="hero-title"
            className="hero-stagger mx-auto max-w-[20ch] font-sans text-[clamp(2rem,8.6vw,4.75rem)] font-medium leading-[1.06] tracking-[-0.035em] text-espresso lg:leading-[1.03]"
          >
            {cms.pages.home.headline}
          </h1>
          <p className="hero-stagger mx-auto mt-4 max-w-[52ch] text-[15.5px] leading-[1.52] text-ink-2 sm:mt-6 sm:text-[17px] sm:leading-[1.55]">
            {cms.pages.home.subtitle}
          </p>
          <div className="hero-stagger mt-6 flex flex-wrap items-center justify-center gap-2.5 sm:mt-8 sm:gap-3">
            <a href="#contact" className="btn-arch !min-h-[48px] !px-5 text-[14.5px] sm:!min-h-[52px] sm:!px-[26px] sm:text-[15px]">
              {cms.pages.home.primaryCta}
            </a>
            <Link to="/epiphany" className="btn-arch-inv !min-h-[48px] !px-5 text-[14.5px] sm:!min-h-[52px] sm:!px-[26px] sm:text-[15px]">
              {cms.pages.home.secondaryCta}
            </Link>
          </div>
        </div>

        {/* Giant curved hero photograph rising across the bottom of the opening screen */}
        <div className="spread relative z-10 mt-7 sm:mt-12 lg:mt-14">
          <div className="hero-arch-frame cutout-hero aspect-[16/10] w-full max-h-[600px] sm:aspect-[16/9] will-change-transform">
            <img
              src={snapshot.site.heroEditorial || snapshot.site.heroImage}
              alt="Thirteen TCET-EWT 2026-27 student volunteers smiling together behind illuminated white EWT letters"
              width={1200}
              height={750}
              fetchPriority="high"
              decoding="async"
              className="h-full w-full object-cover object-[50%_10%]"
            />
          </div>
        </div>

        {/* 4-step strip */}
        <div className="spread reveal-band py-12 sm:py-16 lg:py-24">
          <h2 className="text-center font-poster text-[clamp(2.2rem,4.5vw,3.9rem)] font-black uppercase leading-[0.92] tracking-[-0.01em] text-espresso">
            Come in. Here&apos;s how a{' '}
            <span className="font-puff font-bold normal-case tracking-[-0.015em] text-coral">
              Saturday goes.
            </span>
          </h2>
          <div className="mt-8 grid gap-5 sm:mt-12 sm:grid-cols-2 sm:gap-8 lg:grid-cols-4">
            {STEPS.map((s) => (
              <div key={s.step} className="border-t border-rule pt-4 sm:pt-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-label text-[13px] text-ink-2">{s.step}</span>
                  <StepMark shape={s.shape} color={s.color} />
                </div>
                <h3 className="mt-3 font-kf text-[15.5px] leading-[1.12] tracking-[-0.025em] text-espresso sm:mt-4 sm:text-[16.5px]">
                  {s.title}
                </h3>
                <p className="mt-1.5 text-[15px] leading-relaxed text-ink-2 sm:mt-2">
                  {s.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2. TWO WORLDS: Arch photo | Center arch mark + headline + 3 rows | Arch photo */}
      <section id="doors" aria-labelledby="doors-heading" className="py-12 sm:py-16 lg:py-28">
        <div className="spread grid items-center gap-8 lg:grid-cols-12 lg:gap-8">
          <div className="order-1 min-w-0 text-center lg:order-2 lg:col-span-4">
            <span aria-hidden="true" className="mx-auto mb-5 block h-10 w-8 rounded-t-full bg-coral sm:mb-6 sm:h-11 sm:w-9" />
            <h2
              id="doors-heading"
              className="font-poster text-[clamp(2.4rem,4.2vw,3.8rem)] font-black uppercase leading-[0.9] tracking-[-0.015em] text-espresso"
            >
              Two worlds.
              <br />
              One team
              <br />
              <span className="font-brush font-normal normal-case tracking-[0.01em] text-coral">
                every Saturday.
              </span>
            </h2>
            <p className="mx-auto mt-4 max-w-[36ch] text-[15px] leading-relaxed text-ink-2 sm:mt-5">
              Half our work happens inside partner low-income schools. The other half fills TCET&apos;s campus, lobby stalls, and annual magazine.
            </p>

            <dl className="mt-6 divide-y divide-espresso/80 border-y border-espresso/80 text-left sm:mt-8">
              <div className="flex items-start gap-4 py-3.5 sm:py-4">
                <span aria-hidden="true" className="mt-1.5 h-4 w-4 shrink-0 rounded-full bg-mustard" />
                <div>
                  <dt className="font-kf text-[14.5px] leading-tight tracking-[-0.02em] text-espresso">Weekend schools</dt>
                  <dd className="mt-1 text-[14px] text-ink-2">
                    Homework help, reading practice, art mornings, and classroom games.
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-4 py-3.5 sm:py-4">
                <span aria-hidden="true" className="mt-1.5 h-4 w-4 shrink-0 rounded-[3px] bg-sky-chip" />
                <div>
                  <dt className="font-kf text-[14.5px] leading-tight tracking-[-0.02em] text-espresso">Campus drives</dt>
                  <dd className="mt-1 text-[14px] text-ink-2">
                    Karnival, Pen &amp; Pixel, the Seva Vivek rakhi stall, and TSDW plays.
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-4 py-3.5 sm:py-4">
                <span aria-hidden="true" className="mt-1.5 h-4 w-4 shrink-0 rounded-tr-full bg-sage-chip" />
                <div>
                  <dt className="font-kf text-[14.5px] leading-tight tracking-[-0.02em] text-espresso">In print &amp; city</dt>
                  <dd className="mt-1 text-[14px] text-ink-2">
                    50-page Epiphany Vol. 8.1 and Mumbai University&apos;s Bhajan Sandhya.
                  </dd>
                </div>
              </div>
            </dl>
          </div>

          <div className="order-2 grid grid-cols-2 gap-3.5 sm:gap-5 lg:contents">
            <figure className="door-left lg:order-1 lg:col-span-4 will-change-transform">
              <div className="cutout-arch aspect-[4/5] w-full">
                <img
                  src={cms.pageImages.homeFocusSchool}
                  alt="Two Matrubhumi School students holding up open alphabet practice notebooks"
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover object-[50%_18%]"
                />
              </div>
              <figcaption className="mt-2.5 text-center text-[13px] font-medium text-ink-2 sm:mt-4 sm:text-[14px]">
                Weekend schools, Vidya Vikas &amp; Matrubhumi
              </figcaption>
            </figure>

            <figure className="door-right lg:order-3 lg:col-span-4 will-change-transform">
              <div className="cutout-arch aspect-[4/5] w-full">
                <img
                  src={cms.pageImages.homeFocusArt}
                  alt="TCET volunteers and students browsing handmade rakhis at the lobby stall with Seva Vivek"
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover object-[50%_20%]"
                />
              </div>
              <figcaption className="mt-2.5 text-center text-[13px] font-medium text-ink-2 sm:mt-4 sm:text-[14px]">
                Campus lobby, Seva Vivek rakhi stall
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      {/* 3. FOUR FOCUS CUTOUT CARDS (dealt outward on scroll) */}
      <section id="focus-strip" aria-labelledby="focus-heading" className="py-12 sm:py-16 lg:py-28">
        <div className="spread">
          <div className="mx-auto max-w-[62ch] text-center">
            <h2
              id="focus-heading"
              className="font-zine text-[clamp(2.1rem,4.4vw,3.8rem)] font-extrabold leading-[0.98] tracking-[-0.035em] text-espresso"
            >
              Campus, classroom,{' '}
              <span className="font-puff font-bold tracking-[-0.015em] text-coral">
                stage or city.
              </span>
            </h2>
            <p className="mt-3 text-[15.5px] leading-relaxed text-ink-2 sm:mt-4 sm:text-[16px]">
              Sixteen named core roles, partner schools, and one printed volume tying every effort together.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-8 sm:mt-14 sm:gap-8 lg:grid-cols-4">
            {FOCUS_CARDS.map((card) => {
              const focusImg: string =
                card.to === '/stories/school-visits'
                  ? cms.pageImages.homeFocusSchool
                  : card.to === '/stories/pen-and-pixel'
                    ? cms.pageImages.homeFocusPrint
                    : card.to === '/stories/rakhi-stall'
                      ? cms.pageImages.homeFocusArt
                      : cms.pageImages.homeFocusCity;
              return { ...card, img: focusImg };
            }).map((card) => (
              <Link
                key={card.title}
                to={card.to}
                className="deal-card group flex flex-col items-center text-center will-change-transform"
              >
                <div className={cn(card.mask, 'aspect-square w-full max-w-[168px] sm:max-w-[216px] lg:max-w-[248px]')}>
                  <img
                    src={card.img}
                    alt={card.alt}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover object-[50%_18%] transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                </div>
                <h3 className="mt-3.5 font-display text-[18px] leading-snug tracking-[-0.02em] text-espresso group-hover:text-brass-ink sm:mt-5 sm:text-[22px]">
                  {card.title}
                </h3>
                <p className="mt-1.5 max-w-[26ch] text-[13.5px] leading-snug text-ink-2 sm:mt-2 sm:text-[15px] sm:leading-relaxed">
                  {card.body}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4. WHAT WE DO HERE: Chapter rows matching Burrow's #care list */}
      <section id="care" aria-labelledby="care-heading" className="reveal-band py-12 sm:py-16 lg:py-28">
        <div className="spread">
          <div className="mx-auto max-w-[58ch] text-center">
            <h2
              id="care-heading"
              className="font-display text-[clamp(2rem,4vw,3.5rem)] font-medium leading-[1.05] tracking-[-0.03em] text-espresso"
            >
              What we did this year.
            </h2>
            <p className="mt-3 text-[15.5px] leading-relaxed text-ink-2 sm:mt-4 sm:text-[16px]">
              Ten documented chapters from July to October 2026, each linked to its exact page in Epiphany Vol. 8.1.
            </p>
          </div>

          <ul className="mt-10 divide-y divide-rule border-y border-rule sm:mt-14">
            {CHAPTER_ROWS.map((row) => (
              <li key={row.title}>
                <Link
                  to={row.to}
                  className="group grid items-center gap-3.5 py-5 transition-colors duration-150 hover:bg-oat/60 sm:grid-cols-12 sm:gap-6 sm:px-4 sm:py-7"
                >
                  <div className="sm:col-span-3">
                    <div className="aspect-[16/10] w-full overflow-hidden rounded-[18px] bg-oat sm:max-w-[240px] sm:aspect-[4/3]">
                      <img
                        src={row.img}
                        alt={row.alt}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover object-[50%_18%] transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                    </div>
                  </div>
                  <div className="sm:col-span-6">
                    <h3 className="font-display text-[22px] leading-tight tracking-[-0.02em] text-espresso group-hover:text-brass-ink sm:text-[26px]">
                      {row.title}
                    </h3>
                    <p className="mt-1.5 max-w-[52ch] text-[14.5px] leading-relaxed text-ink-2 sm:mt-2 sm:text-[15px]">
                      {row.body}
                    </p>
                  </div>
                  <div className="flex items-center justify-between sm:col-span-3 sm:block sm:text-right">
                    <p className="font-mono-label text-[13px] text-ink-2">{row.meta}</p>
                    <span className="inline-block text-[14px] font-medium text-brass-ink sm:mt-1">
                      Read chapter →
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>

          <div className="mt-8 flex justify-center sm:mt-10">
            <Link to="/stories" className="btn-arch-inv">
              Browse all 10 chapters
            </Link>
          </div>
        </div>
      </section>

      {/* 5. TEAM SPOTLIGHT: 4 geometric cutout leadership portraits */}
      <section id="team" aria-labelledby="team-heading" className="reveal-band py-12 sm:py-16 lg:py-28">
        <div className="spread">
          <div className="mx-auto max-w-[780px] text-center">
            <h2
              id="team-heading"
              className="font-display text-[clamp(2.25rem,4vw,3.5rem)] font-medium leading-[1.04] tracking-[-0.03em] text-espresso"
            >
              Who you&apos;ll meet on campus.
            </h2>
            <p className="mx-auto mt-4 max-w-[62ch] text-[16px] leading-relaxed text-ink-2">
              Faculty officers, President, and Vice President guiding TCET-EWT for{' '}
              <span className="whitespace-nowrap">2026-27.</span>
            </p>
          </div>
        </div>

        <div className="overflow-x-clip pb-8 pt-2 lg:overflow-visible lg:pb-0 lg:pt-0">
          <ul
            ref={teamRailRef}
            aria-label="Chapter leadership portraits"
            className="ewt-team-marquee spread mt-10 flex w-max gap-6 lg:mt-14 lg:grid lg:w-full lg:grid-cols-4 lg:gap-8"
          >
            {TEAM_SPOTLIGHT.map((person) => (
              <li
                key={person.name}
                className="team-rail-card flex w-[238px] shrink-0 flex-col sm:w-[272px] lg:w-auto"
              >
                <Link to={person.to} className="group block">
                  <div
                    className={cn(
                      person.mask,
                      'aspect-[4/5] w-full',
                      person.lightFrame && 'ring-1 ring-inset ring-espresso/10',
                    )}
                  >
                    <img
                      src={person.img}
                      alt={person.alt}
                      loading="lazy"
                      decoding="async"
                      className={cn(
                        'h-full w-full transition-transform duration-300 group-hover:scale-[1.02]',
                        person.imgClass ?? 'object-cover object-top',
                      )}
                    />
                  </div>
                  <div className="mt-4 flex items-center gap-2.5">
                    <span aria-hidden="true" className={cn('h-3 w-3 shrink-0 rounded-full', person.dot)} />
                    <h3 className="font-display text-[20px] tracking-[-0.015em] text-espresso group-hover:text-brass-ink">
                      {person.name}
                    </h3>
                  </div>
                  <p className="mt-1 text-[14px] text-ink-2">{person.role}</p>
                </Link>
              </li>
            ))}
            {/* Seamless mobile loop clone (hidden on desktop grid and from screen readers) */}
            {TEAM_SPOTLIGHT.map((person) => (
              <li
                key={`${person.name}-clone`}
                aria-hidden="true"
                className="team-rail-card flex w-[238px] shrink-0 flex-col sm:w-[272px] lg:hidden"
              >
                <Link to={person.to} tabIndex={-1} className="group block">
                  <div
                    className={cn(
                      person.mask,
                      'aspect-[4/5] w-full',
                      person.lightFrame && 'ring-1 ring-inset ring-espresso/10',
                    )}
                  >
                    <img
                      src={person.img}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className={cn(
                        'h-full w-full',
                        person.imgClass ?? 'object-cover object-top',
                      )}
                    />
                  </div>
                  <div className="mt-4 flex items-center gap-2.5">
                    <span aria-hidden="true" className={cn('h-3 w-3 shrink-0 rounded-full', person.dot)} />
                    <span className="font-display text-[20px] tracking-[-0.015em] text-espresso">
                      {person.name}
                    </span>
                  </div>
                  <p className="mt-1 text-[14px] text-ink-2">{person.role}</p>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="spread mt-10 flex justify-center">
          <Link to="/team#leaders" className="btn-arch-inv">
            Meet all 16 core roles
          </Link>
        </div>
      </section>

      {/* 6. SCROLL MORPH HERO: 20 verified Epiphany Vol. 8.1 photographs morphing from scatter -> line -> wheel -> arc */}
      <ScrollMorphHero
        id="frames"
        headingId="frames-heading"
        items={MORPH_FRAMES}
        introTitle="This semester at EWT."
        introSubtitle="Scroll to unfold all 20 frames"
        arcTitle="Every Saturday, in print."
        arcDescription="Real photographs pulled straight from Epiphany Vol. 8.1. Hover any frame to flip for its date and page citation, or click to read the chapter."
      />

      {/* 7. DARK ESPRESSO BAND: Sourced numbers inside the iconic oat rounded card */}
      <section
        id="records"
        aria-labelledby="records-heading"
        className="reveal-band bg-espresso py-12 text-cream sm:py-20 lg:py-28"
      >
        <div className="spread grid items-center gap-8 sm:gap-12 lg:grid-cols-12">
          <div className="relative lg:col-span-5">
            <span
              aria-hidden="true"
              className="record-dot-a mb-8 hidden h-12 w-12 rounded-full bg-mustard lg:ml-auto lg:block will-change-transform"
            />
            <h2
              id="records-heading"
              className="font-display text-[clamp(2.25rem,4vw,3.5rem)] font-medium leading-[1.04] tracking-[-0.03em] text-cream"
            >
              Numbers you can check before you join.
            </h2>
            <p className="mt-5 max-w-[40ch] text-[16px] leading-relaxed text-cream/80">
              Every figure links back to Epiphany Vol. 8.1 or the chapter&apos;s public Instagram reveal. Zero inflated counters.
            </p>

            <div className="mt-8 flex items-start gap-3.5 rounded-[24px] bg-coral px-5 py-4 text-espresso">
              <BookOpen aria-hidden="true" className="mt-0.5 h-[18px] w-[18px] shrink-0" strokeWidth={1.75} />
              <p className="text-[14px] font-medium leading-snug">
                All 50 pages of Epiphany Vol. 8.1 are open to read right here or download as a 13.7 MB web PDF.
              </p>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-4">
              <Link
                to="/epiphany"
                className="inline-flex min-h-[48px] items-center rounded-[26px_26px_10px_10px] bg-cream px-6 text-[15px] font-medium text-espresso transition-colors duration-150 hover:bg-oat"
              >
                Open flip reader
              </Link>
              <a
                href="/EWT_Epiphany_8.1_web.pdf"
                download
                className="inline-flex min-h-[44px] items-center text-[15px] text-cream underline decoration-cream/50 underline-offset-[5px] hover:text-coral hover:decoration-coral"
              >
                Download PDF
              </a>
            </div>
            <span
              aria-hidden="true"
              className="record-dot-b mt-8 hidden h-9 w-9 rounded-tr-full bg-orchid-chip lg:ml-40 lg:block will-change-transform"
            />
          </div>

          <div className="lg:col-span-7">
            <div className="rounded-[24px] bg-oat p-5 text-espresso sm:rounded-[32px] sm:p-9">
              <dl className="divide-y divide-espresso/20">
                {liveLedgerRows.map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between gap-4 py-3.5 first:pt-1 last:pb-1 sm:gap-6 sm:py-4"
                  >
                    <div>
                      <dt className="text-[15px] font-medium text-espresso sm:text-[16px]">{row.label}</dt>
                      <dd className="mt-0.5 text-[13px] text-ink-2">{row.note}</dd>
                    </div>
                    <dd className="shrink-0 font-mono-label text-[18px] font-medium text-espresso tabular-nums sm:text-[20px]">
                      {row.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </section>

      {/* 8. VERBATIM VOICES */}
      <section aria-labelledby="voices-heading" className="reveal-band py-12 sm:py-20 lg:py-28">
        <div className="spread">
          <h2
            id="voices-heading"
            className="text-center font-display text-[clamp(1.9rem,3.6vw,3rem)] font-medium tracking-[-0.03em] text-espresso"
          >
            In their own words.
          </h2>
          <div ref={voicesRailRef} className="no-scrollbar -mx-5 mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 sm:mx-0 sm:mt-12 sm:grid sm:gap-6 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-2" style={{ overscrollBehaviorX: 'contain', WebkitOverflowScrolling: 'touch' }}>
            {[
              { quote: soumiliQuote, marker: '[p.28]', page: 28, bg: 'bg-oat' },
              { quote: harshQuote, marker: '[p.42]', page: 42, bg: 'bg-oat' },
            ].map(({ quote, marker, page, bg }) => (
              quote && (
                <figure key={quote.id} className={cn(bg, 'flex w-[86vw] max-w-[360px] shrink-0 snap-center flex-col justify-between rounded-[24px] p-6 sm:w-auto sm:max-w-none sm:shrink sm:rounded-[28px] sm:p-10')}>
                  <blockquote className="font-display text-[clamp(1.2rem,2.1vw,1.65rem)] leading-[1.35] text-espresso">
                    &ldquo;{quote.text}&rdquo;
                  </blockquote>
                  <figcaption className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-rule pt-4 text-[14px] text-ink-2 sm:mt-6">
                    <span className="font-medium text-espresso">
                      {quote.author} · {quote.role}
                    </span>
                    <SourceChip
                      source={quote.source}
                      label={marker}
                      epiphanyPage={page}
                      note={`Published verbatim in Epiphany Vol. 8.1 (${marker.slice(1, -1)}).`}
                    />
                  </figcaption>
                </figure>
              )
            ))}
          </div>
        </div>
      </section>

      {/* 9. BEFORE YOU JOIN (FAQ) */}
      <section id="faq" aria-labelledby="faq-heading" className="reveal-band py-12 sm:py-16 lg:py-24">
        <div className="spread max-w-[880px]">
          <div className="text-center">
            <h2
              id="faq-heading"
              className="font-display text-[clamp(1.9rem,3.6vw,3rem)] font-medium tracking-[-0.03em] text-espresso"
            >
              Before you join.
            </h2>
            <p className="mt-2.5 text-[15.5px] text-ink-2 sm:mt-3 sm:text-[16px]">
              Anything else, write to tcetewt@gmail.com or open the Contact desk.
            </p>
          </div>
          <div className="mt-8 divide-y divide-rule border-y border-rule sm:mt-10">
            {FAQS.map((item) => (
              <details key={item.q} className="group py-4 sm:py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[16.5px] font-medium text-espresso sm:text-[18px]">
                  <span>{item.q}</span>
                  <span
                    aria-hidden="true"
                    className="faq-plus flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-oat text-espresso transition-transform duration-200"
                  >
                    <Plus className="h-[18px] w-[18px]" strokeWidth={1.75} />
                  </span>
                </summary>
                <p className="mt-3 max-w-[62ch] text-[15px] leading-relaxed text-ink-2">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Global Connect Flip Links + Come in. Join spread render via Layout */}
    </div>
  );
}
