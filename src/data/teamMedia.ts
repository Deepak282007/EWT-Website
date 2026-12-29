export interface CoreManagerProfile {
  slug: string;
  number: string;
  name: string;
  role: string;
  scheduleMeta: string;
  summary: string;
  povQuote: string;
  povSource: string;
  povPage: number;
  source: string;
  instagramUrl: string;
  epiphanyPage: number;
  image: string;
  tags: string[];
  tone: 'orange' | 'black' | 'cream';
}

export interface CoreMemberProfile {
  slug: string;
  number: string;
  bgCode: string;
  name: string;
  role: string;
  deskLabel: string;
  summary: string;
  source: string;
  instagramUrl: string;
  image: string;
  photoTone: 'charcoal' | 'slate' | 'cream' | 'orange';
}

export interface FacultyProfile {
  slug: string;
  firstName: string;
  lastName: string;
  fullName: string;
  role: string;
  quote: string;
  source: string;
  epiphanyPage: number;
  image: string | null;
  monogram: string;
  offsetClass: string;
}

export interface WorkingEditorProfile {
  name: string;
  role: string;
  source: string;
  epiphanyPage: number;
  image: string;
  alt: string;
}

export interface WorkingContributor {
  name: string;
  division: string;
  work: string;
  kind: 'Article' | 'Poster' | 'Faculty Article' | 'Editorial';
  page: number;
}

export const CORE_MANAGERS: CoreManagerProfile[] = [
  {
    slug: 'soumili-das',
    number: '01',
    name: 'Soumili Das',
    role: 'President',
    scheduleMeta: 'Executive desk · Vol. 2026-27',
    summary:
      'Leads chapter direction, faculty coordination, and odd-semester outreach across partner schools and campus events.',
    povQuote:
      'Sometimes, the most meaningful journeys begin with a simple decision to serve.',
    povSource: 'Epiphany 8.1 p.28 & p.42',
    povPage: 42,
    source: 'Instagram 25 Sep 2026 (Ddu4XCgo_ik)',
    instagramUrl: 'https://www.instagram.com/p/Ddu4XCgo_ik/',
    epiphanyPage: 42,
    image: '/images/team/mgr-soumili-das.webp?v=studio2',
    tags: ['Executive', 'School visits', 'p.28'],
    tone: 'orange',
  },
  {
    slug: 'harsh-singh',
    number: '02',
    name: 'Harsh Singh',
    role: 'Vice President',
    scheduleMeta: 'Operations desk · Vol. 2026-27',
    summary:
      'Pairs with the President to keep weekend visits, campus drives, and volunteer teams moving steady every semester.',
    povQuote:
      'Not credits, but a change in how we see things. You start with \u2018what\u2019s in it for me?\u2019 and slowly it turns into \u2018who needs us?\u2019',
    povSource: 'Epiphany 8.1 p.42',
    povPage: 42,
    source: 'Instagram 25 Sep 2026 (Ddu4OQpIz6D)',
    instagramUrl: 'https://www.instagram.com/p/Ddu4OQpIz6D/',
    epiphanyPage: 42,
    image: '/images/team/mgr-harsh-singh.webp?v=studio2',
    tags: ['Operations', 'Mentoring', 'p.42'],
    tone: 'black',
  },
  {
    slug: 'vaishnavi-pathak',
    number: '03',
    name: 'Vaishnavi Pathak',
    role: 'Event Head',
    scheduleMeta: 'Events & staging · Vol. 2026-27',
    summary:
      'Runs scheduling and floor planning from Karnival and Orientation to the Seva Vivek lobby stall and campus plays.',
    povQuote:
      'True education doesn\'t just happen inside a classroom it happens when we step out, look around, and connect with the world.',
    povSource: 'Epiphany 8.1 p.43',
    povPage: 43,
    source: 'Instagram 25 Sep 2026 (Ddu4AF8oPgL)',
    instagramUrl: 'https://www.instagram.com/p/Ddu4AF8oPgL/',
    epiphanyPage: 43,
    image: '/images/team/mgr-vaishnavi-pathak.webp?v=studio2',
    tags: ['Events', 'Logistics', 'p.43'],
    tone: 'cream',
  },
  {
    slug: 'daksh-jain',
    number: '04',
    name: 'Daksh Jain',
    role: 'Technical Head',
    scheduleMeta: 'Systems & labs · Vol. 2026-27',
    summary:
      'Oversees technical setups, online event brackets like Trishool 3.0, digital submissions, and chapter web tooling.',
    povQuote:
      'It gives us an opportunity to understand the challenges people face in society and encourages us to become a part of the solution.',
    povSource: 'Epiphany 8.1 p.44',
    povPage: 44,
    source: 'Instagram 25 Sep 2026 (Ddu3yxHofYt)',
    instagramUrl: 'https://www.instagram.com/p/Ddu3yxHofYt/',
    epiphanyPage: 44,
    image: '/images/team/mgr-daksh-jain.webp?v=studio2',
    tags: ['Technical', 'Trishool 3.0', 'p.44'],
    tone: 'black',
  },
  {
    slug: 'rudra-mishra',
    number: '05',
    name: 'Rudra Mishra',
    role: 'Social Media Head',
    scheduleMeta: 'Public records · Vol. 2026-27',
    summary:
      'Publishes drive recaps, the 25 September core reveal archive, and campus callouts on @tcet_ewt.',
    povQuote:
      'I believe that even the smallest effort can create a meaningful change when it is done with dedication and a positive intention.',
    povSource: 'Epiphany 8.1 p.44',
    povPage: 44,
    source: 'Instagram 25 Sep 2026 (Ddu3CPdIhyQ)',
    instagramUrl: 'https://www.instagram.com/p/Ddu3CPdIhyQ/',
    epiphanyPage: 44,
    image: '/images/team/mgr-rudra-mishra.webp?v=studio2',
    tags: ['Social', '@tcet_ewt', 'p.44'],
    tone: 'orange',
  },
  {
    slug: 'bhumi-sodagara',
    number: '06',
    name: 'Bhumi Sodagara',
    role: 'Magazine Head',
    scheduleMeta: 'Epiphany Vol. 8.1 · p.46',
    summary:
      'Edited and assembled the 50-page Epiphany Vol. 8.1 edition covering student essays, event spreads, and team portraits.',
    povQuote:
      'Each new activity and each visit to schools helps me see the world from other angles and helps me develop as an individual.',
    povSource: 'Epiphany 8.1 p.43',
    povPage: 43,
    source: 'Instagram 25 Sep 2026 (Ddu2apYIquG); Epiphany 8.1 p.46',
    instagramUrl: 'https://www.instagram.com/p/Ddu2apYIquG/',
    epiphanyPage: 46,
    image: '/images/team/mgr-bhumi-sodagara.webp?v=studio2',
    tags: ['Editorial', '50 pages', 'p.46'],
    tone: 'cream',
  },
];

export const CORE_MEMBERS: CoreMemberProfile[] = [
  {
    slug: 'kirti-yadav',
    number: '01',
    bgCode: 'Documentation Head',
    name: 'Kirti Yadav',
    role: 'Documentation Head',
    deskLabel: 'Records desk',
    summary: 'Compiles event records, reports, and Hindi writing in Epiphany p.23.',
    source: 'Instagram 25 Sep 2026 (Ddu2hgtIDPJ)',
    instagramUrl: 'https://www.instagram.com/p/Ddu2hgtIDPJ/',
    image: '/images/team/lead-kirti-yadav.webp?v=studio2',
    photoTone: 'charcoal',
  },
  {
    slug: 'pragya-tripathi',
    number: '02',
    bgCode: 'Deputy Documentation Head',
    name: 'Pragya Tripathi',
    role: 'Deputy Documentation Head',
    deskLabel: 'Archive desk',
    summary: 'Supports written field records and authored Epiphany p.16.',
    source: 'Instagram 25 Sep 2026 (Ddu2egsIpLt)',
    instagramUrl: 'https://www.instagram.com/p/Ddu2egsIpLt/',
    image: '/images/team/lead-pragya-tripathi.webp?v=studio2',
    photoTone: 'slate',
  },
  {
    slug: 'simran-chauhan',
    number: '03',
    bgCode: 'Creative Head',
    name: 'Simran Chauhan',
    role: 'Creative Head',
    deskLabel: 'Design desk',
    summary: 'Leads visual direction for event creatives and wrote Epiphany p.8.',
    source: 'Instagram 25 Sep 2026 (Ddu2-qAoVoM)',
    instagramUrl: 'https://www.instagram.com/p/Ddu2-qAoVoM/',
    image: '/images/team/lead-simran-chauhan.webp?v=studio2',
    photoTone: 'cream',
  },
  {
    slug: 'naveen-suthar',
    number: '04',
    bgCode: 'Deputy Creative Head',
    name: 'Naveen Suthar',
    role: 'Deputy Creative Head',
    deskLabel: 'Creative desk',
    summary: 'Supports posters, campus displays, and visual assets for every drive.',
    source: 'Instagram 25 Sep 2026 (Ddu28YOocyw)',
    instagramUrl: 'https://www.instagram.com/p/Ddu28YOocyw/',
    image: '/images/team/lead-naveen-suthar.webp?v=studio2',
    photoTone: 'slate',
  },
  {
    slug: 'sneha-chaudhary',
    number: '05',
    bgCode: 'Sponsorship & PR Head',
    name: 'Sneha Chaudhary',
    role: 'Sponsorship & PR Head',
    deskLabel: 'Partnerships desk',
    summary: 'Handles outreach communications, partner coordination, and campus PR.',
    source: 'Instagram 25 Sep 2026 (Ddu3jSEotZ_)',
    instagramUrl: 'https://www.instagram.com/p/Ddu3jSEotZ_/',
    image: '/images/team/lead-sneha-chaudhary.webp?v=studio2',
    photoTone: 'charcoal',
  },
  {
    slug: 'ansh-nakade',
    number: '06',
    bgCode: 'Deputy Sponsorship Head',
    name: 'Ansh Nakade',
    role: 'Deputy Sponsorship Head',
    deskLabel: 'Outreach desk',
    summary: 'Supports partner liaison and stall operations during campus drives.',
    source: 'Instagram 25 Sep 2026 (Ddu3e7ko_32)',
    instagramUrl: 'https://www.instagram.com/p/Ddu3e7ko_32/',
    image: '/images/team/lead-ansh-nakade.webp?v=studio2',
    photoTone: 'orange',
  },
  {
    slug: 'shruti-nale',
    number: '07',
    bgCode: 'Cultural Head',
    name: 'Shruti Nale',
    role: 'Cultural Head',
    deskLabel: 'Stage & music',
    summary: 'Leads cultural programming, awareness plays, and wrote Epiphany p.19.',
    source: 'Instagram 25 Sep 2026 (Ddu3UT5owa2)',
    instagramUrl: 'https://www.instagram.com/p/Ddu3UT5owa2/',
    image: '/images/team/lead-shruti-nale.webp?v=studio2',
    photoTone: 'cream',
  },
  {
    slug: 'diya-dinesh',
    number: '08',
    bgCode: 'Deputy Cultural Head',
    name: 'Diya Dinesh',
    role: 'Deputy Cultural Head',
    deskLabel: 'Performance desk',
    summary: 'Supports rehearsals, street plays, and Bhajan Sandhya participation.',
    source: 'Instagram 25 Sep 2026 (Ddu3NL_oBzm)',
    instagramUrl: 'https://www.instagram.com/p/Ddu3NL_oBzm/',
    image: '/images/team/lead-diya-dinesh.webp?v=studio2',
    photoTone: 'orange',
  },
  {
    slug: 'shubham-tivarekar',
    number: '09',
    bgCode: 'Deputy Technical Head',
    name: 'Shubham Tivarekar',
    role: 'Deputy Technical Head',
    deskLabel: 'Tech desk',
    summary: 'Assists digital poster labs, online brackets, and chapter AV setups.',
    source: 'Instagram 25 Sep 2026 (Ddu3uOTI6Me)',
    instagramUrl: 'https://www.instagram.com/p/Ddu3uOTI6Me/',
    image: '/images/team/lead-shubham-tivarekar.webp?v=studio2',
    photoTone: 'slate',
  },
  {
    slug: 'aryan-gupta',
    number: '10',
    bgCode: 'Deputy Event Head',
    name: 'Aryan Gupta',
    role: 'Deputy Event Head',
    deskLabel: 'Field logistics',
    summary: 'Coordinates school visit schedules, attendance rosters, and event setup.',
    source: 'Instagram 25 Sep 2026 (Ddu37vKojL_)',
    instagramUrl: 'https://www.instagram.com/p/Ddu37vKojL_/',
    image: '/images/team/lead-aryan-gupta.webp?v=studio2',
    photoTone: 'charcoal',
  },
];

export const FACULTY_PROFILES: FacultyProfile[] = [
  {
    slug: 'lochan-jolly',
    firstName: 'Lochan',
    lastName: 'Jolly',
    fullName: 'Dr. Lochan Jolly',
    role: 'Dean, Student & Staff Welfare (SSW) · Epiphany p.5, p.48',
    quote:
      'May the enthusiasm, commitment, and purpose of the EWT team inspire each one of us to contribute meaningfully to the world around us.',
    source: 'Epiphany 8.1 p.5, p.48',
    epiphanyPage: 5,
    image: '/images/team/faculty-lochan-jolly.webp',
    monogram: 'LJ',
    offsetClass: 'lg:-translate-x-8',
  },
  {
    slug: 'nidhi-tiwari',
    firstName: 'Nidhi',
    lastName: 'Tiwari',
    fullName: 'Dr. Nidhi Tiwari',
    role: 'Programme Officer, Assistant Professor (ES&H) · Epiphany p.6, p.34, p.48',
    quote:
      'Together, let\'s keep educating minds, empowering communities, and inspiring change. Education is how we truly transform lives.',
    source: 'Epiphany 8.1 p.6, p.34, p.48',
    epiphanyPage: 6,
    image: '/images/team/faculty-nidhi-tiwari.webp',
    monogram: 'NT',
    offsetClass: 'lg:translate-x-8',
  },
  {
    slug: 'mahesh-biradar',
    firstName: 'Mahesh',
    lastName: 'Biradar',
    fullName: 'Mr. Mahesh Biradar',
    role: 'Programme Officer, Assistant Professor (ES&H) · Epiphany p.7, p.34, p.48',
    quote:
      'It offers a glimpse into the learning, growth, and services that take place beyond the four walls of the classroom.',
    source: 'Epiphany 8.1 p.7, p.34, p.48',
    epiphanyPage: 7,
    image: '/images/team/faculty-mahesh-biradar.webp',
    monogram: 'MB',
    offsetClass: 'lg:-translate-x-10',
  },
  {
    slug: 'ela-agarkar',
    firstName: 'Ela',
    lastName: 'Agarkar',
    fullName: 'Dr. Ela Agarkar',
    role: 'Ex-mentor & former Programme Officer · Epiphany p.34, p.48',
    quote:
      'Chief guest at the 24 July 2026 orientation session, briefing the new cohort on extension work and student leadership.',
    source: 'Epiphany 8.1 p.34, p.48',
    epiphanyPage: 34,
    image: '/images/team/faculty-ela-agarkar.webp',
    monogram: 'EA',
    offsetClass: 'lg:translate-x-10',
  },
  {
    slug: 'b-k-mishra',
    firstName: 'B. K.',
    lastName: 'Mishra',
    fullName: 'Dr. B. K. Mishra',
    role: 'Principal, TCET · Epiphany p.48',
    quote:
      'Institutional patronage acknowledged across Epiphany Vol. 8.1 for guiding TCET-EWT\'s social extension initiatives.',
    source: 'Epiphany 8.1 p.48',
    epiphanyPage: 48,
    image: '/images/team/faculty-b-k-mishra.webp',
    monogram: 'BM',
    offsetClass: 'lg:-translate-x-6',
  },
];

export const WORKING_COMMITTEE_EDITORS: WorkingEditorProfile[] = [
  {
    name: 'Rishita Upadhyay',
    role: 'Editorial & Contributor · p.22',
    source: 'Epiphany 8.1 p.22, p.46',
    epiphanyPage: 46,
    image: '/images/portraits/p46_x2913.webp',
    alt: 'Rishita Upadhyay portrait printed on Epiphany page 46',
  },
  {
    name: 'Sakshi Vishwakarma',
    role: 'Editorial & Contributor · p.15',
    source: 'Epiphany 8.1 p.15, p.46',
    epiphanyPage: 46,
    image: '/images/portraits/p46_x2911.webp',
    alt: 'Sakshi Vishwakarma portrait printed on Epiphany page 46',
  },
];

export const WORKING_COMMITTEE_TRACKS = [
  {
    code: '01',
    title: 'Weekend school volunteers',
    detail: 'Homework help, reading practice, and classroom activities at Vidya Vikas and Matrubhumi School.',
  },
  {
    code: '02',
    title: 'Pen & Pixel writers and designers',
    detail: 'Student authors, illustrators, and poster makers filling pages 8 to 27 of Epiphany Vol. 8.1.',
  },
  {
    code: '03',
    title: 'Event and logistics crew',
    detail: 'Stage setups, stall volunteers, and campus coordination across Karnival, Orientation, and Rakhi Stall.',
  },
  {
    code: '04',
    title: 'Awareness and stage performers',
    detail: 'Street-play actors for TSDW Anti-Ragging Week and eight singers at Gateway of India Bhajan Sandhya.',
  },
] as const;

export const WORKING_COMMITTEE_CONTRIBUTORS: WorkingContributor[] = [
  { name: 'Bhumi Sodagara', division: 'IT-D', work: 'Gamification in Education (Core Leader · Magazine Head)', kind: 'Editorial', page: 12 },
  { name: 'Rishita Upadhyay', division: 'IT-D', work: 'Editorial · What if Talent Had No Address?', kind: 'Editorial', page: 22 },
  { name: 'Sakshi Vishwakarma', division: 'IT-D', work: 'Editorial · Odyssey of Digital Learning', kind: 'Editorial', page: 15 },
  { name: 'Tanishka Rai', division: 'CSE-B', work: 'One Chance to Learn, A Lifetime to Grow', kind: 'Article', page: 13 },
  { name: 'Zoya Khan', division: 'COMPS-D', work: 'The Gap Between Policy and Practice in Indian Education', kind: 'Article', page: 14 },
  { name: 'Anushka Gawate', division: 'IT-A', work: 'AI in Education: Boon or Challenge', kind: 'Article', page: 18 },
  { name: 'Rudra Patel', division: 'CSE(CS)-B', work: 'The Hidden Cost of Addiction', kind: 'Poster', page: 26 },
  { name: 'Simran Chauhan', division: 'AIML-A', work: 'Where Curiosity Leads & Competitive Exams Poster', kind: 'Poster', page: 27 },
  { name: 'Vaishnavi Pathak', division: 'CSE-B', work: 'The Quiet Battles Within', kind: 'Article', page: 9 },
  { name: 'Sneha Chaudhary', division: 'AIDS-A', work: 'Without Walls: Opening Doors to New Possibilities', kind: 'Article', page: 10 },
  { name: 'Pragya Tripathi', division: 'IT-D', work: 'The Battles We Do Not See', kind: 'Article', page: 16 },
  { name: 'Shruti Nale', division: 'AIML-B', work: 'Are Competitive Exams the Best Measure of Talent?', kind: 'Article', page: 20 },
  { name: 'Daksh Jain', division: 'IT-A', work: 'Edge Computing: Bringing Technology Closer to You', kind: 'Article', page: 21 },
  { name: 'Kirti Yadav', division: 'IT-D', work: 'Khuli Kitabein, Khulte Darwaze (Hindi)', kind: 'Article', page: 23 },
  { name: 'Mrs. Ritika Tiwari', division: 'Faculty', work: 'Education for All: Not Just a Right, But a Lifeline', kind: 'Faculty Article', page: 24 },
  { name: 'Mr. Mahesh Biradar', division: 'Faculty', work: 'Bridging the Gap: Education as a Pathway to Equality', kind: 'Faculty Article', page: 25 },
];

export const CHAPTER_PROMISES = [
  {
    headline: 'Everybody shows up.',
    detail: 'Saturday classrooms at Vidya Vikas and Matrubhumi run on steady student attendance, not one-off photo ops.',
  },
  {
    headline: 'No gatekeeping.',
    detail: 'Any first-year through final-year TCET student can volunteer across teaching, design, tech, writing, or stage crews.',
  },
  {
    headline: 'Published in print.',
    detail: 'Every dated drive, essay, poster, and contributor credit lands inside Epiphany Vol. 8.1 with verifiable page numbers.',
  },
  {
    headline: 'Faculty guided.',
    detail: 'Operating under the UGC Lifelong Learning & Extension mandate with programme officers Dr. Nidhi Tiwari and Mr. Mahesh Biradar.',
  },
] as const;

export const VOLUNTEER_FAQS = [
  {
    q: 'Can first-year students join the working committee?',
    a: 'Yes. The working committee is open to every TCET branch and year. You can pick one crew (schools, Pen & Pixel, events, or culture) and start on the very next Saturday drive.',
  },
  {
    q: 'How often do weekend school visits happen?',
    a: 'Visits run on odd-semester weekends at Vidya Vikas and Matrubhumi School, focused on homework help, reading practice, drawing, and awareness activities.',
  },
  {
    q: 'Is EWT officially affiliated with TCET and Mumbai University?',
    a: 'Yes. Confirmed directly in the 24 July 2026 orientation slide (Epiphany p.34): University of Mumbai, Department of Lifelong Learning & Extension (DLLE), EWT a part of TCET.',
  },
  {
    q: 'How do I get published in Epiphany?',
    a: 'Join the Pen & Pixel cycle (article writing or digital poster lab) or write to Magazine Head Bhumi Sodagara through tcetewt@gmail.com to contribute to the next volume.',
  },
  {
    q: 'What if I cannot make every Saturday?',
    a: 'Start with a single Saturday session, a lobby stall shift, or a single essay/poster contribution. Programme officers coordinate schedules before every drive.',
  },
  {
    q: 'Where do I verify a date, photo, or contributor credit?',
    a: 'Every leader and member card links straight to its official @tcet_ewt Instagram reveal post (IG ↗), and every quote or article links to its exact PDF page inside Epiphany Vol. 8.1.',
  },
] as const;


export interface DomainPerson {
  name: string;
  role: string;
  summary: string;
  image: string;
  instagramUrl?: string;
  source: string;
}

export interface DomainEventLink {
  title: string;
  date: string;
  route: string;
}

export interface DomainProfile {
  id: string;
  number: string;
  shortLabel: string;
  name: string;
  bgCode: string;
  tagline: string;
  description: string;
  tone: 'orange' | 'black' | 'cream';
  tags: string[];
  events: DomainEventLink[];
  teamPhoto: string;
  teamPhotoAlt: string;
  teamPhotoCaption: string;
  teamPhotoPosition: string;
  source: string;
  epiphanyPage: number;
  head: DomainPerson;
  deputyHead: DomainPerson | null;
  additionalMembers?: DomainPerson[];
  deskLink?: {
    label: string;
    detail: string;
    url: string;
  };
}

export const TEAM_DOMAINS: DomainProfile[] = [
  {
    id: 'sponsorship',
    number: '01',
    shortLabel: 'Sponsorship',
    name: 'Sponsorship & PR',
    bgCode: 'SPONSOR',
    tagline: 'Partnerships, stalls & campus PR',
    description:
      'Builds external partnerships, coordinates lobby stall sponsors and community collaborations like the Seva Vivek Rakhi Stall, and manages campus-facing public relations across TCET-EWT drives.',
    tone: 'orange',
    tags: ['Partnerships', 'Campus PR', 'Seva Vivek Stall'],
    events: [
      { title: 'Rakhi Stall with Seva Vivek', date: '21 Aug 2026', route: '/stories/rakhi-stall' },
      { title: 'Save Art Foundation Visit', date: 'Sep 2026', route: '/stories/save-art-foundation' },
      { title: 'Membership Drive', date: '13-15 Jul 2026', route: '/join' },
    ],
    teamPhoto: '/images/team/group-domain-sponsorship.webp',
    teamPhotoAlt: 'Sneha Chaudhary, Ansh Nakade, and the Sponsorship & PR domain team photographed on the TCET staircase',
    teamPhotoCaption: 'Sponsorship & PR team · 2026-27 Photoshoot',
    teamPhotoPosition: 'object-[50%_26%]',
    source: 'Epiphany 8.1 p.37',
    epiphanyPage: 37,
    head: {
      name: 'Sneha Chaudhary',
      role: 'Sponsorship & PR Head',
      summary: 'Handles outreach communications, partner coordination, and campus PR.',
      image: '/images/team/lead-sneha-chaudhary.webp?v=studio2',
      instagramUrl: 'https://www.instagram.com/p/Ddu3jSEotZ_/',
      source: 'Instagram 25 Sep 2026 (Ddu3jSEotZ_)',
    },
    deputyHead: {
      name: 'Ansh Nakade',
      role: 'Deputy Sponsorship Head',
      summary: 'Supports partner liaison and stall operations during campus drives.',
      image: '/images/team/lead-ansh-nakade.webp?v=studio2',
      instagramUrl: 'https://www.instagram.com/p/Ddu3e7ko_32/',
      source: 'Instagram 25 Sep 2026 (Ddu3e7ko_32)',
    },
  },
  {
    id: 'creative',
    number: '02',
    shortLabel: 'Creative',
    name: 'Creative',
    bgCode: 'CREATIVE',
    tagline: 'Visual direction, posters & artwork',
    description:
      'Shapes the visual language of every drive: event posters, campus displays, Epiphany artwork, and creative drawing mornings alongside partner schools and Save Art Foundation.',
    tone: 'black',
    tags: ['Visual Direction', 'Posters', 'Save Art Morning'],
    events: [
      { title: 'Save Art Foundation Visit', date: 'Sep 2026', route: '/stories/save-art-foundation' },
      { title: 'Pen & Pixel', date: '7 Aug 2026', route: '/stories/pen-and-pixel' },
      { title: 'Swachhata Pakhwada', date: 'Sep 2026', route: '/stories/swachhata-pakhwada' },
    ],
    teamPhoto: '/images/team/group-domain-creative.webp',
    teamPhotoAlt: 'Simran Chauhan, Naveen Suthar, Rudra Mishra, and the Creative domain team photographed on the TCET staircase',
    teamPhotoCaption: 'Creative team · 2026-27 Photoshoot',
    teamPhotoPosition: 'object-[50%_26%]',
    source: 'Epiphany 8.1 p.39',
    epiphanyPage: 39,
    head: {
      name: 'Simran Chauhan',
      role: 'Creative Head',
      summary: 'Leads visual direction for event creatives and wrote Epiphany p.8.',
      image: '/images/team/lead-simran-chauhan.webp?v=studio2',
      instagramUrl: 'https://www.instagram.com/p/Ddu2-qAoVoM/',
      source: 'Instagram 25 Sep 2026 (Ddu2-qAoVoM)',
    },
    deputyHead: {
      name: 'Naveen Suthar',
      role: 'Deputy Creative Head',
      summary: 'Supports posters, campus displays, and visual assets for every drive.',
      image: '/images/team/lead-naveen-suthar.webp?v=studio2',
      instagramUrl: 'https://www.instagram.com/p/Ddu28YOocyw/',
      source: 'Instagram 25 Sep 2026 (Ddu28YOocyw)',
    },
  },
  {
    id: 'cultural',
    number: '03',
    shortLabel: 'Cultural',
    name: 'Cultural',
    bgCode: 'CULTURAL',
    tagline: 'Stage plays, music & performances',
    description:
      'Leads cultural programming, awareness street plays for TSDW Anti-Ragging Week, rehearsals, and group performances including Bhajan Sandhya at the Gateway of India.',
    tone: 'cream',
    tags: ['Stage & Music', 'Street Plays', 'Bhajan Sandhya'],
    events: [
      { title: 'Bhajan Sandhya', date: '1 Oct 2026', route: '/stories/bhajan-sandhya' },
      { title: 'TSDW Tiranga Rally & Anti-Ragging Play', date: '14 Aug 2026', route: '/stories/awareness' },
      { title: 'Save Art Foundation Visit', date: 'Sep 2026', route: '/stories/save-art-foundation' },
    ],
    teamPhoto: '/images/team/group-domain-cultural.webp',
    teamPhotoAlt: 'Shruti Nale, Diya Dinesh, and the Cultural domain team photographed on the TCET staircase',
    teamPhotoCaption: 'Cultural team · 2026-27 Photoshoot',
    teamPhotoPosition: 'object-[50%_26%]',
    source: 'Epiphany 8.1 p.41',
    epiphanyPage: 41,
    head: {
      name: 'Shruti Nale',
      role: 'Cultural Head',
      summary: 'Leads cultural programming, awareness plays, and wrote Epiphany p.19.',
      image: '/images/team/lead-shruti-nale.webp?v=studio2',
      instagramUrl: 'https://www.instagram.com/p/Ddu3UT5owa2/',
      source: 'Instagram 25 Sep 2026 (Ddu3UT5owa2)',
    },
    deputyHead: {
      name: 'Diya Dinesh',
      role: 'Deputy Cultural Head',
      summary: 'Supports rehearsals, street plays, and Bhajan Sandhya participation.',
      image: '/images/team/lead-diya-dinesh.webp?v=studio2',
      instagramUrl: 'https://www.instagram.com/p/Ddu3NL_oBzm/',
      source: 'Instagram 25 Sep 2026 (Ddu3NL_oBzm)',
    },
  },
  {
    id: 'documentation',
    number: '04',
    shortLabel: 'Records',
    name: 'Documentation',
    bgCode: 'RECORDS',
    tagline: 'Event logs, reports & archives',
    description:
      'Compiles field records, attendance logs, official reports, and bilingual Hindi and English writing so every dated drive and contributor credit is accurately preserved.',
    tone: 'orange',
    tags: ['Field Logs', 'Reports', 'Hindi & English'],
    events: [
      { title: 'Pen & Pixel', date: '7 Aug 2026', route: '/stories/pen-and-pixel' },
      { title: 'Weekend School Visits', date: 'Weekends', route: '/stories/school-visits' },
      { title: 'Swachhata Pakhwada', date: 'Sep 2026', route: '/stories/swachhata-pakhwada' },
    ],
    teamPhoto: '/images/team/group-domain-documentation.webp',
    teamPhotoAlt: 'Kirti Yadav, Pragya Tripathi, Bhumi Sodagara, and the Documentation domain team photographed on the TCET staircase',
    teamPhotoCaption: 'Documentation team · 2026-27 Photoshoot',
    teamPhotoPosition: 'object-[50%_26%]',
    source: 'Epiphany 8.1 p.36',
    epiphanyPage: 36,
    head: {
      name: 'Kirti Yadav',
      role: 'Documentation Head',
      summary: 'Compiles event records, reports, and Hindi writing in Epiphany p.23.',
      image: '/images/team/lead-kirti-yadav.webp?v=studio2',
      instagramUrl: 'https://www.instagram.com/p/Ddu2hgtIDPJ/',
      source: 'Instagram 25 Sep 2026 (Ddu2hgtIDPJ)',
    },
    deputyHead: {
      name: 'Pragya Tripathi',
      role: 'Deputy Documentation Head',
      summary: 'Supports written field records and authored Epiphany p.16.',
      image: '/images/team/lead-pragya-tripathi.webp?v=studio2',
      instagramUrl: 'https://www.instagram.com/p/Ddu2egsIpLt/',
      source: 'Instagram 25 Sep 2026 (Ddu2egsIpLt)',
    },
  },
  {
    id: 'technical',
    number: '05',
    shortLabel: 'Technical',
    name: 'Technical',
    bgCode: 'SYSTEMS',
    tagline: 'Web tooling, brackets & AV labs',
    description:
      'Oversees technical setups, online competition brackets like Trishool 3.0, digital submission pipelines, AV systems, and the TCET-EWT chapter website.',
    tone: 'black',
    tags: ['Web Tooling', 'Trishool 3.0', 'AV & Labs'],
    events: [
      { title: 'Trishool 3.0', date: '17-18 Jul 2026', route: '/stories/trishool-3' },
      { title: 'Pen & Pixel', date: '7 Aug 2026', route: '/stories/pen-and-pixel' },
      { title: 'EWT Orientation 2026-27', date: '24 Jul 2026', route: '/stories/orientation' },
    ],
    teamPhoto: '/images/team/group-domain-technical.webp',
    teamPhotoAlt: 'Daksh Jain, Shubham Tivarekar, and the Technical domain team photographed on the TCET staircase',
    teamPhotoCaption: 'Technical team · 2026-27 Photoshoot',
    teamPhotoPosition: 'object-[50%_26%]',
    source: 'Epiphany 8.1 p.30',
    epiphanyPage: 30,
    head: {
      name: 'Daksh Jain',
      role: 'Technical Head',
      summary: 'Oversees technical setups, online brackets like Trishool 3.0, and chapter web tooling.',
      image: '/images/team/mgr-daksh-jain.webp?v=studio2',
      instagramUrl: 'https://www.instagram.com/p/Ddu3yxHofYt/',
      source: 'Instagram 25 Sep 2026 (Ddu3yxHofYt)',
    },
    deputyHead: {
      name: 'Shubham Tivarekar',
      role: 'Deputy Technical Head',
      summary: 'Assists digital poster labs, online brackets, and chapter AV setups.',
      image: '/images/team/lead-shubham-tivarekar.webp?v=studio2',
      instagramUrl: 'https://www.instagram.com/p/Ddu3uOTI6Me/',
      source: 'Instagram 25 Sep 2026 (Ddu3uOTI6Me)',
    },
  },
  {
    id: 'events',
    number: '06',
    shortLabel: 'Events',
    name: 'Events',
    bgCode: 'EVENTS',
    tagline: 'Floor planning, scheduling & logistics',
    description:
      'Runs scheduling, on-ground staging, school visit rosters, and lobby operations from Karnival and Orientation to Saturday outreach across partner schools.',
    tone: 'cream',
    tags: ['Staging', 'Karnival', 'School Logistics'],
    events: [
      { title: 'Karnival', date: '3 Jul 2026', route: '/stories/karnival' },
      { title: 'EWT Orientation 2026-27', date: '24 Jul 2026', route: '/stories/orientation' },
      { title: 'Weekend School Visits', date: 'Weekends', route: '/stories/school-visits' },
      { title: 'Rakhi Stall', date: '21 Aug 2026', route: '/stories/rakhi-stall' },
    ],
    teamPhoto: '/images/team/group-domain-events.webp',
    teamPhotoAlt: 'Vaishnavi Pathak, Aryan Gupta, and the Events domain team photographed on the TCET staircase',
    teamPhotoCaption: 'Events team · 2026-27 Photoshoot',
    teamPhotoPosition: 'object-[50%_26%]',
    source: 'Epiphany 8.1 p.31',
    epiphanyPage: 31,
    head: {
      name: 'Vaishnavi Pathak',
      role: 'Event Head',
      summary: 'Runs scheduling and floor planning from Karnival and Orientation to campus stalls.',
      image: '/images/team/mgr-vaishnavi-pathak.webp?v=studio2',
      instagramUrl: 'https://www.instagram.com/p/Ddu4AF8oPgL/',
      source: 'Instagram 25 Sep 2026 (Ddu4AF8oPgL)',
    },
    deputyHead: {
      name: 'Aryan Gupta',
      role: 'Deputy Event Head',
      summary: 'Coordinates school visit schedules, attendance rosters, and event setup.',
      image: '/images/team/lead-aryan-gupta.webp?v=studio2',
      instagramUrl: 'https://www.instagram.com/p/Ddu37vKojL_/',
      source: 'Instagram 25 Sep 2026 (Ddu37vKojL_)',
    },
  },
  {
    id: 'editorial',
    number: '07',
    shortLabel: 'Editorial',
    name: 'Editorial',
    bgCode: 'EDITORIAL',
    tagline: 'Epiphany Vol. 8.1 & student writing',
    description:
      'Edits, curates, and publishes the 50-page Epiphany Vol. 8.1 yearbook gathering student essays, faculty notes, digital posters, and verified drive spreads.',
    tone: 'orange',
    tags: ['Epiphany 8.1', '50 Pages', 'Student Essays'],
    events: [
      { title: 'Epiphany Vol. 8.1 Reader', date: '50 pages', route: '/epiphany' },
      { title: 'Pen & Pixel', date: '7 Aug 2026', route: '/stories/pen-and-pixel' },
      { title: 'All Story Chapters', date: 'Volume index', route: '/stories' },
    ],
    teamPhoto: '/images/team/group-domain-documentation.webp',
    teamPhotoAlt: 'Magazine Head Bhumi Sodagara with the Editorial and Documentation team on the TCET staircase',
    teamPhotoCaption: 'Editorial & Epiphany team · 2026-27 Photoshoot',
    teamPhotoPosition: 'object-[50%_26%]',
    source: 'Epiphany 8.1 p.36 & p.46',
    epiphanyPage: 46,
    head: {
      name: 'Bhumi Sodagara',
      role: 'Magazine Head',
      summary: 'Edited and assembled the 50-page Epiphany Vol. 8.1 edition.',
      image: '/images/team/mgr-bhumi-sodagara.webp?v=studio2',
      instagramUrl: 'https://www.instagram.com/p/Ddu2apYIquG/',
      source: 'Instagram 25 Sep 2026 (Ddu2apYIquG); Epiphany 8.1 p.46',
    },
    deputyHead: null,
    additionalMembers: [
      {
        name: 'Rishita Upadhyay',
        role: 'Editorial & Contributor · p.22',
        summary: 'Editorial board member and author of "What if Talent Had No Address?"',
        image: '/images/portraits/p46_x2913.webp',
        source: 'Epiphany 8.1 p.22, p.46',
      },
      {
        name: 'Sakshi Vishwakarma',
        role: 'Editorial & Contributor · p.15',
        summary: 'Editorial board member and author of "Odyssey of Digital Learning."',
        image: '/images/portraits/p46_x2911.webp',
        source: 'Epiphany 8.1 p.15, p.46',
      },
    ],
  },
  {
    id: 'social',
    number: '08',
    shortLabel: 'Social',
    name: 'Social Media',
    bgCode: 'SOCIAL',
    tagline: 'Public records, recaps & @tcet_ewt',
    description:
      'Captures and publishes drive recaps, core team reveals, reels, and campus callouts on @tcet_ewt, keeping a live public archive of every semester.',
    tone: 'black',
    tags: ['@tcet_ewt', 'Drive Recaps', 'Core Reveals'],
    events: [
      { title: 'Membership Drive', date: '13-15 Jul 2026', route: '/join' },
      { title: 'Karnival', date: '3 Jul 2026', route: '/stories/karnival' },
      { title: 'Drive Calendar', date: '2026-27', route: '/calendar' },
    ],
    teamPhoto: '/images/team/group-domain-creative.webp',
    teamPhotoAlt: 'Social Media Head Rudra Mishra with the Creative & Social Media team on the TCET staircase',
    teamPhotoCaption: 'Social Media & Creative desk · 2026-27 Photoshoot',
    teamPhotoPosition: 'object-[50%_26%]',
    source: 'Epiphany 8.1 p.33',
    epiphanyPage: 33,
    head: {
      name: 'Rudra Mishra',
      role: 'Social Media Head',
      summary: 'Publishes drive recaps, the core reveal archive, and campus callouts on @tcet_ewt.',
      image: '/images/team/mgr-rudra-mishra.webp?v=studio2',
      instagramUrl: 'https://www.instagram.com/p/Ddu3CPdIhyQ/',
      source: 'Instagram 25 Sep 2026 (Ddu3CPdIhyQ)',
    },
    deputyHead: null,
    deskLink: {
      label: '@tcet_ewt on Instagram',
      detail: 'Follow live drive recaps, reels, and the 25 Sep core reveal archive published by the social desk.',
      url: 'https://www.instagram.com/tcet_ewt/',
    },
  },
];
