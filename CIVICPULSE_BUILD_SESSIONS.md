# CivicPulse — Session-by-Session Build Plan

> This document contains exact prompts for Claude Code, structured across sessions.
> Each session is designed for a 2-3 hour sitting.
> All prompts incorporate lessons learned from our previous Stitch → Claude Code issues.

---

## BEFORE YOU START — API Keys Checklist

Get these ready before Session 1. You'll need them at various points:

| Service | What to Get | Where | Cost | Needed By |
|---------|------------|-------|------|-----------|
| **Supabase** | Project URL + anon key + service_role key | supabase.com → New Project → Settings → API | Free | Session 1 |
| **OpenAI** | API key for embeddings | platform.openai.com → API Keys | ~$5 credit (lasts months) | Session 4 |
| **Google Stitch** | API key for MCP | stitch.withgoogle.com → Settings → API Keys | Free | Session 1 |
| **Resend** | API key for transactional emails | resend.com → API Keys | Free (100 emails/day) | Session 6 |
| **Twilio** (Phase 2) | Account SID + Auth Token + WhatsApp number | twilio.com → Console | Free trial $15 credit | Session 8+ |
| **Mapbox** (Phase 2) | Access token for advanced heatmap | mapbox.com → Account → Tokens | Free (50K loads/mo) | Session 8+ |

**Stitch MCP should already be connected** (we did this earlier). Verify:
```bash
claude mcp list | grep stitch
```

---

## SESSION 0: Project Setup & CLAUDE.md (30 minutes)

### What this session does
Creates the project, installs dependencies, sets up CLAUDE.md with ALL the rules
we learned from past mistakes, and connects Supabase.

### Pre-requisites
- Supabase project created (free tier)
- Stitch MCP connected to Claude Code
- Node.js 18+ installed

### Prompt for Claude Code

```
I'm building CivicPulse — a citizen civic issue reporting platform.

FIRST, create the project:

1. Initialize a Next.js 14 app with App Router:
   npx create-next-app@latest civicpulse --typescript --tailwind --eslint --app --src-dir=false --import-alias "@/*"

2. Install dependencies:
   npm install @supabase/supabase-js @supabase/ssr leaflet react-leaflet
   npm install lucide-react framer-motion clsx tailwind-merge
   npm install -D @types/leaflet

3. Create .env.local with these placeholders:
   NEXT_PUBLIC_SUPABASE_URL=your_url_here
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_key_here
   SUPABASE_SERVICE_ROLE_KEY=your_service_key_here
   OPENAI_API_KEY=your_key_here
   CRON_SECRET=generate_a_random_32_char_string

4. Create CLAUDE.md in the project root with the following EXACT content:

---START OF CLAUDE.md---

# CivicPulse — AI Agent Memory File

## IMPORTANT: Read this file FIRST at the start of EVERY session. Update it LAST at the end of EVERY session.

## Rule #0: ZERO CREATIVE LIBERTY (ABSOLUTE, NON-NEGOTIABLE)

Claude Code is a TRANSLATOR, not a DESIGNER or COPYWRITER.

### Content fidelity
- Every heading, subheading, label, button text, placeholder, and paragraph MUST be copied EXACTLY from the Stitch HTML
- "CivicPulse" is NOT "Civic Pulse" — preserve exact casing, spacing, and punctuation
- Names, numbers, dates, badge labels — copy verbatim from Stitch
- NEVER rephrase, reword, or "improve" any text from Stitch designs
- IF IN DOUBT: Copy-paste from the Stitch HTML. Never type from memory.

### Visual fidelity
- If Stitch uses a specific nav structure, use EXACT same structure
- Section order on page must match Stitch exactly
- Do NOT add sections that don't exist in Stitch
- Do NOT remove sections that exist in Stitch

### Verification after every page
1. Open /stitch-reference/[screen].html
2. Extract ALL text nodes
3. Compare every text node against the React component
4. ANY difference = bug. Fix it.

## Design Fidelity Rules (NEVER SKIP)

### 1. Extraction before building
- Always run get_screen_code for the target screen via Stitch MCP
- Save raw HTML to /stitch-reference/[screen-name].html
- Before writing ANY component, extract and LIST:
  • All hex color values
  • All font-size and font-weight values
  • All padding/margin/gap values
  • All border-radius and box-shadow values
  • All background-image/gradient declarations
  • All animation/transition declarations
- Print this token list BEFORE writing code

### 2. Image handling
- If Stitch HTML has background images (base64 or URLs), preserve them EXACTLY
- Download external image URLs to /public/images
- Use get_screen_image for visual reference screenshots
- NEVER replace rich backgrounds with plain colors

### 3. Layout verification
- After building each component, compare JSX structure against Stitch HTML node-by-node
- If Stitch uses flexbox with gap:24px, use gap-6 NOT gap-4
- If Stitch uses grid-template-columns: 2fr 1fr, match EXACTLY
- Check: do all sibling cards have equal height? (use h-full or min-h matching)

### 4. Color verification
- After converting, list every color used in the component
- Verify each one exists in the Stitch HTML
- Common mistakes to AVOID:
  • Using text-gray-600 when Stitch uses #4A5568 (text-gray-700)
  • Using bg-gray-100 when Stitch uses #F7FAFC (bg-gray-50)
  • Missing opacity values on overlays
  • Missing gradient stops

### 5. Self-check (run after EACH page)
Print this checklist and verify:
- [ ] All images/backgrounds present and matching?
- [ ] All cards same height as siblings?
- [ ] Hero section matches (gradient, image, overlay)?
- [ ] Typography scale matches Stitch exactly?
- [ ] Button styles (padding, radius, colors) match?
- [ ] Spacing between sections matches?
- [ ] Active nav tab has highlight indicator?
- [ ] All text content copied verbatim from Stitch?
- [ ] Animations and hover effects present?
- [ ] Footer matches Stitch layout?

## Project Overview
- **Name**: CivicPulse
- **Type**: Citizen civic issue reporting platform
- **Stitch Project ID**: 6727449776161215044
- **Tech Stack**: Next.js 14 (App Router) + Tailwind CSS + Supabase + PostGIS + pgvector
- **Hosting**: Vercel (frontend) + Supabase (backend)

## Architecture
See CIVICPULSE_ARCHITECTURE.md for complete architecture.

## Screens & Status

| Screen | Stitch Name | Route | Status |
|--------|------------|-------|--------|
| Design System | Civic Horizon | (reference only) | Not started |
| Dashboard | CivicPulse Dashboard | / | Not started |
| Report Issue | Report a Civic Issue | /report | Not started |
| Issue Tracking | Issue Tracking & Timeline | /tracking/[id] | Not started |
| My Reports | My Reports & Impact | /my-reports | Not started |
| Community Feed | (new page) | /feed | Not started |
| Login | (new page) | /auth/login | Not started |

## Component Library
(Will be populated as components are built)

## Design System Summary
(Will be populated in Session 1)

## Decisions & Notes
- Using Leaflet + OpenStreetMap instead of Google Maps (free, no API key)
- Using Supabase Auth with email + Google OAuth
- Phone OTP deferred to Phase 2 (needs Twilio)
- Design fidelity is NON-NEGOTIABLE — see Rule #0

## Session Log
(Append-only — each session adds entry)

---END OF CLAUDE.md---

5. Copy CIVICPULSE_ARCHITECTURE.md into the project root (I will provide this file).

6. Create the folder structure:
   mkdir -p stitch-reference components/ui components/layout components/features
   mkdir -p lib/supabase hooks types public/images
   mkdir -p supabase/migrations app/api

7. Update CLAUDE.md Session Log with:
   ### Session 0 — [today's date]
   - Project initialized with Next.js 14 + Tailwind
   - Dependencies installed
   - CLAUDE.md created with all rules
   - Folder structure created
   - Next: Session 1 (Design System Extraction)
```

---

## SESSION 1: Design System Extraction (2 hours)

### What this session does
Pulls every design token from Stitch, creates DESIGN_SYSTEM.md,
configures Tailwind, and builds all shared UI primitives.
NO pages are built in this session — only the foundation.

### Why this matters
Last time, Claude Code "approximated" the design and everything looked off.
This session forces it to extract exact values FIRST before writing any UI code.

### Prompt for Claude Code

```
Read CLAUDE.md first. This is Session 1.

Your ONLY job this session is to extract the design system and build
reusable components. Do NOT build any pages yet.

STEP 1: EXTRACT DESIGN TOKENS FROM STITCH

Use Stitch MCP to call get_screen_code for the "Civic Horizon" screen
from project 6727449776161215044. This is the typography/design system
reference screen. Save the HTML to /stitch-reference/civic-horizon.html

Also call get_screen_code for ALL other screens and save each:
- /stitch-reference/civicpulse-dashboard.html
- /stitch-reference/report-a-civic-issue.html
- /stitch-reference/issue-tracking-timeline.html
- /stitch-reference/my-reports-impact.html

Also call get_screen_image for each screen and save the PNG screenshots
to /stitch-reference/ for visual comparison.

STEP 2: ANALYZE AND DOCUMENT

Go through EVERY saved HTML file and extract:

A) COLOR PALETTE — list every unique hex color found across all screens.
   Group them as: Primary, Secondary, Accent, Background, Text, Border,
   Status (success/warning/danger/info)

B) TYPOGRAPHY — list every unique font-family, font-size, font-weight,
   line-height, letter-spacing combination. Map them to a scale:
   Display, H1, H2, H3, Body Large, Body, Body Small, Caption, Overline

C) SPACING — identify the spacing scale used (check paddings, margins, gaps).
   Is it 4px base? 8px base? Document the scale.

D) BORDER RADIUS — list all unique border-radius values found

E) SHADOWS — list all unique box-shadow declarations

F) BUTTONS — extract every button variant: primary, secondary, ghost, etc.
   Include: background, text color, padding, border-radius, font-size,
   font-weight, hover state, active state, disabled state

G) CARDS — extract card styles: background, border, radius, shadow, padding

H) BADGES/PILLS — status badges, category tags, etc.

I) FORM INPUTS — input fields, textareas, selects, file upload areas

J) NAVIGATION — navbar style, active tab indicator, mobile menu

K) ANIMATIONS — any transitions, hover effects, transforms found in CSS

L) ICONS — what icon set is used? Lucide? Custom SVGs?

Create DESIGN_SYSTEM.md with ALL of the above, organized by category.
Include the actual CSS values, not just Tailwind approximations.

STEP 3: CONFIGURE TAILWIND

Update tailwind.config.ts to extend the theme with:
- All custom colors from the palette (exact hex values)
- Custom font sizes matching the typography scale
- Custom spacing if it differs from Tailwind defaults
- Custom border-radius values
- Custom box-shadow values
- Custom animation keyframes for any Stitch animations

Do NOT override Tailwind defaults. EXTEND them with custom tokens like:
  colors: { civic: { primary: '#exact-hex', ... } }

STEP 4: BUILD UI PRIMITIVES

Build these components in /components/ui/ using ONLY the extracted tokens:

A) Button.tsx — all variants from Stitch. Include hover/active/disabled
   states. Add subtle transitions (scale, background-color transition).

B) Card.tsx — with variants: default, elevated, bordered, stat-card,
   profile-card. Match Stitch exactly.

C) Badge.tsx — status badges: reported (amber), in-progress (blue),
   resolved (green), verified (teal), rejected (red), overdue (red).
   Plus category badges.

D) Input.tsx — text input, textarea, select. With labels, placeholders,
   error states. Match Stitch form styling exactly.

E) ProgressRing.tsx — the circular progress indicator seen in dashboard
   and profile pages (75% engagement, 850 impact score). Use SVG.
   Animate on mount (draw-in effect using stroke-dashoffset).

F) ProgressBar.tsx — linear progress bar (issue resolution %).
   Animated fill on mount.

G) Timeline.tsx — vertical timeline with status dots and connecting line.
   Each dot should have the status color. Animate entries on scroll.

H) Avatar.tsx — user avatar with optional badge overlay.

STEP 5: BUILD LAYOUT COMPONENTS

A) Navbar.tsx — Match Stitch EXACTLY:
   - Logo + "CivicPulse" text
   - Nav links: Dashboard, Tracking, My Reports (EXACT text from Stitch)
   - Active tab indicator (the light highlight we saw in Stitch)
   - "Report an Issue" CTA button (right side)
   - Use next/link with usePathname() to detect active route
   - Mobile hamburger menu for small screens

B) Footer.tsx — Match Stitch footer layout:
   - 4-column grid: Brand, Quick Links, Support, Legal
   - Copyright line at bottom
   - All text copied verbatim from Stitch

C) PageHeader.tsx — reusable page title + subtitle component.
   Match the heading style from Stitch (size, weight, color, spacing).

STEP 6: VERIFY AND UPDATE

For each component:
1. Compare against Stitch HTML — are colors exact? Font sizes exact?
2. Check hover states work with smooth transitions
3. Check dark mode compatibility (optional but good practice)

Update CLAUDE.md:
- Fill in "Design System Summary" section with the key tokens
- Fill in "Component Library" section with all components built + their props
- Add Session 1 log entry
- Set next step: Session 2

Update the Screens & Status table — mark "Design System" as COMPLETE.
```

---

## SESSION 2: Dashboard Page — Pixel Perfect (2-3 hours)

### What this session does
Builds ONLY the Dashboard page (/), matching Stitch exactly.
This is the most visually complex page — hero with imagery, stats, cards.

### Prompt for Claude Code

```
Read CLAUDE.md first. This is Session 2.

You are building the Dashboard page (/) ONLY. Match the Stitch design
EXACTLY — this is a TRANSLATION job, not a creative brief.

STEP 1: REFERENCE

Open /stitch-reference/civicpulse-dashboard.html
Open /stitch-reference/civicpulse-dashboard.png (screenshot)

Read the entire HTML. Before writing ANY React code, print out:
1. The exact heading texts (verbatim, character by character)
2. The exact stat numbers and labels
3. The exact button texts
4. The section order from top to bottom
5. The color hex values used in the hero section
6. The background-image or gradient declarations
7. All card content (titles, descriptions, icons)
8. The "How it Works" section content
9. The "Issue Categories" section content
10. The "Recently Reported" section content (if present)

STEP 2: BUILD THE PAGE

Create app/page.tsx (and sub-components as needed).

Rules:
- Use the shared components from /components/ui/ (Button, Card, Badge, etc.)
- Import the exact Tailwind tokens from the design system
- For the hero section:
  • If Stitch has a background image (cityscape), extract it and save to
    /public/images/hero-bg.jpg. Use it with a gradient overlay.
  • If it's a gradient-only hero, use the exact gradient stops from Stitch.
  • The circular progress ring (75% Community Engagement) — use ProgressRing
    component with mount animation
- For stat cards (412 Active Issues, 1284 Total Resolved, 75% Engagement):
  • Copy the EXACT numbers from Stitch
  • Match the card style, icon placement, and accent colors
  • Add count-up animation on scroll into view
- For "How It Works" cards:
  • Copy exact icon backgrounds (colored circles)
  • Copy exact titles and descriptions VERBATIM
- For "Issue Categories" cards:
  • If Stitch has category images, extract and save them
  • Copy exact category names and descriptions
- For any "Recently Reported" or "Featured Issues" section:
  • Copy exact issue titles, dates, status badges

STEP 3: ADD LIFE TO THE PAGE

This is a CIVIC platform for real citizens. It should feel alive:

- Hero section: subtle parallax or fade-in effect on the background
- Stats: count-up animation when section scrolls into view
  (412 counts up from 0 to 412 over ~1.5 seconds)
- Progress ring: animate the stroke drawing on mount
- Cards: stagger fade-in + slide-up on scroll (use framer-motion
  or Intersection Observer + CSS keyframes)
- "How It Works" cards: subtle hover lift (transform: translateY(-4px)
  with shadow increase)
- Category cards: hover zoom on image, subtle overlay darkening
- Smooth scroll for any anchor links
- All transitions: use cubic-bezier(0.4, 0, 0.2, 1) for natural easing

STEP 4: RESPONSIVE

- Desktop: match Stitch layout exactly (it's designed for desktop)
- Tablet (768px): stack hero content vertically, 2-column grids
- Mobile (640px): single column, hamburger nav, touch-friendly buttons

STEP 5: SELF-CHECK

Run the Design Fidelity Self-Check from CLAUDE.md:
- [ ] All images/backgrounds present and matching?
- [ ] All cards same height as siblings?
- [ ] Hero section matches (gradient, image, overlay)?
- [ ] Typography scale matches Stitch exactly?
- [ ] Button styles match?
- [ ] Spacing between sections matches?
- [ ] Active nav tab highlighted on Dashboard?
- [ ] All text content copied VERBATIM from Stitch?
- [ ] Animations working (count-up, ring draw, card stagger)?
- [ ] Footer matches Stitch?

Print the results. Fix any failures.

STEP 6: UPDATE

Update CLAUDE.md:
- Mark Dashboard as COMPLETE in Screens & Status
- Log Session 2 with what was built
- Note any design tokens that were missing and needed to be added
- Set next step: Session 3
```

---

## SESSION 3: Report Issue Page (2-3 hours)

### Prompt for Claude Code

```
Read CLAUDE.md first. This is Session 3.

Build the Report Issue page (/report) ONLY.

STEP 1: REFERENCE

Open /stitch-reference/report-a-civic-issue.html and the screenshot.
Print ALL text content verbatim before writing any code.
Print the form structure: what fields, what order, what labels.
Print the step indicator (if multi-step: Step 1 of 3, etc.)
Print the sidebar content ("Why report?" section, "Recent Success" card)

STEP 2: BUILD

Create app/report/page.tsx

This is a multi-step form. Based on the Stitch design:

Step 1 — Evidence Upload:
- Drag & drop zone for photos/videos (match Stitch styling exactly)
- File preview thumbnails with X to remove
- "Browse Files" button
- Accept: JPEG, PNG, MP4. Max 25MB.
- Show upload progress bar

Step 2 — Location:
- Interactive Leaflet map with draggable pin
- "Use My Location" button (browser Geolocation API)
- Address auto-filled from reverse geocoding
- Ward auto-detected from GPS coordinates
- Manual address input fallback

Step 3 — Details:
- Issue title (text input)
- Category picker (grid of category cards with icons — from Stitch)
- Severity selector (Low/Medium/High/Emergency pills)
- Detailed description (textarea)
- Anonymous reporting toggle

- Step progress indicator at top (matching Stitch: circular with %)
- "Submit & Notify Departments" button (match Stitch exactly — large,
  dark background, with send icon)
- Sidebar: "Why report?" info card + "Recent Success" story card

STEP 3: ANIMATIONS

- Step transitions: slide left/right between steps
- File upload: progress bar fill animation
- Map pin: drop animation when placed
- Category cards: scale on hover, ring highlight on selected
- Submit button: subtle pulse animation to draw attention
- Form validation: shake animation on invalid fields
- Success state: confetti or checkmark animation after submit

STEP 4: FORM LOGIC

- Client-side validation (required fields, file size check)
- Preview uploaded images before submission
- GPS extraction from photo EXIF metadata (if available)
- Form state persistence (don't lose data if user goes back a step)
- Loading states on submit button

STEP 5: SELF-CHECK

Run full Design Fidelity Self-Check from CLAUDE.md.
Compare every text label against Stitch HTML.
Verify step indicator matches Stitch style.
Verify sidebar cards match Stitch content and styling.
Print results. Fix any failures.

Update CLAUDE.md: mark Report Issue as COMPLETE, log session.
Next: Session 4.
```

---

## SESSION 4: Issue Tracking Page + Duplicate Detection (2-3 hours)

### Prompt for Claude Code

```
Read CLAUDE.md first. This is Session 4.

Build the Issue Tracking page (/tracking/[id]) AND set up the
duplicate detection system.

PART A: TRACKING PAGE

STEP 1: REFERENCE

Open /stitch-reference/issue-tracking-timeline.html and screenshot.
Print ALL content verbatim.

This page is the richest — it has:
- Status badge (IN-PROGRESS) and report number
- Issue title ("Severe Pothole on Oakwood Avenue")
- Response timer (42:18:05) and Impact Score (128)
- Interactive map with location pin
- "Civic Pulse Status" card (75% COMPLETE ring)
- Issue description text
- Category/Priority/Citizens tags
- Departmental Log section
- Incident Timeline (vertical timeline with status dots)

STEP 2: BUILD

Create app/tracking/[id]/page.tsx

- Match the 2-column layout from Stitch exactly
  (left: map + description + dept log, right: status card + timeline)
- Map: Leaflet with marker at issue location. Match Stitch map styling.
- Response Timer: live countdown using setInterval (format: HH:MM:SS)
- Progress Ring: animated 75% completion
- Timeline: use Timeline component, animate entries staggered on load
- Tags: Road Infrastructure, High Priority, 12 Citizens — use Badge component
- "Request Update" button in Departmental Log section

STEP 3: ANIMATIONS

- Map: marker drops in on load
- Timer: digits tick (subtle color pulse on second change)
- Progress ring: draws from 0 to value on mount
- Timeline entries: stagger fade-in from top to bottom (150ms delay each)
- Status badge: subtle pulse if status is "in-progress"
- Smooth scroll to timeline section

PART B: SUPABASE SCHEMA + DUPLICATE DETECTION

STEP 4: DATABASE SETUP

Create supabase/migrations/001_initial_schema.sql using the schema
from CIVICPULSE_ARCHITECTURE.md. Include:
- All tables (profiles, wards, categories, issues, reports, media,
  timeline_events, upvotes, escalations, notifications)
- All indexes (spatial, vector, status, etc.)
- All RLS policies
- Category seed data

Create supabase/migrations/002_functions.sql with:
- find_duplicate_issue() function (PostGIS + pgvector)
- auto_detect_ward() function (point-in-polygon lookup)
- update_priority_score() trigger function

STEP 5: SUPABASE CLIENT SETUP

Create lib/supabase/client.ts — browser client
Create lib/supabase/server.ts — server component client
Create lib/supabase/admin.ts — service role client (for cron jobs)

STEP 6: DUPLICATE DETECTION LOGIC

Create lib/duplicate-detection.ts:

async function detectDuplicate(
  location: {lat, lng},
  categoryId: number,
  title: string,
  description: string
): Promise<{isDuplicate: boolean, existingIssueId?: string}>

This function:
1. Queries PostGIS for open issues within 50m + same category
2. If matches found: calls OpenAI embedding API for the new report text
3. Compares embedding against existing issue embeddings via pgvector
4. Returns match if cosine similarity > 0.75

NOTE: This requires the OPENAI_API_KEY env variable.
Use model: text-embedding-3-small (1536 dimensions)

Update CLAUDE.md. Next: Session 5.
```

---

## SESSION 5: My Reports Page + Auth (2-3 hours)

### Prompt for Claude Code

```
Read CLAUDE.md first. This is Session 5.

Build the My Reports page (/my-reports) AND authentication.

PART A: MY REPORTS PAGE

STEP 1: REFERENCE

Open /stitch-reference/my-reports-impact.html and screenshot.
Print ALL content verbatim. Pay EXTRA attention to:
- Profile card layout (avatar, name, badges, description)
- Impact Score card (dark background, 850, progress bar, "top 5%")
- Stat cards (MY REPORTS: 58, ACTIVE ISSUES: 12, RESOLVED: 46)
- Recent Activity list (report cards with status + "Track Timeline" button)

STEP 2: BUILD

Create app/my-reports/page.tsx

Critical layout: The profile card and Impact Score card sit SIDE BY SIDE
with EQUAL HEIGHT. This was broken last time. Use a CSS grid with:
  grid-template-columns matching the Stitch HTML exactly.
  Both cards: min-h matching or items-stretch.

- Profile: avatar image, "Marcus Thorne", badges (VERIFIED CITIZEN,
  COMMUNITY LEADER), bio text — ALL from Stitch verbatim
- Impact Score: dark navy/teal gradient background, large "850" with
  animated progress ring, "Resolved Issues 42/50" progress bar,
  "You're in the top 5% of local contributors this month!"
- Stats: 3-card grid with icons
- Recent Activity: list of report cards with status badges +
  "Track Timeline" link buttons
- "View Archive →" link

STEP 3: ANIMATIONS

- Impact Score ring: animate from 0 to value on mount
- Stats: count-up animation
- Activity cards: stagger fade-in
- Badges: subtle shine/shimmer effect on hover
- "Track Timeline" button: arrow slides right on hover

PART B: AUTHENTICATION

STEP 4: SUPABASE AUTH

Create app/auth/login/page.tsx:
- Email + password login
- "Sign in with Google" button
- "Don't have an account? Sign up" link
- Style matching the CivicPulse design system (navy tones, clean form)
- Loading states, error messages

Create app/auth/register/page.tsx:
- Full name, email, password, confirm password
- "Sign up with Google" button
- Terms checkbox
- After signup: redirect to onboarding or dashboard

Create lib/supabase/auth.ts:
- signIn, signUp, signOut, getUser helper functions

Create hooks/useAuth.ts:
- Auth state hook with loading state
- Redirect if not authenticated (for /my-reports, /report)

Create middleware.ts:
- Protect routes: /my-reports, /report require auth
- /auth/* pages redirect to / if already logged in

STEP 5: Connect my-reports to real auth
- Use getUser() to show real user name (fallback to Stitch dummy data)
- Show login prompt if not authenticated

Update CLAUDE.md. Next: Session 6.
```

---

## SESSION 6: Community Feed + Real-Time (2-3 hours)

### Prompt for Claude Code

```
Read CLAUDE.md first. This is Session 6.

Build Community Feed page (/feed) AND real-time features.

STEP 1: COMMUNITY FEED PAGE

This is a NEW page (not in Stitch), so design it using the established
design system from DESIGN_SYSTEM.md. It should feel native to CivicPulse.

Create app/feed/page.tsx:

Layout:
- Page header: "Community Feed" + "Issues reported in your area"
- Filter bar: Near Me | Most Upvoted | Oldest Unresolved | Recently Resolved
- Category filter pills (horizontal scroll on mobile)
- Severity filter dropdown
- Ward/area filter

Issue cards in the feed (use IssueCard component):
- Issue title
- Category badge + Severity badge + Status badge
- Location text + distance from user ("1.2km away")
- Report count ("Reported by 15 citizens")
- Upvote button with count
- Time ago ("3 hours ago")
- Thumbnail of first attached photo (if any)

Features:
- Infinite scroll pagination (load 20 at a time)
- Pull-to-refresh on mobile
- Skeleton loading cards while fetching
- Empty state: "No issues in your area. That's great!" with illustration
- Sort changes trigger re-fetch with loading state

STEP 2: UPVOTE SYSTEM

Create components/features/UpvoteButton.tsx:
- Heart or thumbs-up icon
- Count display
- Animated fill on click (scale bounce + color fill)
- Optimistic UI: update count immediately, rollback on error
- Requires authentication (show login modal if not signed in)

Create app/api/issues/[id]/upvote/route.ts:
- POST: add upvote (check for existing via unique constraint)
- DELETE: remove upvote
- Uses Supabase RLS

STEP 3: REAL-TIME STATUS UPDATES

Set up Supabase Realtime subscriptions:
- On the feed page: subscribe to issue status changes
  (when an issue changes from "reported" to "in_progress", the card
  updates live with a subtle highlight animation)
- On the tracking page: subscribe to timeline_events for that issue
  (new timeline entries appear with slide-in animation)
- On my-reports: subscribe to status changes on user's issues

Create hooks/useRealtimeIssue.ts:
- Subscribe to changes on a specific issue
- Returns live-updating issue data

Create hooks/useRealtimeIssues.ts:
- Subscribe to changes on the issues table
- Updates feed in real-time

STEP 4: NOTIFICATIONS

Create hooks/useNotifications.ts:
- Fetch unread notification count
- Show badge on Navbar bell icon
- Subscribe to new notifications in real-time

Update Navbar.tsx:
- Add notification bell icon (from Lucide)
- Show unread count badge (red dot with number)
- Dropdown panel showing recent notifications

STEP 5: MAKE EVERYTHING FEEL ALIVE

- Feed cards: animate in on scroll (stagger)
- Upvote: satisfying click animation (scale 1.3 → 1.0 + color change)
- Real-time updates: new cards slide in from top with highlight glow
- Filter changes: fade-out/fade-in transition
- Pull-to-refresh: custom animation (not browser default)
- Skeleton loaders: shimmer animation (not static gray blocks)

Update CLAUDE.md. Next: Session 7.
```

---

## SESSION 7: API Routes + Full Integration (3 hours)

### Prompt for Claude Code

```
Read CLAUDE.md first. This is Session 7.

Connect everything to the real backend. All pages should work end-to-end.

STEP 1: REPORT SUBMISSION API

Create app/api/reports/route.ts (POST):
1. Authenticate user (Supabase auth)
2. Validate input
3. Upload media to Supabase Storage (bucket: "report-media")
4. Extract GPS from uploaded image EXIF if available
5. Reverse geocode location → address + ward
6. Run duplicate detection (lib/duplicate-detection.ts)
7. If duplicate: merge into existing issue, increment report_count
8. If new: create issue + report + timeline event
9. Generate embedding for issue (OpenAI API)
10. Return issue ID + tracking URL

Create app/api/upload/route.ts (POST):
- Multipart form upload → Supabase Storage
- Return public URL
- Validate file type and size

STEP 2: ISSUE FETCHING APIs

Create app/api/issues/route.ts (GET):
- Query params: category, severity, status, ward, sort, page, limit
- For "Near Me": accept lat/lng + radius, use PostGIS ST_DWithin
- Return paginated results with total count

Create app/api/issues/[id]/route.ts (GET):
- Full issue detail with timeline events, report count, media
- Include upvote status for current user

Create app/api/feed/route.ts (GET):
- Optimized feed query with joins
- Include: category name, reporter info (if not anonymous),
  first media thumbnail, upvote count, user's upvote status

STEP 3: USER APIs

Create app/api/user/profile/route.ts (GET/PUT):
- Get profile with computed stats
- Update profile (name, avatar, etc.)

Create app/api/user/reports/route.ts (GET):
- All reports by authenticated user
- Include linked issue status

Create app/api/user/notifications/route.ts (GET):
- Paginated notifications
- Mark as read endpoint

STEP 4: GEOCODING

Create lib/geocoding.ts:
- reverseGeocode(lat, lng) → address string
  (Use Nominatim OpenStreetMap API — free, rate limit 1 req/sec)
- detectWard(lat, lng) → ward_id
  (PostGIS point-in-polygon against wards table)

STEP 5: WIRE UP ALL PAGES

Update each page to fetch REAL data from the API:
- Dashboard: fetch issue stats, recent issues
- Report: submit to POST /api/reports, redirect to tracking page on success
- Tracking: fetch issue by ID with timeline
- My Reports: fetch user's reports with stats
- Feed: fetch with filters, infinite scroll

Use SWR or React Query for data fetching with:
- Loading states (skeleton loaders)
- Error states (retry button)
- Optimistic updates (upvotes)
- Real-time subscriptions overlay

STEP 6: SEED DATA

Create a seed script (scripts/seed.ts) that populates:
- 5 sample users with profiles
- Mumbai ward boundaries (at least H/West, K/West for Borivali/Andheri)
- 20 sample issues across different categories, statuses, and locations
- Timeline events for each issue
- Sample media references

This makes the app feel real when demoing.

Update CLAUDE.md with all API routes documented. Next: Session 8.
```

---

## SESSION 8: Cron Jobs + Escalation + Polish (2-3 hours)

### Prompt for Claude Code

```
Read CLAUDE.md first. This is Session 8.

Set up automated systems and final polish.

STEP 1: ESCALATION ENGINE

Create lib/escalation.ts:
- checkAndEscalate(): query for overdue issues
  Level 1: reported > 48h, no acknowledgment
  Level 2: acknowledged > 7 days, no resolution
  Level 3: in_progress > 14 days
  Level 4: any status > 30 days
- For each overdue issue: create escalation record, update priority,
  create timeline event, send notification

Create app/api/cron/escalate/route.ts:
- Verify CRON_SECRET header (Vercel cron authentication)
- Call checkAndEscalate()
- Return summary of escalations made

STEP 2: EMBEDDING BATCH JOB

Create app/api/cron/embeddings/route.ts:
- Find issues where embedding IS NULL
- For each: generate embedding via OpenAI API
- Store in the vector column
- Process max 50 per run (stay within function timeout)

STEP 3: VERCEL CONFIG

Create vercel.json:
{
  "crons": [
    {"path": "/api/cron/escalate", "schedule": "*/30 * * * *"},
    {"path": "/api/cron/embeddings", "schedule": "0 * * * *"}
  ]
}

STEP 4: RESPONSIVE POLISH

Go through EVERY page and test at:
- 1440px (desktop)
- 1024px (tablet landscape)
- 768px (tablet portrait)
- 375px (mobile)

Fix: overlapping elements, text overflow, touch targets too small,
images not scaling, maps not resizing, nav not collapsing.

STEP 5: LOADING & ERROR STATES

For every page:
- Add loading.tsx with skeleton loaders (animated shimmer)
- Add error.tsx with retry button
- Add not-found.tsx for 404 pages

STEP 6: PERFORMANCE

- Add next/image for all images (auto optimization)
- Add dynamic imports for heavy components (Map, Charts)
- Add metadata to each page (title, description, OG tags)
- Lazy load below-the-fold sections

STEP 7: FINAL ANIMATION PASS

Go through every page and ensure:
- Page transitions feel smooth
- Scroll animations fire correctly
- Hover states on all interactive elements
- Focus states for accessibility
- Loading spinners on all async actions
- Success/error toast notifications (add a Toast component)

STEP 8: DEPLOYMENT PREP

- Verify all env variables are set
- Run: npm run build (fix any errors)
- Run: npm run lint (fix any warnings)
- Test all routes work in production build: npm run start

Update CLAUDE.md with FINAL status. Mark all completed items.
Add "Deployment Ready" status.
```

---

## SESSION 9+ (Phase 2): Heatmap, WhatsApp, Department Dashboard

These sessions happen AFTER the MVP is deployed and tested:

- **Session 9**: Heatmap page with Leaflet/Mapbox + PostGIS GeoJSON endpoint
- **Session 10**: WhatsApp bot via Twilio Business API + webhook handler
- **Session 11**: Department dashboard (separate auth role, issue management)
- **Session 12**: Ward report cards + public analytics page
- **Session 13**: Multi-language support (Hindi, Marathi, English)
- **Session 14**: PWA setup (offline support, install prompt, push notifications)

---

## Quick Reference: Lessons Learned

These mistakes happened in our earlier attempt. The prompts above prevent them,
but keep this list handy in case Claude Code drifts:

| Mistake | What Happened | Prevention |
|---------|--------------|------------|
| Wrong headings | "Civic Pulse" instead of "CivicPulse" | Rule #0: copy verbatim |
| Made-up content | "Sarah Johnson" instead of "Marcus Thorne" | Extract text BEFORE coding |
| Missing hero image | Plain gray instead of cityscape + gradient | Save Stitch HTML, preserve images |
| Flat design | No shadows, no gradients, no depth | Extract ALL shadow/gradient values |
| Wrong text colors | Generic grays instead of specific hex values | List all hex colors before coding |
| Alignment issues | Profile card and Impact Score different heights | Match grid-template from Stitch HTML |
| Missing nav highlight | No active tab indicator | Add usePathname() + active styles |
| No animations | Static page, feels dead | Every session includes animation step |
| Different nav items | Added "Community" and "About" not in Stitch | Copy nav structure verbatim |
| MCP not loading | Added MCP mid-session, wasn't detected | Always start NEW session after MCP changes |

---

## Emergency Prompt: When Claude Code Drifts

If at any point the output doesn't match Stitch, paste this:

```
STOP. Read Rule #0 in CLAUDE.md.

Open /stitch-reference/[relevant-screen].html right now.
Extract every text string from the HTML.
Compare against the current component.
List EVERY difference.
Fix ALL of them.

Do not continue until the text content is 100% matching.
Then check colors, spacing, and layout.
```

---

*Last updated: March 23, 2026*
*For architecture details, see CIVICPULSE_ARCHITECTURE.md*
