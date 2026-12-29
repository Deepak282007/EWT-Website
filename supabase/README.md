# Supabase setup: The Open Book

Free-tier backend for RSVPs, Join submissions, moderated margin notes, volunteer passport stamps, photo consent flags, chapters, and Epiphany magazine indexing. The site ships `public/data/snapshot.json` as a static fallback so a 7-day Supabase idle pause never leaves visitors on a spinner.

## 1. Create the project

1. Create a new project on the free tier at `https://supabase.com/dashboard` in the closest region such as `ap-south-1` Mumbai.
2. Copy the Project URL and `anon` public key from Project Settings -> API.
3. Copy `.env.example` to `.env.local` with those two values, and add the same two as Cloudflare Pages environment variables:
```
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```
Never commit the `service_role` key or expose it in Vite env vars.

## 2. Apply schema, RLS, CMS, and member tables

Open the SQL Editor in Supabase and run these files in order:

1. `supabase/schema.sql` creates all 10 tables, constraints, indexes, `pgcrypto`, and `updated_at` triggers (`profiles`, `events`, `registrations`, `chapters`, `artifacts`, `notes`, `stamps`, `photos`, `epiphany_issues`, `epiphany_articles`).
2. `supabase/rls.sql` enables RLS on every table and defines `public.is_admin_or_faculty()` plus public read, public insert, and admin or faculty write policies.
3. `supabase/migrations_cms_and_members.sql` adds `site_state`, `ewt_event_columns`, `ewt_members`, `ewt_correction_requests`, and the `ewt_member_login` / `ewt_member_change_password` RPCs.
4. `private/supabase-seed-members.sql` (local, gitignored) upserts the 153 credentialed members with salted SHA-256 hashes and verified activity hours.
5. `supabase/bootstrap.sql` creates the `ewt-media` bucket/policies and promotes the admin account.

## 3. Configure admin and faculty access

1. Enable Email auth (or magic link) under Authentication -> Providers.
2. Create the initial admin auth account for `tcetewt@gmail.com`.
3. Run `supabase/bootstrap.sql`. It inserts the matching `public.profiles` row with `role = 'admin'` and mirrors `{"role": "admin"}` into `auth.users.raw_app_meta_data` so `public.is_admin_or_faculty()` passes. For additional faculty, insert their profile with `role = 'faculty'`.

## 4. Storage bucket

`supabase/bootstrap.sql` creates the public `ewt-media` bucket because `/admin` reads uploaded PDFs and images through `storage.getPublicUrl()`. Uploads are restricted to `public.is_admin_or_faculty()`. Consent-gated school photos stay on the local static assets until written consent is recorded.

## 5. Privacy and consent checks

Before publishing live data, verify these rules:

- `photos`, `artifacts`, and `chapters` return rows to `anon` only when `published = true AND consent_verified = true`. Epiphany school-visit photos from pages `35`, `38` (`p38_x2875.webp`), and `39` stay `consent_verified = false` until written consent is filed.
- `registrations` allows public `INSERT` for event RSVPs and 5-field Join forms, while reads and updates stay restricted to `admin` and `faculty`.
- `notes` submitted by the public insert with `approved = false` and `consent_verified = false`. Public reads require `approved = true AND consent_verified = true`.
- Do not add attendance or fine tables or endpoints.

## 6. Remove client-side seed roster (strict production auth)

Once `private/supabase-seed-members.sql` has been executed in Supabase SQL Editor and your admin account exists in `auth.users` + `public.profiles` (`role = 'admin'`), set this build-time environment variable in Cloudflare Pages:

```
VITE_DISABLE_LOCAL_SEED=true
```

Re-running `npm run build` then:
- Replaces `src/data/memberRosterSeed.ts` (`176.9 kB` client-side roster with salted hashes) with an empty stub so zero member records or password hashes ship in `dist/`.
- Requires `/member` logins and password rotations to run strictly through `ewt_member_login` / `ewt_member_change_password` RPCs.
- Requires `/admin` logins to authenticate strictly through Supabase Auth (`email + password` with `profiles.role IN ('admin', 'faculty')`).
