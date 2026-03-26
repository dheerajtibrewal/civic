# Civic — The Digital Town Hall

> A modern civic issue reporting platform that connects citizens directly with their municipal teams for transparent, community-driven urban improvement.

![Next.js](https://img.shields.io/badge/Next.js-14-black?style=flat-square&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5.3-blue?style=flat-square&logo=typescript)
![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?style=flat-square&logo=supabase)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.3-38BDF8?style=flat-square&logo=tailwindcss)
![Vercel](https://img.shields.io/badge/Deployed-Vercel-black?style=flat-square&logo=vercel)

---

## Overview

**Civic** is a full-stack citizen engagement platform where residents can report local issues — potholes, broken streetlights, illegal dumping, and more — track their status in real time, and see the community impact of civic participation.

Built with a "Digital Town Hall" design philosophy: transparent, accessible, and community-first.

---

## Features

- **Issue Reporting** — 3-step guided form with GPS auto-location, interactive map (OpenStreetMap), photo/video uploads, and anonymous submission support
- **Community Feed** — Live feed of all reported issues with filters by category, status, and priority; real-time updates via Supabase Realtime
- **Issue Tracking** — Dedicated tracking page per issue with status timeline, location map, and live status updates
- **Impact Analytics** — Dashboard with charts showing issues by category and resolution status
- **Notification System** — Real-time bell notifications triggered by database events (new reports, status changes)
- **Authentication** — Email/password and Google OAuth via Supabase Auth; protected routes via Next.js middleware
- **User Profiles** — Reputation score, submission history, avatar support (Google photo or initials fallback)
- **Upvoting** — Community upvotes on issues with optimistic UI and automatic impact scoring
- **Anonymous Reporting** — Citizens can report issues without revealing their identity

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Framework** | Next.js 14 (App Router) |
| **Language** | TypeScript |
| **Styling** | Tailwind CSS (custom design system) |
| **Database** | Supabase (PostgreSQL + PostGIS + pgvector) |
| **Auth** | Supabase Auth (Email + Google OAuth) |
| **Realtime** | Supabase Realtime (postgres_changes) |
| **Maps** | Leaflet + react-leaflet v4 + OpenStreetMap |
| **Geocoding** | Nominatim API (free, no key required) |
| **File Storage** | Supabase Storage |
| **Charts** | Recharts |
| **Hosting** | Vercel (frontend) + Supabase (backend) |

---

## Getting Started

### Prerequisites

- Node.js 18+
- A [Supabase](https://supabase.com) project
- (Optional) Google OAuth credentials configured in Supabase

### 1. Clone the repository

```bash
git clone https://github.com/your-username/civic.git
cd civic
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env.local` file in the root:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
```

### 4. Run database migrations

Execute the following SQL files in your Supabase SQL Editor **in order**:

1. `supabase/migrations/complete_migration.sql` — tables, triggers, seed data
2. `supabase/migrations/fix_auth_trigger.sql` — fault-tolerant auth trigger
3. `supabase/migrations/notifications_and_storage.sql` — storage bucket, RLS, notification triggers
4. `supabase/migrations/add_anonymous_flag.sql` — anonymous reporting support

Also run these RLS policies:

```sql
CREATE POLICY "Users can insert own issues"
  ON public.issues FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = submitted_by);

CREATE POLICY "Issues are publicly readable"
  ON public.issues FOR SELECT TO public
  USING (true);
```

### 5. Start the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Project Structure

```
civic/
├── app/
│   ├── components/
│   │   ├── features/       # Analytics charts
│   │   ├── shared/         # Navbar, Footer
│   │   └── ui/             # Button, Card, Badge, Input, IssueCard, LocationMap...
│   ├── api/                # Next.js API routes (issues, feed, upvote, profile...)
│   ├── auth/               # Login & Register pages
│   ├── feed/               # Community feed page
│   ├── report/             # Issue report form (3-step)
│   ├── tracking/[id]/      # Issue tracking page
│   ├── my-reports/         # User's submitted reports
│   ├── my-profile/         # User profile page
│   ├── about/              # About page
│   └── page.tsx            # Homepage / Dashboard
├── hooks/                  # useRealtimeIssues, useRealtimeIssue, useNotifications
├── lib/
│   ├── supabase/           # Supabase client (browser + server + auth helpers)
│   └── geocoding.ts        # Nominatim reverse geocoding
├── supabase/migrations/    # SQL migration files
├── public/                 # Static assets
└── middleware.ts           # Route protection
```

---

## Pages

| Route | Description |
|-------|-------------|
| `/` | Dashboard with live analytics and platform stats |
| `/feed` | Community feed — browse and filter all reported issues |
| `/report` | 3-step issue report form with map and file upload |
| `/tracking/[id]` | Real-time issue tracking with status timeline |
| `/my-reports` | Personal dashboard — your submitted issues |
| `/my-profile` | Edit profile, view reputation score |
| `/about` | Platform overview and how-it-works |
| `/auth/login` | Sign in (email or Google) |
| `/auth/register` | Create account |

---

## Deployment

This project is configured for zero-config deployment on **Vercel**.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/your-username/civic)

Set the following environment variables in your Vercel project settings:

```
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY
```

---

## Design System

- **Primary color**: `#003364` (Navy Blue)
- **Typography**: Manrope (headings) + Inter (body)
- **Spacing**: 4px base unit
- **Components**: Custom design system with 47 color tokens, glass morphism navbar, tonal layering (no raw borders)
- See `DESIGN_SYSTEM.md` for full token reference

---

## License

MIT © 2024 Civic
