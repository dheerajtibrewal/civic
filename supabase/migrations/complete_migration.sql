-- CivicPulse Complete Migration & Seed Data
-- Run all three parts in sequence in Supabase SQL Editor

-- ============================================================
-- PART 1: Create Extensions & Schema
-- ============================================================

CREATE EXTENSION IF NOT EXISTS "postgis";
CREATE EXTENSION IF NOT EXISTS "vector";

-- Profiles table (extends auth.users)
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
  display_name TEXT,
  avatar_url TEXT,
  bio TEXT,
  reputation_score INTEGER DEFAULT 0,
  reports_submitted INTEGER DEFAULT 0,
  upvotes_received INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Wards table (administrative divisions)
CREATE TABLE IF NOT EXISTS wards (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  geom GEOMETRY(POLYGON, 4326) NOT NULL,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Categories table
CREATE TABLE IF NOT EXISTS categories (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  icon TEXT,
  description TEXT,
  color_hex TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Insert default categories (skip if exists)
INSERT INTO categories (name, icon, description, color_hex) VALUES
  ('Road Maintenance', 'construction', 'Potholes, cracks, signage issues', '#003364'),
  ('Sanitation & Waste', 'delete', 'Garbage, litter, waste management', '#48626e'),
  ('Public Safety', 'security', 'Lighting, accidents, hazards', '#572500'),
  ('Parks & Recreation', 'park', 'Parks, playgrounds, green spaces', '#004a8c'),
  ('Graffiti & Vandalism', 'damage', 'Graffiti, vandalism, property damage', '#793701')
ON CONFLICT (name) DO NOTHING;

-- Issues table
CREATE TABLE IF NOT EXISTS issues (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  location GEOMETRY(POINT, 4326) NOT NULL,
  ward_id INTEGER REFERENCES wards(id),
  category_id INTEGER REFERENCES categories(id),
  status TEXT DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved', 'closed')),
  priority_level TEXT DEFAULT 'medium' CHECK (priority_level IN ('low', 'medium', 'high', 'emergency')),
  impact_score INTEGER DEFAULT 0,
  is_anonymous BOOLEAN DEFAULT FALSE,
  submitted_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  embedding vector(1536)
);

-- Reports table
CREATE TABLE IF NOT EXISTS reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  issue_id UUID REFERENCES issues(id) ON DELETE CASCADE,
  submitted_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  location GEOMETRY(POINT, 4326) NOT NULL,
  category_id INTEGER REFERENCES categories(id),
  severity TEXT DEFAULT 'medium',
  is_anonymous BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Media table
CREATE TABLE IF NOT EXISTS media (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  issue_id UUID REFERENCES issues(id) ON DELETE CASCADE,
  report_id UUID REFERENCES reports(id) ON DELETE CASCADE,
  media_type TEXT CHECK (media_type IN ('image', 'video')),
  file_url TEXT NOT NULL,
  file_size INTEGER,
  mime_type TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Timeline events
CREATE TABLE IF NOT EXISTS timeline_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  issue_id UUID REFERENCES issues(id) ON DELETE CASCADE,
  event_type TEXT CHECK (event_type IN ('submitted', 'acknowledged', 'dispatched', 'in_progress', 'resolved', 'escalated')),
  description TEXT,
  created_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Upvotes table
CREATE TABLE IF NOT EXISTS upvotes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  issue_id UUID REFERENCES issues(id) ON DELETE CASCADE,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(issue_id, user_id)
);

-- Escalations table
CREATE TABLE IF NOT EXISTS escalations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  issue_id UUID REFERENCES issues(id) ON DELETE CASCADE,
  escalation_reason TEXT,
  escalated_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  escalated_to TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Notifications table
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  issue_id UUID REFERENCES issues(id) ON DELETE CASCADE,
  notification_type TEXT,
  message TEXT,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_issues_location ON issues USING GIST (location);
CREATE INDEX IF NOT EXISTS idx_issues_status ON issues(status);
CREATE INDEX IF NOT EXISTS idx_issues_category ON issues(category_id);
CREATE INDEX IF NOT EXISTS idx_issues_ward ON issues(ward_id);
CREATE INDEX IF NOT EXISTS idx_reports_issue ON reports(issue_id);
CREATE INDEX IF NOT EXISTS idx_upvotes_issue ON upvotes(issue_id);
CREATE INDEX IF NOT EXISTS idx_timeline_issue ON timeline_events(issue_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);

-- Enable RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE issues ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE media ENABLE ROW LEVEL SECURITY;
ALTER TABLE timeline_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE upvotes ENABLE ROW LEVEL SECURITY;
ALTER TABLE escalations ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- RLS Policies (drop existing first)
DROP POLICY IF EXISTS "Profiles are viewable by everyone" ON profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON profiles;
DROP POLICY IF EXISTS "Issues are viewable by everyone" ON issues;
DROP POLICY IF EXISTS "Reports are viewable by everyone" ON reports;
DROP POLICY IF EXISTS "Media is viewable by everyone" ON media;
DROP POLICY IF EXISTS "Timeline events are viewable by everyone" ON timeline_events;
DROP POLICY IF EXISTS "Upvotes are viewable by everyone" ON upvotes;
DROP POLICY IF EXISTS "Users can create upvotes" ON upvotes;
DROP POLICY IF EXISTS "Users can delete their own upvotes" ON upvotes;
DROP POLICY IF EXISTS "Users can view their own notifications" ON notifications;
DROP POLICY IF EXISTS "Users can update their own notifications" ON notifications;

CREATE POLICY "Profiles are viewable by everyone" ON profiles FOR SELECT USING (true);
CREATE POLICY "Users can update their own profile" ON profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Issues are viewable by everyone" ON issues FOR SELECT USING (true);
CREATE POLICY "Reports are viewable by everyone" ON reports FOR SELECT USING (true);
CREATE POLICY "Media is viewable by everyone" ON media FOR SELECT USING (true);
CREATE POLICY "Timeline events are viewable by everyone" ON timeline_events FOR SELECT USING (true);
CREATE POLICY "Upvotes are viewable by everyone" ON upvotes FOR SELECT USING (true);
CREATE POLICY "Users can create upvotes" ON upvotes FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete their own upvotes" ON upvotes FOR DELETE USING (auth.uid() = user_id);
CREATE POLICY "Users can view their own notifications" ON notifications FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can update their own notifications" ON notifications FOR UPDATE USING (auth.uid() = user_id);

-- ============================================================
-- PART 2: Database Functions & Triggers
-- ============================================================

-- Function: find_duplicate_issue
CREATE OR REPLACE FUNCTION find_duplicate_issue(
  p_location GEOMETRY,
  p_category_id INTEGER,
  p_status_filter TEXT DEFAULT 'open,in_progress'
)
RETURNS TABLE (
  issue_id UUID,
  title TEXT,
  distance_meters FLOAT,
  similarity_score FLOAT,
  status TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    i.id,
    i.title,
    ST_Distance(i.location::geography, p_location::geography)::float as distance_meters,
    0.0::float as similarity_score,
    i.status
  FROM issues i
  WHERE
    i.category_id = p_category_id
    AND ST_DWithin(i.location::geography, p_location::geography, 50)
    AND i.status = ANY(string_to_array(p_status_filter, ','))
  ORDER BY ST_Distance(i.location::geography, p_location::geography)
  LIMIT 5;
END;
$$ LANGUAGE plpgsql;

-- Function: find_duplicate_by_embedding
CREATE OR REPLACE FUNCTION find_duplicate_by_embedding(
  p_embedding vector,
  p_category_id INTEGER,
  p_similarity_threshold FLOAT DEFAULT 0.75
)
RETURNS TABLE (
  issue_id UUID,
  title TEXT,
  similarity_score FLOAT,
  status TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    i.id,
    i.title,
    (1 - (i.embedding <=> p_embedding))::float as similarity_score,
    i.status
  FROM issues i
  WHERE
    i.category_id = p_category_id
    AND i.embedding IS NOT NULL
    AND (1 - (i.embedding <=> p_embedding)) > p_similarity_threshold
    AND i.status IN ('open', 'in_progress')
  ORDER BY (1 - (i.embedding <=> p_embedding)) DESC
  LIMIT 3;
END;
$$ LANGUAGE plpgsql;

-- Function: auto_detect_ward
CREATE OR REPLACE FUNCTION auto_detect_ward(p_location GEOMETRY)
RETURNS INTEGER AS $$
DECLARE
  v_ward_id INTEGER;
BEGIN
  SELECT id INTO v_ward_id
  FROM wards
  WHERE ST_Contains(geom, p_location)
  LIMIT 1;
  RETURN v_ward_id;
END;
$$ LANGUAGE plpgsql;

-- Function: update_impact_score
CREATE OR REPLACE FUNCTION update_impact_score(p_issue_id UUID)
RETURNS INTEGER AS $$
DECLARE
  v_upvote_count INTEGER;
  v_report_count INTEGER;
  v_impact_score INTEGER;
BEGIN
  SELECT COUNT(*) INTO v_upvote_count FROM upvotes WHERE issue_id = p_issue_id;
  SELECT COUNT(*) INTO v_report_count FROM reports WHERE issue_id = p_issue_id;
  v_impact_score := (v_upvote_count * 10) + (v_report_count * 5);
  UPDATE issues SET impact_score = v_impact_score WHERE id = p_issue_id;
  RETURN v_impact_score;
END;
$$ LANGUAGE plpgsql;

-- Trigger: Update impact score when upvote is added/removed
CREATE OR REPLACE FUNCTION trigger_update_impact_on_upvote()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM update_impact_score(NEW.issue_id);
  ELSIF TG_OP = 'DELETE' THEN
    PERFORM update_impact_score(OLD.issue_id);
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS upvote_impact_trigger ON upvotes;
CREATE TRIGGER upvote_impact_trigger
AFTER INSERT OR DELETE ON upvotes
FOR EACH ROW EXECUTE FUNCTION trigger_update_impact_on_upvote();

-- Trigger: Update issue's ward on location change
CREATE OR REPLACE FUNCTION trigger_update_ward_on_location()
RETURNS TRIGGER AS $$
BEGIN
  NEW.ward_id := auto_detect_ward(NEW.location);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS location_ward_trigger ON issues;
CREATE TRIGGER location_ward_trigger
BEFORE INSERT OR UPDATE ON issues
FOR EACH ROW EXECUTE FUNCTION trigger_update_ward_on_location();

-- Trigger: Create timeline event on status change
CREATE OR REPLACE FUNCTION trigger_log_status_change()
RETURNS TRIGGER AS $$
DECLARE
  v_event_type TEXT;
BEGIN
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    CASE NEW.status
      WHEN 'open' THEN v_event_type := 'submitted';
      WHEN 'in_progress' THEN v_event_type := 'in_progress';
      WHEN 'resolved' THEN v_event_type := 'resolved';
      WHEN 'closed' THEN v_event_type := 'resolved';
      ELSE v_event_type := 'acknowledged';
    END CASE;
    INSERT INTO timeline_events (issue_id, event_type, description)
    VALUES (NEW.id, v_event_type, 'Status changed to ' || NEW.status);
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS status_change_trigger ON issues;
CREATE TRIGGER status_change_trigger
BEFORE UPDATE ON issues
FOR EACH ROW EXECUTE FUNCTION trigger_log_status_change();

-- Trigger: Create profile on auth user creation
CREATE OR REPLACE FUNCTION trigger_create_profile()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, display_name)
  VALUES (NEW.id, NEW.email)
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION trigger_create_profile();

-- ============================================================
-- PART 3: Seed Data (6 Realistic Issues)
-- ============================================================

-- Create test ward if needed (dummy geometry)
INSERT INTO wards (id, name, geom, description) VALUES
  (1, 'Downtown', 'POLYGON((-74.01 40.71, -74.01 40.72, -74.00 40.72, -74.00 40.71, -74.01 40.71))'::geometry, 'Downtown District')
ON CONFLICT (id) DO NOTHING;

INSERT INTO wards (id, name, geom, description) VALUES
  (2, 'Harbor', 'POLYGON((-74.00 40.71, -74.00 40.72, 74.01 40.72, -74.01 40.71, -74.00 40.71))'::geometry, 'Harbor District')
ON CONFLICT (id) DO NOTHING;

-- Insert 6 realistic issues
INSERT INTO issues (
  id, title, description, category_id, priority_level, status, location, ward_id, impact_score, submitted_by, created_at
) VALUES
  (
    'a1b2c3d4-e5f6-47a8-b9c0-d1e2f3a4b5c6'::uuid,
    'Severe Pothole on Main Street',
    'Large pothole near the intersection of Main and 5th Street. Approximately 2 feet in diameter and 6 inches deep. Poses a hazard to vehicles and pedestrians.',
    1,
    'high',
    'in_progress',
    'POINT(-74.0060 40.7128)'::geometry,
    1,
    85,
    'b2c3d4e5-f6a7-48b9-c0d1-e2f3a4b5c6d7'::uuid,
    NOW() - INTERVAL '5 days'
  ),
  (
    'b2c3d4e5-f6a7-48b9-c0d1-e2f3a4b5c6d7'::uuid,
    'Broken Streetlight on Oak Avenue',
    'The streetlight at Oak Avenue between 3rd and 4th Street is not functioning. This area is poorly lit at night, creating safety concerns.',
    3,
    'medium',
    'open',
    'POINT(-74.0070 40.7138)'::geometry,
    1,
    62,
    'c3d4e5f6-a7b8-49ca-d0e1-f3a4b5c6d7e8'::uuid,
    NOW() - INTERVAL '8 days'
  ),
  (
    'c3d4e5f6-a7b8-49ca-d0e1-f3a4b5c6d7e8'::uuid,
    'Graffiti on Community Center Wall',
    'Extensive graffiti on the south wall of the Community Center. Approximately 30 feet wide. Needs cleanup and may require repainting.',
    5,
    'low',
    'resolved',
    'POINT(-74.0050 40.7150)'::geometry,
    2,
    31,
    'd4e5f6a7-b8c9-50db-e1f2-a4b5c6d7e8f9'::uuid,
    NOW() - INTERVAL '12 days'
  ),
  (
    'd4e5f6a7-b8c9-50db-e1f2-a4b5c6d7e8f9'::uuid,
    'Damaged Bench in Central Park',
    'The wooden bench near the fountain has broken slats and is unsafe. Recommend replacement or repairs.',
    4,
    'low',
    'in_progress',
    'POINT(-74.0080 40.7160)'::geometry,
    1,
    43,
    'e5f6a7b8-c9da-51ec-f2a3-b5c6d7e8f9a0'::uuid,
    NOW() - INTERVAL '3 days'
  ),
  (
    'e5f6a7b8-c9da-51ec-f2a3-b5c6d7e8f9a0'::uuid,
    'Overflowing Trash Bins Near Transit Station',
    'Multiple trash bins are overflowing at the transit station entrance. Creates unsightly appearance and attracts wildlife.',
    2,
    'medium',
    'open',
    'POINT(-74.0045 40.7145)'::geometry,
    2,
    71,
    'f6a7b8c9-dae0-52fd-a3b4-c6d7e8f9a0b1'::uuid,
    NOW() - INTERVAL '2 days'
  ),
  (
    'f6a7b8c9-dae0-52fd-a3b4-c6d7e8f9a0b1'::uuid,
    'Missing Crosswalk Markings',
    'The crosswalk markings at School Street and Park Avenue have faded significantly. Difficult for pedestrians to see the designated crossing area.',
    1,
    'high',
    'open',
    'POINT(-74.0065 40.7155)'::geometry,
    1,
    92,
    'a0b1c2d3-e4f5-53ae-b4c5-d7e8f9a0b1c2'::uuid,
    NOW() - INTERVAL '1 day'
  )
ON CONFLICT (id) DO NOTHING;

-- NOTE: Upvotes and notifications will be populated after users register
-- (They require auth.users to exist first, which happens during signup)

-- ============================================================
-- VERIFICATION QUERIES
-- ============================================================

SELECT '✅ MIGRATION COMPLETE' as Status;
SELECT COUNT(*) as issues_count FROM issues;
SELECT COUNT(*) as categories_count FROM categories;
SELECT COUNT(*) as wards_count FROM wards;
