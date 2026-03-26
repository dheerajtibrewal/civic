# CivicPulse — Full Architecture Document

> Version: 1.0 | Date: March 23, 2026
> Author: Dheeraj Tibrewal | DEPT® India / Crazy Couch Studios
> Design Reference: Google Stitch Project ID `6727449776161215044`

---

## 1. Product Overview

### What is CivicPulse?

CivicPulse is a citizen grievance and civic issue reporting platform that gives residents a simple, transparent tool to report infrastructure and civic problems (potholes, garbage, illegal construction, broken streetlights, etc.), attach evidence, and track resolution in real-time. It creates public accountability by making all reports visible to the community and auto-escalating unresolved issues.

### The Problem Today

Citizens in Indian cities face fragmented complaint systems:

- BMC helpline 1916: long hold times, no tracking, no transparency
- Social media (@mybmc tweets): hit or miss, no formal tracking
- Municipal apps (e.g., BMC app): poor UX, fake "resolved" closures, no community visibility
- CPGRAMS: only for central government issues, slow

The result: citizens feel unheard, departments lack urgency, and the same pothole stays unfixed for months while 50 people independently complain about it.

### How CivicPulse Solves This

1. **One clean interface** — reporting is as easy as taking a photo
2. **Real-time tracking** — like tracking a delivery order, but for your complaint
3. **Community visibility** — public feed creates social pressure and accountability
4. **Smart clustering** — 50 reports about the same pothole become ONE high-priority issue
5. **Auto-escalation** — if nobody responds in 48 hours, it automatically goes up the chain
6. **Citizen verification** — the citizen confirms the fix, not the department (prevents fake closures)

---

## 2. Tech Stack

### Core Stack

| Layer | Technology | Why |
|-------|-----------|-----|
| Frontend | Next.js 14 (App Router) | Server components, API routes, great DX |
| Styling | Tailwind CSS | Matches Stitch design system, utility-first |
| Backend/DB | Supabase (PostgreSQL) | PostGIS, pgvector, auth, storage, real-time |
| Geo Queries | PostGIS (Supabase extension) | Native spatial queries for "near me", ward mapping, heatmap |
| AI/Embeddings | pgvector (Supabase extension) | Duplicate detection via text similarity |
| Hosting | Vercel | Free tier, serverless functions, cron jobs |
| Maps | Leaflet + OpenStreetMap | Free, no API key needed for basic use |
| Image Storage | Supabase Storage | Built-in CDN, RLS policies on buckets |
| Auth | Supabase Auth | Email, Google OAuth, phone OTP via Twilio |
| Embeddings API | OpenAI text-embedding-3-small | $0.02 per million tokens (~free at our scale) |

### Why NOT Other Options

- **Firebase**: No native geo-queries (Firestore uses hacky geohash workaround). CivicPulse is fundamentally a location-based platform — this is a dealbreaker.
- **MongoDB Atlas**: Decent geo support but gets expensive fast ($57/month first paid tier vs $25 for Supabase). Data is highly relational — MongoDB's document model creates unnecessary complexity.
- **AWS/GCP direct**: Over-engineered for MVP. Supabase bundles DB + auth + storage + real-time + edge functions at $0-25/month. Replicating this on raw AWS would cost more and take 10x longer to set up.

---

## 3. Infrastructure & Hosting

### Is Vercel Enough?

**Yes, for MVP through early growth (0–50K users).** Here's why:

**What Vercel handles:**
- Next.js frontend hosting (static + server-rendered pages)
- API routes as serverless functions (report submission, data fetching)
- Cron jobs for scheduled tasks (escalation checks, cleanup)
- Edge functions for fast responses in India
- Built-in CDN for static assets

**Vercel Cron Jobs** — now support 100 crons per project on all plans. We need:
- Every 30 min: check for unacknowledged reports > 48 hours → auto-escalate
- Every hour: generate embeddings for new reports (duplicate detection batch)
- Daily: compute ward-level analytics, update heatmap cache
- Weekly: generate report cards per ward

**What Vercel does NOT handle (Supabase covers these):**
- Database (PostgreSQL with PostGIS + pgvector)
- File storage (citizen photo/video uploads)
- Real-time subscriptions (live status updates)
- Authentication
- Background job triggers via database webhooks

### When to Move Beyond Vercel

Move to a VPS or cloud provider when:
- Serverless function execution costs exceed $50/month consistently
- You need long-running processes (>60 seconds) that serverless can't handle
- You need WebSocket connections beyond what Supabase real-time provides
- Traffic exceeds 100GB bandwidth/month on free tier

At that point, consider: Railway ($5/month) or a Hetzner VPS (€4.50/month) for the backend, keeping Vercel for the frontend.

### Cost Projection

| Stage | Users | Vercel | Supabase | OpenAI Embeddings | Twilio OTP | Maps | Total |
|-------|-------|--------|----------|-------------------|------------|------|-------|
| MVP | 0-500 | $0 | $0 | $0 | $0 | $0 (OSM) | **$0/mo** |
| Early Traction | 1K-5K | $0 | $25 | ~$0.01 | ~$5 | $0 | **~$30/mo** |
| Growth | 5K-50K | $20 | $25-75 | ~$0.13 | ~$25 | $0 | **~$70-120/mo** |
| Scale | 50K-500K | $20-50 | $75-200 | ~$1.30 | ~$250 | Mapbox $50 | **~$400-550/mo** |

---

## 4. Database Schema

### Core Tables

```sql
-- Enable extensions
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- ============================================
-- USERS (extends Supabase auth.users)
-- ============================================
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  avatar_url TEXT,
  phone TEXT,
  ward_number INTEGER,
  role TEXT DEFAULT 'citizen' CHECK (role IN ('citizen', 'department', 'admin')),
  impact_score INTEGER DEFAULT 0,
  reports_count INTEGER DEFAULT 0,
  resolved_count INTEGER DEFAULT 0,
  badges TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- WARDS (Mumbai has 24 wards)
-- ============================================
CREATE TABLE public.wards (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,               -- e.g., "H/West"
  zone TEXT NOT NULL,               -- e.g., "Western Suburbs"
  boundary GEOMETRY(Polygon, 4326), -- Ward boundary polygon for geo-matching
  officer_name TEXT,
  officer_contact TEXT,
  avg_resolution_days NUMERIC(5,1) DEFAULT 0,
  pending_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_wards_boundary ON wards USING GIST(boundary);

-- ============================================
-- CATEGORIES
-- ============================================
CREATE TABLE public.categories (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,                -- e.g., "Road & Potholes"
  slug TEXT UNIQUE NOT NULL,         -- e.g., "road-potholes"
  icon TEXT,                         -- Icon identifier
  department TEXT NOT NULL,          -- e.g., "Roads Department"
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0
);

-- Seed categories
INSERT INTO categories (name, slug, department, sort_order) VALUES
  ('Road & Potholes', 'road-potholes', 'Roads Department', 1),
  ('Garbage & Sanitation', 'garbage-sanitation', 'Solid Waste Management', 2),
  ('Water & Drainage', 'water-drainage', 'Hydraulic Engineering', 3),
  ('Illegal Construction', 'illegal-construction', 'Building Proposal', 4),
  ('Street Lights', 'street-lights', 'Electrical Department', 5),
  ('Noise Pollution', 'noise-pollution', 'Environment Department', 6),
  ('Encroachment', 'encroachment', 'Encroachment Removal', 7),
  ('Tree Hazard', 'tree-hazard', 'Garden Department', 8),
  ('Public Toilet', 'public-toilet', 'Solid Waste Management', 9),
  ('Stray Animals', 'stray-animals', 'Animal Husbandry', 10),
  ('Water Supply', 'water-supply', 'Water Supply Department', 11),
  ('Other', 'other', 'General Administration', 12);

-- ============================================
-- ISSUES (the core — a cluster of reports)
-- ============================================
CREATE TABLE public.issues (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  category_id INTEGER REFERENCES categories(id),
  severity TEXT DEFAULT 'medium' CHECK (severity IN ('low', 'medium', 'high', 'emergency')),
  status TEXT DEFAULT 'reported' CHECK (status IN (
    'reported', 'acknowledged', 'assigned', 'in_progress', 'resolved', 'verified', 'rejected'
  )),
  location GEOMETRY(Point, 4326) NOT NULL,
  address TEXT,                      -- Reverse-geocoded address
  ward_id INTEGER REFERENCES wards(id),
  report_count INTEGER DEFAULT 1,    -- How many citizens reported this
  upvote_count INTEGER DEFAULT 0,
  priority_score NUMERIC(5,1) DEFAULT 0, -- Computed: severity + reports + upvotes + age
  assigned_to UUID REFERENCES profiles(id),
  assigned_department TEXT,
  response_timer_start TIMESTAMPTZ DEFAULT NOW(),
  resolved_at TIMESTAMPTZ,
  verified_at TIMESTAMPTZ,
  verified_by UUID REFERENCES profiles(id),
  embedding VECTOR(1536),           -- For duplicate detection (text-embedding-3-small)
  is_anonymous BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_issues_location ON issues USING GIST(location);
CREATE INDEX idx_issues_embedding ON issues USING ivfflat(embedding vector_cosine_ops) WITH (lists = 100);
CREATE INDEX idx_issues_status ON issues(status);
CREATE INDEX idx_issues_category ON issues(category_id);
CREATE INDEX idx_issues_ward ON issues(ward_id);
CREATE INDEX idx_issues_created ON issues(created_at DESC);
CREATE INDEX idx_issues_priority ON issues(priority_score DESC);

-- ============================================
-- REPORTS (individual citizen submissions)
-- ============================================
CREATE TABLE public.reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  issue_id UUID REFERENCES issues(id) ON DELETE CASCADE,
  reporter_id UUID REFERENCES profiles(id),
  description TEXT,
  is_original BOOLEAN DEFAULT false, -- First report that created the issue
  is_anonymous BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_reports_issue ON reports(issue_id);
CREATE INDEX idx_reports_reporter ON reports(reporter_id);

-- ============================================
-- MEDIA (photos/videos attached to reports)
-- ============================================
CREATE TABLE public.media (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID REFERENCES reports(id) ON DELETE CASCADE,
  issue_id UUID REFERENCES issues(id) ON DELETE CASCADE,
  file_url TEXT NOT NULL,
  file_type TEXT CHECK (file_type IN ('image', 'video')),
  file_size INTEGER,                 -- Bytes
  gps_lat NUMERIC(10,7),
  gps_lng NUMERIC(10,7),
  gps_timestamp TIMESTAMPTZ,        -- From EXIF metadata
  is_before BOOLEAN DEFAULT true,   -- true = problem photo, false = fix verification
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_media_issue ON media(issue_id);

-- ============================================
-- TIMELINE (status change log)
-- ============================================
CREATE TABLE public.timeline_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  issue_id UUID REFERENCES issues(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL CHECK (event_type IN (
    'reported', 'acknowledged', 'assigned', 'status_update',
    'escalated', 'resolved', 'verified', 'comment', 'photo_added'
  )),
  old_status TEXT,
  new_status TEXT,
  description TEXT,
  actor_id UUID REFERENCES profiles(id),
  actor_role TEXT,                    -- 'citizen', 'department', 'system'
  metadata JSONB DEFAULT '{}',       -- Flexible field for extra data
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_timeline_issue ON timeline_events(issue_id);
CREATE INDEX idx_timeline_created ON timeline_events(created_at DESC);

-- ============================================
-- UPVOTES
-- ============================================
CREATE TABLE public.upvotes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  issue_id UUID REFERENCES issues(id) ON DELETE CASCADE,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(issue_id, user_id)          -- One upvote per user per issue
);

CREATE INDEX idx_upvotes_issue ON upvotes(issue_id);

-- ============================================
-- ESCALATIONS
-- ============================================
CREATE TABLE public.escalations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  issue_id UUID REFERENCES issues(id) ON DELETE CASCADE,
  escalation_level INTEGER DEFAULT 1, -- 1=Ward Officer, 2=Asst Commissioner, 3=Zonal DC, 4=MC
  reason TEXT NOT NULL,               -- 'no_acknowledgment_48h', 'no_resolution_7d', 'citizen_reports_30+'
  escalated_to TEXT,                  -- Name/role of escalation target
  escalated_at TIMESTAMPTZ DEFAULT NOW(),
  acknowledged_at TIMESTAMPTZ
);

CREATE INDEX idx_escalations_issue ON escalations(issue_id);

-- ============================================
-- NOTIFICATIONS
-- ============================================
CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  issue_id UUID REFERENCES issues(id),
  type TEXT NOT NULL CHECK (type IN (
    'status_update', 'escalation', 'resolution', 'verification_request',
    'upvote_milestone', 'new_report_cluster', 'weekly_digest'
  )),
  title TEXT NOT NULL,
  body TEXT,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_notifications_user ON notifications(user_id, is_read);
```

### Row Level Security (RLS) Policies

```sql
-- Citizens can read all public issues
CREATE POLICY "Public issues are viewable by everyone"
  ON issues FOR SELECT
  USING (true);

-- Citizens can only create reports (not directly create issues)
CREATE POLICY "Citizens can create reports"
  ON reports FOR INSERT
  WITH CHECK (auth.uid() = reporter_id);

-- Citizens can only see their own reports if anonymous
CREATE POLICY "Users see own reports"
  ON reports FOR SELECT
  USING (
    is_anonymous = false
    OR reporter_id = auth.uid()
  );

-- Only department/admin can update issue status
CREATE POLICY "Department can update issues"
  ON issues FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid()
      AND role IN ('department', 'admin')
    )
  );

-- Citizens can only verify issues they reported
CREATE POLICY "Citizens can verify resolved issues"
  ON issues FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM reports
      WHERE reports.issue_id = issues.id
      AND reports.reporter_id = auth.uid()
    )
  )
  WITH CHECK (status = 'verified' AND verified_by = auth.uid());
```

---

## 5. API Routes (Next.js App Router)

### Directory Structure

```
app/
├── api/
│   ├── reports/
│   │   ├── route.ts              POST: Submit new report
│   │   └── [id]/route.ts        GET: Single report details
│   ├── issues/
│   │   ├── route.ts              GET: List issues (with filters)
│   │   ├── [id]/route.ts        GET: Single issue with timeline
│   │   ├── [id]/upvote/route.ts POST: Upvote an issue
│   │   └── [id]/verify/route.ts POST: Citizen verifies resolution
│   ├── feed/
│   │   └── route.ts              GET: Community feed (paginated)
│   ├── search/
│   │   └── route.ts              GET: Search issues by text/location
│   ├── upload/
│   │   └── route.ts              POST: Upload photo/video
│   ├── user/
│   │   ├── profile/route.ts     GET/PUT: User profile
│   │   ├── reports/route.ts     GET: My reports
│   │   └── notifications/route.ts GET: My notifications
│   ├── heatmap/
│   │   └── route.ts              GET: Heatmap data (GeoJSON)
│   └── cron/
│       ├── escalate/route.ts    POST: Auto-escalation check (Vercel cron)
│       ├── embeddings/route.ts  POST: Generate embeddings batch (Vercel cron)
│       └── analytics/route.ts   POST: Compute ward analytics (Vercel cron)
```

### Key API Logic

#### Report Submission Flow (POST /api/reports)

```
1. Validate input (title, description, category, location, media)
2. Reverse-geocode GPS → get address and ward_id
3. Run duplicate detection:
   a. PostGIS: find open issues within 50m, same category
   b. If matches found: generate embedding → compare with pgvector
   c. If similarity > 75%: merge into existing issue (increment count)
   d. If no match: create new issue
4. Upload media to Supabase Storage
5. Create report record linked to issue
6. Create timeline event
7. Notify reporter with issue ID and tracking link
8. If issue.report_count crosses threshold (10, 30, 50): trigger escalation
```

---

## 6. Third-Party APIs & Services

### Required APIs

| API | Purpose | Cost | When Needed |
|-----|---------|------|-------------|
| OpenAI Embeddings API | Text similarity for duplicate detection | $0.02/1M tokens (~free) | MVP |
| OpenStreetMap + Leaflet | Map display, issue markers, heatmap | Free | MVP |
| Nominatim (OSM) | Reverse geocoding (GPS → address) | Free (self-hosted or rate-limited public) | MVP |
| Supabase Auth | Email + Google OAuth login | Included in Supabase | MVP |
| Twilio Verify | Phone OTP authentication for Indian users | $0.05/verification | Phase 2 |
| Twilio WhatsApp Business | WhatsApp bot for reporting | $0.005-0.05/message | Phase 2 |
| Web Push API | Browser push notifications | Free (built-in) | MVP |
| Mapbox GL | Advanced heatmap visualization | Free up to 50K loads/mo | Phase 2 |
| Resend or SendGrid | Transactional emails (verification, digests) | Free tier (100/day) | MVP |

### APIs We Do NOT Need

- Google Maps API: Expensive ($7/1000 loads), OSM + Leaflet is free and sufficient
- Google Geocoding: Nominatim is free and works well for Indian addresses
- AWS S3: Supabase Storage is built-in and free up to 1GB
- Separate vector DB (Pinecone/Weaviate): pgvector in Supabase is sufficient
- Firebase Cloud Messaging: Web Push API is free and built into browsers

---

## 7. Duplicate Detection — AI Feature

### Architecture

```
Layer 1: Geo-Proximity (PostGIS) — catches 70-80% of duplicates
  → Same category + within 50m radius + status is open

Layer 2: Text Similarity (pgvector) — catches remaining 15-20%
  → Embedding of title+description compared via cosine similarity
  → Threshold: >0.75 similarity = same issue

Layer 3: Image Similarity (Phase 3 — not MVP)
  → CLIP embeddings of uploaded photos
  → Compare visual similarity for edge cases
```

### PostgreSQL Function for Duplicate Detection

```sql
CREATE OR REPLACE FUNCTION find_duplicate_issue(
  p_location GEOMETRY,
  p_category_id INTEGER,
  p_embedding VECTOR(1536),
  p_radius_meters FLOAT DEFAULT 50.0,
  p_similarity_threshold FLOAT DEFAULT 0.75
)
RETURNS TABLE(issue_id UUID, distance_meters FLOAT, text_similarity FLOAT)
LANGUAGE plpgsql AS $$
BEGIN
  RETURN QUERY
  SELECT
    i.id,
    ST_Distance(i.location::geography, p_location::geography) as dist,
    1 - (i.embedding <=> p_embedding) as similarity
  FROM issues i
  WHERE i.status NOT IN ('resolved', 'verified', 'rejected')
    AND i.category_id = p_category_id
    AND ST_DWithin(i.location::geography, p_location::geography, p_radius_meters)
    AND i.embedding IS NOT NULL
    AND 1 - (i.embedding <=> p_embedding) > p_similarity_threshold
  ORDER BY similarity DESC
  LIMIT 1;
END;
$$;
```

### Cost at Scale

| Reports/Month | Embedding Cost | pgvector Cost | Total AI Cost |
|--------------|----------------|---------------|---------------|
| 1,000 | $0.001 | $0 (in Supabase) | ~$0.001/mo |
| 10,000 | $0.013 | $0 | ~$0.013/mo |
| 100,000 | $0.13 | $0 | ~$0.13/mo |
| 1,000,000 | $1.30 | $0 | ~$1.30/mo |

---

## 8. Escalation Engine (Phase 2)

### Escalation Rules

```
Level 1 (48 hours): No acknowledgment
  → Auto-assign to Ward Officer
  → Notification: "Issue #CP-XXXXX has not been acknowledged"

Level 2 (7 days): No resolution after acknowledgment
  → Escalate to Assistant Commissioner
  → Mark as "OVERDUE" in community feed

Level 3 (14 days): Still unresolved
  → Escalate to Zonal Deputy Commissioner
  → Flag on public heatmap with red indicator

Level 4 (30 days): Critical overdue
  → Escalate to Municipal Commissioner
  → Generate RTI-ready document for citizen
  → Show on analytics dashboard as critical failure
```

### Boost Rules (based on community engagement)

```
10+ citizen reports on same issue → Priority +1 level
30+ citizen reports → Auto-escalate regardless of time
50+ citizen reports → Mark as "CRITICAL" — top of department dashboard
100+ upvotes → Featured on homepage "Community Spotlight"
```

### Vercel Cron Configuration

```json
// vercel.json
{
  "crons": [
    {
      "path": "/api/cron/escalate",
      "schedule": "*/30 * * * *"
    },
    {
      "path": "/api/cron/embeddings",
      "schedule": "0 * * * *"
    },
    {
      "path": "/api/cron/analytics",
      "schedule": "0 2 * * *"
    },
    {
      "path": "/api/cron/weekly-digest",
      "schedule": "0 9 * * 1"
    }
  ]
}
```

---

## 9. Heatmap & Analytics (Phase 2)

### Heatmap Data Query

```sql
-- GeoJSON for heatmap layer
SELECT json_build_object(
  'type', 'FeatureCollection',
  'features', json_agg(
    json_build_object(
      'type', 'Feature',
      'geometry', ST_AsGeoJSON(location)::json,
      'properties', json_build_object(
        'weight', report_count + upvote_count,
        'category', c.name,
        'severity', severity,
        'status', status
      )
    )
  )
)
FROM issues i
JOIN categories c ON i.category_id = c.id
WHERE i.status NOT IN ('resolved', 'verified')
AND i.created_at > NOW() - INTERVAL '90 days';
```

### Ward Report Card

```sql
-- Monthly ward performance
SELECT
  w.name as ward_name,
  COUNT(*) FILTER (WHERE i.status = 'reported') as pending,
  COUNT(*) FILTER (WHERE i.status IN ('resolved', 'verified')) as resolved,
  AVG(EXTRACT(EPOCH FROM (i.resolved_at - i.created_at))/86400)
    FILTER (WHERE i.resolved_at IS NOT NULL) as avg_resolution_days,
  COUNT(*) FILTER (WHERE i.created_at > NOW() - INTERVAL '48 hours'
    AND i.status = 'reported') as overdue_48h
FROM issues i
JOIN wards w ON i.ward_id = w.id
WHERE i.created_at > DATE_TRUNC('month', NOW())
GROUP BY w.id, w.name
ORDER BY overdue_48h DESC;
```

---

## 10. WhatsApp Bot (Phase 2)

### Architecture

```
Citizen sends WhatsApp message (photo + location)
  → Twilio WhatsApp Business API webhook
  → POST /api/whatsapp/incoming
  → Parse: extract image, GPS from message
  → If text matches category keywords: auto-categorize
  → Else: ask citizen to pick category (quick reply buttons)
  → Create report via same report submission flow
  → Reply with: "Issue #CP-XXXXX created. Track at civicpulse.in/track/XXXXX"
  → Status updates sent back via WhatsApp
```

### Cost: Twilio WhatsApp

- Conversation-based pricing: ~₹0.40-1.00 per conversation (24h window)
- 1,000 free conversations/month
- At 10K conversations/month: ~$50/month

---

## 11. Frontend Page Structure

### Pages (mapped from Stitch screens)

| Route | Page | Stitch Screen | Description |
|-------|------|---------------|-------------|
| `/` | Dashboard | CivicPulse Dashboard | Hero, stats, how it works, categories, recent issues |
| `/report` | Report Issue | Report a Civic Issue | Multi-step form: evidence → location → details → submit |
| `/tracking` | Issue Detail | Issue Tracking & Timeline | Single issue view with map, timeline, status, department log |
| `/tracking/[id]` | Specific Issue | (dynamic) | Same layout, populated with real data |
| `/my-reports` | My Dashboard | My Reports & Impact | Profile, impact score, report history, badges |
| `/feed` | Community Feed | (new page) | All issues in your area, filter/sort, upvote |
| `/heatmap` | Heatmap | (Phase 2) | Full-screen map with issue density overlay |
| `/auth/login` | Login | (new page) | Email, Google, phone OTP |
| `/auth/register` | Register | (new page) | Onboarding flow |

### Component Library (from Stitch Design System)

```
components/
├── ui/                        # Primitives
│   ├── Button.tsx             # Primary, secondary, ghost, danger variants
│   ├── Card.tsx               # Issue card, stat card, profile card
│   ├── Badge.tsx              # Status badges (reported, in-progress, resolved)
│   ├── Input.tsx              # Text, textarea, select, file upload
│   ├── ProgressRing.tsx       # Circular progress (engagement %, impact score)
│   ├── ProgressBar.tsx        # Linear progress (issue resolution)
│   ├── Timeline.tsx           # Vertical timeline with status dots
│   ├── Map.tsx                # Leaflet map wrapper
│   ├── CategoryPicker.tsx     # Grid of category cards
│   ├── SeveritySelector.tsx   # Low/Medium/High/Emergency pills
│   └── Avatar.tsx             # User avatar with badge
├── layout/
│   ├── Navbar.tsx             # Top nav with active tab highlight
│   ├── Footer.tsx             # Site footer
│   └── PageHeader.tsx         # Title + subtitle + breadcrumb
├── features/
│   ├── IssueCard.tsx          # Card for feed/list views
│   ├── IssueDetail.tsx        # Full issue detail layout
│   ├── ReportForm.tsx         # Multi-step report wizard
│   ├── CommunityFeed.tsx      # Infinite scroll issue list
│   ├── UpvoteButton.tsx       # Upvote with count
│   ├── HeatmapView.tsx        # Leaflet heatmap layer
│   ├── WardReportCard.tsx     # Ward analytics card
│   └── EscalationBanner.tsx   # "OVERDUE" warning banner
```

---

## 12. Project Directory Structure

```
civicpulse/
├── CLAUDE.md                   # AI agent memory file (read first, update last)
├── DESIGN_SYSTEM.md            # Extracted Stitch design tokens
├── CONTRIBUTING.md             # How to build new pages using the design system
├── stitch-reference/           # Raw Stitch HTML for each screen
│   ├── civic-horizon.html
│   ├── civicpulse-dashboard.html
│   ├── report-a-civic-issue.html
│   ├── issue-tracking-timeline.html
│   └── my-reports-impact.html
├── app/
│   ├── layout.tsx              # Root layout with Navbar + Footer
│   ├── page.tsx                # Dashboard (/)
│   ├── report/page.tsx         # Report Issue (/report)
│   ├── tracking/
│   │   ├── page.tsx            # Issue list (/tracking)
│   │   └── [id]/page.tsx       # Issue detail (/tracking/[id])
│   ├── my-reports/page.tsx     # My Dashboard (/my-reports)
│   ├── feed/page.tsx           # Community Feed (/feed)
│   ├── heatmap/page.tsx        # Heatmap (/heatmap)
│   ├── auth/
│   │   ├── login/page.tsx
│   │   └── register/page.tsx
│   └── api/                    # API routes (see section 5)
├── components/                 # See Component Library (section 11)
├── lib/
│   ├── supabase/
│   │   ├── client.ts           # Browser Supabase client
│   │   ├── server.ts           # Server Supabase client
│   │   └── admin.ts            # Service role client (for cron jobs)
│   ├── duplicate-detection.ts  # Embedding + geo proximity logic
│   ├── escalation.ts           # Escalation rules engine
│   ├── geocoding.ts            # Reverse geocoding + ward detection
│   └── notifications.ts        # Push notification helpers
├── hooks/
│   ├── useIssues.ts            # Issue fetching + real-time subscription
│   ├── useReportForm.ts        # Report form state management
│   └── useAuth.ts              # Auth state
├── types/
│   └── index.ts                # TypeScript interfaces for all entities
├── public/
│   └── images/                 # Static images from Stitch designs
├── supabase/
│   └── migrations/             # SQL migrations for schema
│       ├── 001_initial_schema.sql
│       ├── 002_rls_policies.sql
│       └── 003_functions.sql
├── tailwind.config.ts          # Custom theme from Stitch design system
├── next.config.js
├── vercel.json                 # Cron job configuration
└── package.json
```

---

## 13. MVP Build Plan (4 Weekends)

### Weekend 1: Foundation
- [ ] Initialize Next.js 14 + Tailwind + Supabase
- [ ] Set up database schema (run migrations)
- [ ] Configure Supabase Auth (email + Google)
- [ ] Build layout: Navbar, Footer, shared components from Stitch
- [ ] Build Dashboard page (/) — faithful to Stitch design
- [ ] CLAUDE.md created and initialized

### Weekend 2: Core Reporting
- [ ] Build Report Issue page (/report) — multi-step form
- [ ] Photo upload to Supabase Storage with GPS extraction
- [ ] Reverse geocoding (GPS → address + ward)
- [ ] Duplicate detection (PostGIS + pgvector)
- [ ] Issue creation flow (new or merge into existing)
- [ ] Issue Detail page (/tracking/[id]) with timeline

### Weekend 3: Community & Tracking
- [ ] Community Feed page (/feed) with filters + pagination
- [ ] Upvote system
- [ ] My Reports page (/my-reports) with impact score
- [ ] Real-time status subscriptions (Supabase Realtime)
- [ ] Push notifications (browser Web Push API)
- [ ] Active tab highlight in Navbar

### Weekend 4: Polish & Deploy
- [ ] Responsive design pass (mobile-first)
- [ ] Escalation engine (Vercel cron)
- [ ] Loading states, error boundaries, empty states
- [ ] SEO meta tags, OG images
- [ ] Deploy to Vercel + Supabase production
- [ ] Test end-to-end flows
- [ ] CLAUDE.md final update

### Phase 2 (Post-MVP, 2-3 Weekends)
- [ ] Heatmap & Analytics page
- [ ] Escalation engine (auto-escalation rules)
- [ ] WhatsApp bot integration
- [ ] Department dashboard (separate login)
- [ ] Ward report cards
- [ ] Multi-language support (Hindi, Marathi, English)

---

## 14. Security Considerations

- **RLS everywhere**: Every table has row-level security policies
- **Anonymous reporting**: Reporter identity hidden from public, stored encrypted
- **Photo metadata**: GPS stripped from public display, stored separately for verification
- **Rate limiting**: Report submission limited to 10/hour per user (prevent spam)
- **Content moderation**: Flag reports with offensive content (basic keyword filter + manual review)
- **API key rotation**: All third-party API keys stored in Vercel env vars, rotated quarterly
- **CORS**: Strict origin policy on API routes
- **Input sanitization**: All user text sanitized before storage and display

---

## 15. Design System Reference

Design tokens extracted from Stitch project `6727449776161215044` (Civic Horizon screen).

See `DESIGN_SYSTEM.md` for complete token documentation including:
- Color palette (primary navy, accent teal, status colors)
- Typography scale (headings, body, captions)
- Spacing system (4px base grid)
- Border radius values
- Shadow definitions
- Component-specific styles (cards, buttons, forms, badges)

**Rule: All new pages and components MUST use tokens from DESIGN_SYSTEM.md. Never introduce new colors, font sizes, or spacing values without updating the design system first.**

---

*This document serves as the single source of truth for CivicPulse architecture. Update it whenever architectural decisions change.*
