import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'public');
const SRC_DIR = path.join(ROOT, 'src');
const INDEX_HTML = path.join(ROOT, 'index.html');
const SNAPSHOT_JSON = path.join(PUBLIC_DIR, 'data', 'snapshot.json');

const STATIC_ROUTES = new Set([
  '/',
  '/programmes',
  '/stories',
  '/calendar',
  '/upcoming',
  '/epiphany',
  '/wada',
  '/passport',
  '/about',
  '/team',
  '/contact',
  '/join',
  '/member',
  '/admin',
  '/404',
]);

const SNAPSHOT_FORBIDDEN_PATTERNS = [
  { label: 'pledge', regex: /\bpledges?\b/i },
  { label: 'donation_code', regex: /\bdonation_codes?\b/i },
  { label: 'demoCode', regex: /\bdemoCode\b/i },
  { label: 'ledger', regex: /\bledger\b/i },
  { label: 'crypto.getRandomValues', regex: /crypto\.getRandomValues/i },
  { label: 'Supabase', regex: /\bsupabase\b/i },
];

const KNOWN_STORY_SLUGS = new Set([
  'karnival',
  'trishool-3',
  'orientation',
  'school-visits',
  'pen-and-pixel',
  'awareness',
  'rakhi-stall',
  'swachhata-pakhwada',
  'save-art-foundation',
  'bhajan-sandhya',
  'impact',
  'membership-drive',
  'community-training',
]);

function walkFiles(dir, predicate) {
  if (!fs.existsSync(dir)) return [];
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(fullPath, predicate));
    } else if (entry.isFile() && predicate(fullPath)) {
      results.push(fullPath);
    }
  }
  return results;
}

function normalizeRoute(rawHref) {
  const withoutHash = rawHref.split('#')[0] ?? '';
  const withoutQuery = withoutHash.split('?')[0] ?? '';
  if (withoutQuery.length > 1 && withoutQuery.endsWith('/')) {
    return withoutQuery.slice(0, -1);
  }
  return withoutQuery || '/';
}

function isDynamicAssetOrExternal(href) {
  return (
    href.startsWith('http://') ||
    href.startsWith('https://') ||
    href.startsWith('mailto:') ||
    href.startsWith('tel:') ||
    href.startsWith('data:') ||
    href.startsWith('blob:') ||
    href.startsWith('#') ||
    href.startsWith('javascript:') ||
    href.includes('${')
  );
}

function isValidRoute(pathname) {
  if (STATIC_ROUTES.has(pathname)) return true;
  if (pathname.startsWith('/stories/')) {
    const slug = pathname.slice('/stories/'.length);
    return slug.length > 0 && !slug.includes('/') && KNOWN_STORY_SLUGS.has(slug);
  }
  if (
    pathname.startsWith('/images/') ||
    pathname.startsWith('/data/') ||
    pathname.startsWith('/manifest.json') ||
    pathname === '/site.webmanifest' ||
    pathname.startsWith('/favicon') ||
    pathname.startsWith('/assets/') ||
    pathname.endsWith('.pdf')
  ) {
    if (pathname === '/site.webmanifest') {
      return fs.existsSync(path.join(PUBLIC_DIR, 'site.webmanifest'));
    }
    return true;
  }
  return false;
}

function lineNumberAt(text, index) {
  return text.slice(0, index).split('\n').length;
}

function checkFileLinks(filePath, issues) {
  const text = fs.readFileSync(filePath, 'utf8');
  const rel = path.relative(ROOT, filePath).replace(/\\/g, '/');

  const hrefPattern = /\b(?:href|to)=["']([^"']+)["']/g;
  for (const match of text.matchAll(hrefPattern)) {
    const raw = match[1].trim();
    if (!raw || isDynamicAssetOrExternal(raw)) continue;
    if (!raw.startsWith('/')) continue;
    const pathname = normalizeRoute(raw);
    if (!isValidRoute(pathname)) {
      issues.push(`${rel}:${lineNumberAt(text, match.index ?? 0)} [broken-route] ${raw}`);
    }
  }

  const imagePattern = /["'(](\/images\/[^"')\s?#]+)["')]/g;
  for (const match of text.matchAll(imagePattern)) {
    const imgUrl = match[1];
    if (imgUrl.includes('${')) continue;
    const diskPath = path.join(PUBLIC_DIR, imgUrl.replace(/^\//, ''));
    if (!fs.existsSync(diskPath)) {
      issues.push(`${rel}:${lineNumberAt(text, match.index ?? 0)} [missing-image] ${imgUrl}`);
    }
  }
}

function checkSnapshotJson(issues) {
  if (!fs.existsSync(SNAPSHOT_JSON)) {
    issues.push('public/data/snapshot.json [missing-file] snapshot.json not found');
    return;
  }
  const text = fs.readFileSync(SNAPSHOT_JSON, 'utf8');
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (err) {
    issues.push(
      `public/data/snapshot.json [invalid-json] ${err instanceof Error ? err.message : String(err)}`,
    );
    return;
  }

  if (parsed && Array.isArray(parsed.events)) {
    for (const evt of parsed.events) {
      if (evt && typeof evt.slug === 'string' && evt.slug.length > 0) {
        KNOWN_STORY_SLUGS.add(evt.slug);
      }
      if (evt && typeof evt.route === 'string') {
        const pathname = normalizeRoute(evt.route);
        if (!isValidRoute(pathname)) {
          issues.push(`public/data/snapshot.json [broken-route] event ${evt.id}: ${evt.route}`);
        }
      }
    }
  }

  for (const navKey of ['navigation', 'secondaryNavigation']) {
    const items = parsed?.site?.[navKey];
    if (!Array.isArray(items)) continue;
    for (const item of items) {
      if (item && typeof item.to === 'string') {
        const pathname = normalizeRoute(item.to);
        if (!isValidRoute(pathname)) {
          issues.push(`public/data/snapshot.json [broken-route] site.${navKey}: ${item.to}`);
        }
      }
    }
  }

  const lines = text.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    for (const rule of SNAPSHOT_FORBIDDEN_PATTERNS) {
      if (rule.regex.test(line)) {
        issues.push(
          `public/data/snapshot.json:${i + 1} [forbidden-donation-keyword:${rule.label}] ${line.trim().slice(0, 120)}`,
        );
      }
    }
  }

  const imagePattern = /"(\/images\/[^"]+)"/g;
  for (const match of text.matchAll(imagePattern)) {
    const imgUrl = match[1];
    const diskPath = path.join(PUBLIC_DIR, imgUrl.replace(/^\//, ''));
    if (!fs.existsSync(diskPath)) {
      issues.push(
        `public/data/snapshot.json:${lineNumberAt(text, match.index ?? 0)} [missing-image] ${imgUrl}`,
      );
    }
  }
}

function main() {
  const issues = [];
  checkSnapshotJson(issues);

  const targets = [];
  if (fs.existsSync(INDEX_HTML)) targets.push(INDEX_HTML);
  targets.push(...walkFiles(SRC_DIR, (p) => /\.(tsx|ts|css)$/i.test(p)));

  for (const filePath of targets) {
    checkFileLinks(filePath, issues);
  }

  if (issues.length > 0) {
    process.stderr.write(`[link-check] failed with ${issues.length} issue(s):\n`);
    for (const issue of issues) {
      process.stderr.write(`  - ${issue}\n`);
    }
    process.exit(1);
  }

  process.stdout.write(
    `[link-check] passed: checked ${targets.length} source file(s) and public/data/snapshot.json (0 broken links, 0 missing images)\n`,
  );
}

main();
