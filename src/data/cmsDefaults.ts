import { STORY_CHAPTERS } from '@/data/snapshot';
import {
  CHAPTER_PROMISES,
  CORE_MANAGERS,
  CORE_MEMBERS,
  FACULTY_PROFILES,
  TEAM_DOMAINS,
  VOLUNTEER_FAQS,
  WORKING_COMMITTEE_CONTRIBUTORS,
  WORKING_COMMITTEE_EDITORS,
  WORKING_COMMITTEE_TRACKS,
  type CoreManagerProfile,
  type CoreMemberProfile,
  type DomainProfile,
  type FacultyProfile,
  type WorkingContributor,
  type WorkingEditorProfile,
} from '@/data/teamMedia';
import { YEAR_JOURNEY_CHAPTERS, type JourneyChapter } from '@/data/yearJourney';
import { UPCOMING_MEMBER_EVENTS, type UpcomingMemberEvent } from '@/data/upcomingEvents';
import type { StoryChapter } from '@/types/snapshot';

export interface WorkAchievement {
  value: string;
  label: string;
  detail: string;
}

export interface SitePageImages {
  aboutHero: string;
  joinVisual: string;
  memberBanner: string;
  workHubFinale: string;
  teamWorkingCommitteeCohort: string;
  teamCoreManagersBanner: string;
  teamGallery: Array<{ src: string; label: string; alt: string }>;
  homeFocusSchool: string;
  homeFocusPrint: string;
  homeFocusArt: string;
  homeFocusCity: string;
  epiphanyLaunchPoster: string;
  epiphanyLaunchVideo: string;
  programmeCards: Record<string, [string, string]>;
  brandLogo: string;
  tcetLogo: string;
}

export interface SiteContent {
  version: string;
  updatedAt: string;
  upcomingEvents: UpcomingMemberEvent[];
  journeyChapters: JourneyChapter[];
  storyChapters: StoryChapter[];
  team: {
    heroEyebrow: string;
    heroLead: string;
    heroHighlight: string;
    heroTrailing: string;
    huddleImage: string;
    huddleAlt: string;
    managers: CoreManagerProfile[];
    members: CoreMemberProfile[];
    domains: DomainProfile[];
    faculty: FacultyProfile[];
    editors: WorkingEditorProfile[];
    tracks: Array<{ code: string; title: string; detail: string }>;
    contributors: WorkingContributor[];
    promises: Array<{ headline: string; detail: string }>;
    faqs: Array<{ q: string; a: string }>;
  };
  pageImages: SitePageImages;
  pages: {
    home: {
      eyebrow: string;
      headline: string;
      subtitle: string;
      primaryCta: string;
      secondaryCta: string;
    };
    workHub: {
      prologueEyebrow: string;
      prologueLine1: string;
      prologueLine2: string;
      prologueAccent: string;
      prologueSub: string;
      ribbonTop: string[];
      ribbonBottom: string[];
      recurringHeading: string;
      recurringSub: string;
      achievements: WorkAchievement[];
      finaleHeading: string;
      finaleSub: string;
    };
    about: {
      eyebrow: string;
      headline: string;
      lead: string;
      storyNote: string;
    };
    contact: {
      eyebrow: string;
      headline: string;
      lead: string;
      officeHours: string;
    };
    join: {
      eyebrow: string;
      headline: string;
      lead: string;
      checklist: string[];
    };
  };
  mediaVideos: string[];
  extraImages: string[];
}

export const DEFAULT_VIDEO_LIBRARY: string[] = [
  '/videos/school-visit.mp4',
  '/videos/pen-and-pixel.mp4',
  '/videos/rakhi-stall.mp4',
  '/videos/tiranga-rally.mp4',
  '/videos/epiphany-launch.mp4',
  '/videos/team-photoshoot.mp4',
];

export const DEFAULT_SITE_CONTENT: SiteContent = {
  version: '2026-27.v1',
  updatedAt: '2026-12-28',
  upcomingEvents: UPCOMING_MEMBER_EVENTS.map((e) => ({ ...e })),
  journeyChapters: YEAR_JOURNEY_CHAPTERS.map((c) => ({
    ...c,
    highlights: [...c.highlights],
    photos: c.photos.map((p) => ({ ...p })),
    reel: c.reel ? { ...c.reel } : undefined,
    quote: c.quote ? { ...c.quote } : undefined,
  })),
  storyChapters: STORY_CHAPTERS.map((s) => ({
    ...s,
    gallery: s.gallery.map((g) => ({ ...g })),
    fieldLog: { ...s.fieldLog },
    artifacts: s.artifacts ? s.artifacts.map((a) => ({ ...a })) : undefined,
  })),
  team: {
    heroEyebrow: 'TCET-EWT · Kandivali, Mumbai · 2026-27',
    heroLead: 'Sixteen named students, five faculty guides, and a working committee showing up',
    heroHighlight: 'every Saturday.',
    heroTrailing: 'Every drive logged. Every issue printed.',
    huddleImage: '/images/team/group-chapter-faculty.webp',
    huddleAlt: 'TCET-EWT 2026-27 full chapter with faculty programme officers Dr. Nidhi Tiwari and Mr. Mahesh Biradar on the TCET staircase',
    managers: CORE_MANAGERS.map((m) => ({ ...m, tags: [...m.tags] })),
    members: CORE_MEMBERS.map((m) => ({ ...m })),
    domains: TEAM_DOMAINS.map((d) => ({
      ...d,
      tags: [...d.tags],
      events: d.events.map((e) => ({ ...e })),
      head: { ...d.head },
      deputyHead: d.deputyHead ? { ...d.deputyHead } : null,
      additionalMembers: d.additionalMembers ? d.additionalMembers.map((m) => ({ ...m })) : undefined,
      deskLink: d.deskLink ? { ...d.deskLink } : undefined,
    })),
    faculty: FACULTY_PROFILES.map((f) => ({ ...f })),
    editors: WORKING_COMMITTEE_EDITORS.map((e) => ({ ...e })),
    tracks: WORKING_COMMITTEE_TRACKS.map((t) => ({ ...t })),
    contributors: WORKING_COMMITTEE_CONTRIBUTORS.map((c) => ({ ...c })),
    promises: CHAPTER_PROMISES.map((p) => ({ ...p })),
    faqs: VOLUNTEER_FAQS.map((f) => ({ ...f })),
  },
  pageImages: {
    aboutHero: '/images/team/group-chapter-faculty.webp',
    joinVisual: '/images/p35_x2859.webp',
    memberBanner: '/images/drive/school-aug1-group.webp',
    workHubFinale: '/images/team/group-chapter-faculty.webp',
    teamWorkingCommitteeCohort: '/images/team/group-working-committee.webp',
    teamCoreManagersBanner: '/images/team/group-core-managers.webp',
    teamGallery: [
      { src: '/images/team/group-core-managers.webp', label: 'Core managers', alt: 'The six TCET-EWT 2026-27 core managers photographed together on the TCET staircase' },
      { src: '/images/drive/swachhata-group-wide.webp', label: 'Save Art morning', alt: 'Volunteers and students holding Ganesha drawings during Save Art Foundation visit' },
      { src: '/images/drive/diwali-group-wide.webp', label: 'Diwali classroom', alt: 'TCET-EWT volunteers with school students during the October Diwali celebration' },
      { src: '/images/p41_x2896.webp', label: 'Bhajan Sandhya', alt: 'Eight TCET-EWT student singers at Gateway of India for Bhajan Sandhya' },
    ],
    homeFocusSchool: '/images/p35_x2859.webp',
    homeFocusPrint: '/images/p36_x2868.webp',
    homeFocusArt: '/images/p37_x2873.webp',
    homeFocusCity: '/images/p41_x2896.webp',
    epiphanyLaunchPoster: '/images/drive/poster-epiphany-launch.webp',
    epiphanyLaunchVideo: '/videos/epiphany-launch.mp4',
    programmeCards: {
      'vidya-vikas': ['/images/drive/school-aug1-group.webp', '/images/p35_x2859.webp'],
      'ashram-visit': ['/images/drive/slp-day2-samvardhan.webp', '/images/p34_x2850.webp'],
      'awareness-outreach': ['/images/drive/worli-tiranga-1.webp', '/images/p41_x2896.webp'],
    },
    brandLogo: '/images/brand/ewt-logo.png',
    tcetLogo: '/images/brand/tcet-logo.png',
  },
  pages: {
    home: {
      eyebrow: 'TCET-EWT · Kandivali East, Mumbai',
      headline: 'Warm, steady, real. Work that shows up.',
      subtitle: "TCET-EWT Students' Chapter in Kandivali East, Mumbai. Weekend school visits, campus drives, and all 50 pages of Epiphany Vol. 8.1.",
      primaryCta: 'Give one Saturday',
      secondaryCta: 'Read Epiphany 8.1',
    },
    workHub: {
      prologueEyebrow: 'TCET-EWT · A.Y. 2026-27 · Documentary Reel',
      prologueLine1: 'One year.',
      prologueLine2: 'Every drive.',
      prologueAccent: 'In motion.',
      prologueSub:
        "Scroll through TCET-EWT's entire year like a film reel. Real classroom visits, lobby craft stalls, street plays, live MP4 loops, and Mumbai University's evening at the Gateway of India.",
      ribbonTop: ['Karnival', 'Membership Drive', 'Trishool 3.0', 'Orientation', 'School Visits', 'Pen & Pixel'],
      ribbonBottom: ['Anti-Ragging', 'Tiranga Rally', 'Rakhi Stall', 'Swachhata', 'Save Art', 'Bhajan Sandhya'],
      recurringHeading: 'The rhythm behind',
      recurringSub: 'the highlights.',
      achievements: [
        { value: '50-100', label: 'Lives reached each drive', detail: 'Partner schools & campus sessions' },
        { value: '12+', label: 'Dated drives logged', detail: 'Jul to Oct 2026 + beyond' },
        { value: '6 reels', label: 'Live video loops', detail: 'Embedded across chapters' },
        { value: '300 pg', label: 'Archive depth', detail: 'Epiphany Vol. 8.1 & past issues' },
      ],
      finaleHeading: 'Saturdays',
      finaleSub: 'Show up once, help run a classroom morning, or write for the next print volume of Epiphany.',
    },
    about: {
      eyebrow: 'About the chapter',
      headline: 'Extension work documented in print, not slide decks.',
      lead: 'TCET-EWT operates under the UGC Lifelong Learning & Extension mandate with programme officers guiding students across weekend schools, campus awareness drives, and Epiphany.',
      storyNote: 'Every date, name, and quote in this edition is cross-referenced to Epiphany Vol. 8.1 or official @tcet_ewt records.',
    },
    contact: {
      eyebrow: 'Direct email desks',
      headline: 'Write to the right desk.',
      lead: 'Pick a desk below to open a pre-addressed email to tcetewt@gmail.com.',
      officeHours: 'Mon - Fri, 10 am - 4 pm · A Block, TCET Campus',
    },
    join: {
      eyebrow: 'Five short fields',
      headline: 'Join in five fields',
      lead: 'Tell us who you are, how to reach you, and whether you can give one Saturday this semester.',
      checklist: [
        '120 verified hrs qualifies for +10 MU grace marks',
        'Every 4 verified hrs converts automatically to 1 AICTE activity point',
        'No NSS, NCC, or Sports overlap allowed under Ord. 229-A',
      ],
    },
  },
  mediaVideos: [...DEFAULT_VIDEO_LIBRARY],
  extraImages: [],
};
