# Civic — AI Agent Memory & Project Reference

> **Read this at the start of every session. It contains everything you need to know.**

---

## Project Overview

| Field | Value |
|-------|-------|
| **Name** | Civic |
| **Type** | Citizen civic issue reporting platform |
| **Stack** | Next.js 14 (App Router) · Tailwind CSS · Supabase · PostGIS · pgvector |
| **Hosting** | Vercel (frontend) · Supabase (backend) |
| **Design Theme** | "Civic Elegance — The Digital Town Hall" |
| **Primary Color** | `#003364` Navy Blue |
| **Surface Color** | `#f8f9fb` (used as explicit `background-color` on `html`/`body`) |
| **Dev URL** | `localhost:3000` (`npm run dev`) |
| **Production URL** | `https://civic-demo-ten.vercel.app` |
| **GitHub Repo** | `https://github.com/dheerajtibrewal/civic` |
| **Stitch Design ID** | `6727449776161215044` |

---

## Current Status — What Is Working

### Authentication ✅
- Email/password registration and login — **fully working**
- Google OAuth — **fully working** (configured in Supabase dashboard)
- Auth tokens persist to cookies with `Path=/` and `SameSite=Lax`
- `on_auth_user_created` trigger auto-creates a `profiles` row on signup
- Middleware protects routes — unauthenticated users redirect to `/auth/login`
- Login redirects to `/my-reports` after success
- OAuth errors are caught and shown as user-friendly messages on the login page

### Database ✅
- Migration file: `supabase/migrations/complete_migration.sql` — **executed in Supabase**
- Fix file: `supabase/migrations/fix_auth_trigger.sql` — **executed in Supabase** (fault-tolerant trigger)
- All tables exist and are live

### Pages & Routes ✅

| Route | Status | Data Source |
|-------|--------|-------------|
| `/` | ✅ Working | Static stats + **Recharts analytics from real Supabase data** |
| `/feed` | ✅ Working | **Real Supabase data** — Realtime + filters + upvote |
| `/report` | ✅ Working | **Fully wired to Supabase** — map, submit saves to DB, redirects to tracking |
| `/tracking/[id]` | ✅ Working | **Real Supabase data** — title, status, timeline, map, evidence gallery |
| `/my-reports` | ✅ Working | **Real Supabase data** (live) |
| `/my-profile` | ✅ Working | **Real Supabase data** (live) |
| `/auth/login` | ✅ Working | Supabase Auth |
| `/auth/register` | ✅ Working | Supabase Auth |
| `/about` | ✅ Working | Static content |

### Navbar ✅
- Responsive across all screen sizes
- **Mobile** (< 768px): Hamburger menu (☰) with all nav links + user section
- **Tablet** (768–1023px): Nav links visible + "Report" button (short label)
- **Desktop** (1024px+): Full nav + "Report an Issue" button + user name
- Shows user avatar (Google photo or initials), name, dropdown menu when logged in
- Shows Sign In / Sign Up buttons when logged out

### My Reports Page (`/my-reports`) ✅
- Fetches real user data from Supabase
- Shows actual name (from Google metadata or registration)
- Shows Google profile picture if signed in with Google
- Stats (reports count, active, resolved) calculated from real issues
- Impact score from `profiles.reputation_score`
- Activity list shows real issues submitted by user
- Empty state with CTA if no reports yet

### My Profile Page (`/my-profile`) ✅
- Protected route (redirects to login if not authenticated)
- Shows Google avatar if available
- Auto-creates profile row if missing (handles Google OAuth users with no profile row)
- Uses `.maybeSingle()` — no 406 errors
- Edit name and bio with save/cancel
- Stats: Issues Reported, Reputation Score, Member Since

---

## Database Schema

### Tables (all in `public` schema)

| Table | Purpose |
|-------|---------|
| `profiles` | User profiles (extends `auth.users`) |
| `issues` | Civic issues reported by citizens |
| `reports` | Individual reports linked to issues |
| `categories` | Issue categories (5 seeded) |
| `wards` | Administrative divisions (2 seeded) |
| `upvotes` | User upvotes on issues |
| `media` | File attachments for issues/reports |
| `timeline_events` | Status change history per issue |
| `escalations` | Issue escalation records |
| `notifications` | User notifications |

### Key Columns — Issues Table
```
id UUID, title TEXT, description TEXT,
location GEOMETRY(POINT,4326), ward_id INT, category_id INT,
status TEXT (open|in_progress|resolved|closed),
priority_level TEXT (low|medium|high|emergency),
impact_score INT, submitted_by UUID → profiles.id,
is_anonymous BOOLEAN DEFAULT false,
created_at TIMESTAMPTZ
```

### Key Columns — Profiles Table
```
id UUID → auth.users.id,
display_name TEXT, avatar_url TEXT, bio TEXT,
reputation_score INT, issues_created INT,
upvotes_received INT, created_at TIMESTAMPTZ
```

### Key Columns — Media Table
```
id UUID, issue_id UUID → issues.id,
report_id UUID → reports.id,
media_type TEXT (image|video),
file_url TEXT NOT NULL,       ← IMPORTANT: column is file_url, NOT url
file_size INTEGER, mime_type TEXT,
created_at TIMESTAMPTZ
```
> **Critical**: The column is `file_url`, not `url`. All inserts and selects must use `file_url`.
> There is NO `uploaded_by` column on the `media` table — do not include it in inserts.

### Active Triggers
- `on_auth_user_created` — creates `profiles` row on new user signup (fault-tolerant with `EXCEPTION WHEN OTHERS THEN`)
- `upvote_impact_trigger` — updates `impact_score` when upvotes change
- `location_ward_trigger` — auto-assigns `ward_id` from geometry
- `status_change_trigger` — logs to `timeline_events` on status change

### Seeded Data
- **5 categories**: Road Maintenance, Sanitation & Waste, Public Safety, Parks & Recreation, Graffiti & Vandalism
- **2 wards**: Downtown, Harbor
- **6 test issues** with UUIDs (see `complete_migration.sql`)

---

## Tech Stack & Key Files

### Supabase Clients
- `lib/supabase/client.ts` — Browser client with cookie persistence (`Path=/`, `SameSite=Lax`)
- `lib/supabase/server.ts` — Server client for API routes and middleware
- `lib/supabase/auth.ts` — Auth helpers (`signOut`, etc.)
- `middleware.ts` — Route protection, reads session from cookies

### Component Library (`app/components/`)

**UI Primitives** (`ui/`):
- `Button.tsx` — 4 variants: primary (navy/white), secondary (gray/white), tertiary (brown), ghost
- `Card.tsx` — 4 variants: default, elevated, filled, bordered
- `Badge.tsx` — 6 variants: resolved, in-progress, urgent, reported, verified, default
- `Input.tsx` — Label, error state, icon support
- `IssueCard.tsx` — Issue display with category, severity, status badges; interactive upvote button with optimistic toggle; shows reporter's `display_name` or "Anonymous" badge; `submitterName`, `isAnonymous` props (client component)
- `LocationMap.tsx` — Leaflet + OpenStreetMap interactive map (dynamic, no SSR); supports click-to-pin, reverse geocoding, and `readOnly` prop for tracking page
- `ProgressRing.tsx` — Animated SVG circular progress
- `ProgressBar.tsx` — Animated linear progress bar
- `Timeline.tsx` — Vertical status timeline
- `BackButton.tsx` — Navigation back button
- `Avatar.tsx` — Profile image with badge overlay

**Features** (`features/`):
- `AnalyticsCharts.tsx` — Recharts BarCharts (issues by category + by status); dynamically imported (SSR disabled)

**Shared** (`shared/`):
- `Navbar.tsx` — Responsive navbar with hamburger menu, user profile dropdown
- `Footer.tsx` — 4-column footer with links and branding

### API Routes (`app/api/`)
All marked `export const dynamic = 'force-dynamic'` to prevent static generation.
- `/api/issues` — List/create issues
- `/api/issues/[id]` — Get single issue
- `/api/issues/[id]/upvote` — Upvote an issue
- `/api/reports` — Create report
- `/api/feed` — Community feed with filters
- `/api/user/profile` — User profile
- `/api/user/notifications` — User notifications
- `/api/user/reports` — User's submitted reports

---

## Design System

- **Colors**: 47 tokens in Tailwind. Primary `#003364`, Secondary `#48626E`, Tertiary `#572500`
- **Typography**: Headings = Manrope (600–700), Body = Inter (400–600)
- **Spacing**: 4px base unit
- **No borders** — use background color shifts and tonal layering instead
- **Navbar**: Glass morphism (`backdrop-filter: blur`)
- **Text on primary buttons**: Always `text-white` (13.7:1 contrast — WCAG AAA)
- **Active filter buttons**: Always `text-white`
- **Page background**: `#f8f9fb` set as explicit hex on `html` and `body` (both inline style and CSS) — do not rely on CSS custom properties alone or a flash will occur on navigation
- See `DESIGN_SYSTEM.md` for full token reference

---

## What Still Needs Work

### Remaining / Future Work
- **Admin panel** — no UI for departments to update issue status
- **Pagination** — `/feed` loads 20 issues; no load-more from DB yet
- **Ward names in feed** — issues show "Ward {id}" instead of real ward name (needs join)
- **Smart Duplicate Detection** — listed on About page as a feature but NOT implemented; no AI/logic exists
- **Smart auto-categorization** — About page says issues are "automatically routed to departments" but category is manually selected by user; no routing exists

---

## Development Rules

- Always read a file before modifying it
- `npm run build` must pass (0 errors) before ending any session
- No `console.log` in production code (except auth debugging in `client.ts`)
- All API routes must have `export const dynamic = 'force-dynamic'`
- All pages must have `export const dynamic = 'force-dynamic'` (prevents SSR prerender crash with Supabase)
- Root `app/layout.tsx` has `export const dynamic = 'force-dynamic'` — do not remove it
- Pages that also `import dynamic from 'next/dynamic'` must rename the import to `nextDynamic` to avoid naming conflict
- `lib/supabase/client.ts` uses `||` fallback for env vars (not `??`) to handle empty strings during build
- Supabase client must NEVER be initialized at module level — always inside `useEffect` or function body
- Cron routes (`app/api/cron/`) must create Supabase client inside the handler function, not at module level
- Text on navy/dark backgrounds must use `text-white`, never `text-on-primary`
- Use `.maybeSingle()` for Supabase queries that may return 0 rows (`.single()` throws 406)
- All page root divs must have `page-wrapper` class (prevents mobile horizontal scroll)
- `media` table insert: use `file_url` (not `url`); do NOT include `uploaded_by` (column doesn't exist)
- Background color must be set as literal `#f8f9fb` hex on `html`/`body` — not only as Tailwind class — to prevent navigation flash
- Only add features explicitly requested — no scope creep

---

## Running the Project

```bash
npm run dev      # Start dev server on localhost:3000
npm run build    # Production build (must have 0 errors)
npm run lint     # ESLint check
```

**Environment variables** (in `.env` locally, set in Vercel dashboard for production):
```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
OPENAI_API_KEY=
CRON_SECRET=
```

---

## Report Form — How Submission Works (`/report`)

- **Step 1**: Upload photo/video — tap anywhere on the upload zone or "Choose File" button; accepted types: `image/jpeg, image/png, video/mp4, image/*`; max 25MB; errors shown inline (no `alert()`)
- **Step 2**: Interactive Leaflet map (OpenStreetMap, free) — auto-detects location via `navigator.geolocation` (15s timeout), click/tap-to-pin, address search via Nominatim API
- **Step 3**: Title + Category + Description + **Anonymous toggle** → on submit, inserts into `issues` table with `is_anonymous` flag
- **On submit**: checks auth → inserts row → uploads file to `issue-media` Storage bucket → inserts `media` row with `file_url` → redirects to `/tracking/{newIssueId}?lat=...&lng=...`
- **Geometry**: coords passed as `SRID=4326;POINT(lng lat)` WKT (PostgREST accepts this for PostGIS columns)
- **Category mapping** (`CATEGORY_MAP` in `report/page.tsx`): label string → `category_id` 1–5
- **react-leaflet must stay at v4.x** — v5 requires React 19, this project uses React 18
- **Mobile UX**: full-width submit button with spinner; back button available from step 2+; remove button on uploaded images always visible on mobile

---

## Tracking Page — How It Works (`/tracking/[id]`)

- Fetches issue via `useRealtimeIssue` hook (real-time updates via Supabase Realtime)
- **Response Timer**: initialised from `issue.created_at` — shows real elapsed time, not 0 on every load; ticks every second; format `HH:MM:SS` or `Xd HH:MM` for issues open >24h
- **Map**: uses URL params `?lat=&lng=` (set on submit); fallback fetches coords via `get_issue_coords` RPC if navigated directly
- **Evidence Gallery**: fetches `media` table (`file_url`, `media_type`) for the issue; shown as responsive 2–3-col grid; tap to open lightbox; lightbox supports swipe (mobile), keyboard arrows, prev/next buttons, `Esc` to close
- **Timeline**: fetches `timeline_events`; falls back to default 4-step timeline based on `issue.status`
- **Civic Pulse ring**: animated SVG progress ring based on issue status (open=10%, in_progress=55%, resolved/closed=100%)

---

## SQL Migrations — What Needs to Be Run in Supabase

| File | Status | What it does |
|------|--------|-------------|
| `supabase/migrations/complete_migration.sql` | ✅ Executed | All tables, triggers, seed data, base RLS policies |
| `supabase/migrations/fix_auth_trigger.sql` | ✅ Executed | Fault-tolerant auth trigger |
| `supabase/migrations/notifications_and_storage.sql` | ⚠️ Run this | Storage bucket, RLS policies, notification triggers, `get_issue_coords` RPC |
| `supabase/migrations/add_anonymous_flag.sql` | ⚠️ Run this | Adds `is_anonymous BOOLEAN DEFAULT false` to `issues` table |
| `supabase/migrations/fix_media_rls.sql` | ⚠️ **Run this — blocks photo uploads** | Adds INSERT RLS policy on `media` table; without it all photo uploads return 403 Forbidden |

Also run these RLS policies manually in SQL Editor (required for issue submission):
```sql
CREATE POLICY "Users can insert own issues"
  ON public.issues FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = submitted_by);

CREATE POLICY "Issues are publicly readable"
  ON public.issues FOR SELECT TO public
  USING (true);
```

---

## Key Bug Fixes

| Issue | Root Cause | Fix |
|-------|------------|-----|
| Google OAuth not redirecting | Cookies set on wrong response object in `auth/callback/route.ts` | Create `redirectResponse` first, attach cookies, return same object |
| `/my-profile` 406 error | `.single()` throws 406 on 0 rows | Changed to `.maybeSingle()` + auto-upsert profile if missing |
| RLS blocking issue submission | No INSERT policy on `issues` table | Added `Users can insert own issues` RLS policy |
| Avatar blank / broken image | No `onError` handler — failed Google URL showed empty circle | Added `avatarError` state + `onError` fallback to letter initial in Navbar, My Profile, My Reports |
| Map missing on tracking page (direct nav) | Map coords only in URL params — not present when navigating directly | Added `get_issue_coords` Supabase RPC; tracking page calls it as fallback when URL params absent |
| Reporter name not shown on feed cards | `useRealtimeIssues` only selected `issues.*` with no profile join | Changed to `select('*, profiles!submitted_by(display_name)')` ; IssueCard shows `display_name` or "Anonymous" badge |
| Vercel build crash — "Invalid supabaseUrl" | `createBrowserClient` called at module level / during SSR prerender with empty env vars | Moved Supabase client init inside `useEffect` in `useAuth.ts`; added `||` fallback in `client.ts`; added `force-dynamic` to root layout |
| Vercel build — `dynamic` name conflict | Pages using `import dynamic from 'next/dynamic'` AND `export const dynamic = 'force-dynamic'` clash | Renamed `next/dynamic` import to `nextDynamic` in affected pages |
| Cron routes failing at build time | `createClient()` called at module level outside handler function | Moved `createClient()` inside the handler function body in both cron routes and `lib/escalation.ts` |
| Horizontal page scroll on mobile (iPhone) | Feed page used negative margin hack; flex-col containers don't constrain child width on iOS Safari | Added `.page-wrapper` CSS class (`overflow-x: hidden`) to ALL page root divs; `w-full min-w-0` on all `main` elements |
| Filter buttons not wrapping on mobile | Primary filter row used `flex flex-wrap` with no width constraint | Changed to `grid grid-cols-2 sm:flex sm:flex-wrap` |
| Hamburger requires 2 taps on iOS | iOS Safari with `backdrop-filter: blur` eats first tap; `touch-action: manipulation` alone is not enough | Added `onTouchEnd={(e) => { e.preventDefault(); toggle() }}` + `onClick` as desktop fallback on all navbar toggle buttons (hamburger, notification bell, user menu). `preventDefault` in `onTouchEnd` suppresses the subsequent synthetic click so it doesn't double-fire. |
| Issue cards content clipped on mobile | `min-w-max` on upvote button, no `overflow-hidden` on card | `flex-shrink-0` on upvote; `overflow-hidden` on card link; `min-w-0` on flex row |
| Response timer starts at 0 on every load | `elapsed` initialised to `0`, no relation to actual issue age | Two effects: one sets initial elapsed from `issue.created_at` diff; second ticks. Removed `% 360000` cap. Shows `Xd HH:MM` for >24h issues |
| Tracking page horizontal scroll on mobile | Missing `page-wrapper` class on outer div | Added `page-wrapper` class |
| Page transition white/black flash | `html`/`body` had no background before CSS custom properties resolved | Set `background-color: #f8f9fb` as literal hex in globals.css AND as inline `style` in layout.tsx; added CSS View Transitions API for smooth 160ms fade |
| Media 403 Forbidden on photo upload | No INSERT RLS policy on `media` table (only SELECT existed) | Created `fix_media_rls.sql` — must be run in Supabase SQL Editor |
| Media 400 Bad Request on fetch | Query used column name `url`; actual column is `file_url` | Fixed select to `file_url`; fixed insert to `file_url`; removed non-existent `uploaded_by` from insert |
| Report page file upload broken on mobile (iOS) | Drag-drop area only had a button, not tappable as a whole; `accept` used extensions not MIME types | Added `onClick` to entire drag zone; changed `accept` to `image/jpeg,image/png,video/mp4,image/*`; extension fallback in validation |
| File remove button invisible on touch devices | `opacity-0 group-hover:opacity-100` — hover never fires on mobile | `opacity-100 sm:opacity-0 sm:group-hover:opacity-100` |
| Report form submit freezes on session failure | `isSubmitting` set to `true` but not reset when `!session` returns early | Added `setIsSubmitting(false)` before redirect |
| `alert()` calls break mobile UX | Native alert blocks JS thread on iOS | Replaced with inline `uploadError` state |
| Report buttons crowded on small screens | Fixed `px-10 py-4` sizing, `flex-col md:flex-row` layout | Full-width submit with spinner; back button beside it |

---

## Complete Feature Inventory

| Feature | Working | Technology Used |
|---------|---------|----------------|
| Email/password auth | ✅ | Supabase Auth |
| Google OAuth | ✅ | Supabase Auth + OAuth |
| Protected routes | ✅ | Next.js Middleware + cookies |
| 3-step report form | ✅ | Next.js form + Supabase DB insert |
| GPS auto-location | ✅ | Browser `navigator.geolocation` (15s timeout) |
| Interactive map (report) | ✅ | Leaflet + react-leaflet v4 + OpenStreetMap |
| Address search | ✅ | Nominatim API (free, no key) |
| Reverse geocoding | ✅ | Nominatim API |
| File upload | ✅ | Supabase Storage (`issue-media` bucket) — requires `fix_media_rls.sql` in DB |
| Evidence gallery on tracking page | ✅ | `media` table (`file_url` col); 2–3-col grid; lightbox with swipe/keyboard/prev-next |
| Community feed | ✅ | Supabase DB + Realtime |
| Feed filters + sort | ✅ | Client-side on live Supabase data |
| Upvoting | ✅ | `upvotes` table + `/api/issues/[id]/upvote` |
| Issue tracking page | ✅ | Supabase DB + `useRealtimeIssue` hook |
| Map on tracking page | ✅ | Leaflet (readOnly) + `get_issue_coords` RPC |
| Response timer (real elapsed time) | ✅ | Initialised from `issue.created_at`; ticks live |
| Real-time feed updates | ✅ | Supabase Realtime (postgres_changes INSERT) |
| Real-time status updates | ✅ | Supabase Realtime (postgres_changes UPDATE) |
| Notification bell | ✅ | Supabase DB + Realtime subscription |
| Notification triggers | ✅ | PostgreSQL DB triggers (on issue INSERT/UPDATE) |
| My Reports page | ✅ | Supabase query by `submitted_by` |
| My Profile page | ✅ | Supabase `profiles` table |
| Impact score | ✅ | `impact_score` column + `upvote_impact_trigger` |
| Incident timeline | ✅ | `timeline_events` table + DB triggers |
| Avatar fallback | ✅ | `onError` state → letter initial fallback |
| Anonymous reporting | ✅ | `is_anonymous` column + toggle on Step 3; feed shows "Anonymous" badge |
| Reporter name on feed cards | ✅ | `profiles!submitted_by(display_name)` join; hidden if `is_anonymous = true` |
| Impact analytics dashboard | ✅ | Recharts BarCharts on `/` — live issues by category + status |
| Smooth page transitions | ✅ | CSS View Transitions API (`@view-transition { navigation: auto }`) — 160ms fade |
| Mobile-first UX | ✅ | `page-wrapper` overflow guard; `touch-action: manipulation`; responsive grids; inline errors |
| Smart Duplicate Detection | ❌ | Not implemented — About page copy only |
| Auto department routing | ❌ | Not implemented — manual category selection only |
| Admin panel | ❌ | No UI for departments to update status |

---

**Last Updated**: Session 30 — March 27, 2026
**Build Status**: ✅ Passing (0 errors)
**Auth Status**: ✅ Email + Google OAuth fully working
**Database Status**: ✅ Live — all tables, triggers, seed data in place
**Media Uploads**: ⚠️ Requires `fix_media_rls.sql` to be run in Supabase SQL Editor to unblock 403 on INSERT
**Report Form**: ✅ Fully wired — map + file upload + anonymous toggle + DB insert + redirect to tracking
**Tracking Page**: ✅ Real elapsed timer + evidence gallery (lightbox) + map + timeline + status ring
**Deployment**: ✅ Deployed to Vercel — `https://civic-demo-ten.vercel.app`
**GitHub**: ✅ Public repo at `https://github.com/dheerajtibrewal/civic`
**Vercel Notes**: NEXT_PUBLIC_ env vars must be set in Vercel dashboard AND a redeploy triggered after adding them. Supabase Auth redirect URLs must include the Vercel domain in Supabase → Authentication → URL Configuration.
