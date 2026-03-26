-- CivicPulse Initial Schema
-- Enable extensions
CREATE EXTENSION IF NOT EXISTS "postgis";
CREATE EXTENSION IF NOT EXISTS "vector";

-- Profiles table (extends auth.users)
CREATE TABLE profiles (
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
CREATE TABLE wards (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  geom GEOMETRY(POLYGON, 4326) NOT NULL,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Categories table
CREATE TABLE categories (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  icon TEXT,
  description TEXT,
  color_hex TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Insert default categories
INSERT INTO categories (name, icon, description, color_hex) VALUES
  ('Road Maintenance', 'construction', 'Potholes, cracks, signage issues', '#003364'),
  ('Sanitation & Waste', 'delete', 'Garbage, litter, waste management', '#48626e'),
  ('Public Safety', 'security', 'Lighting, accidents, hazards', '#572500'),
  ('Parks & Recreation', 'park', 'Parks, playgrounds, green spaces', '#004a8c'),
  ('Graffiti & Vandalism', 'damage', 'Graffiti, vandalism, property damage', '#793701');

-- Issues table
CREATE TABLE issues (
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

-- Reports table (individual citizen reports tied to issues)
CREATE TABLE reports (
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

-- Media table (photos/videos)
CREATE TABLE media (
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
CREATE TABLE timeline_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  issue_id UUID REFERENCES issues(id) ON DELETE CASCADE,
  event_type TEXT CHECK (event_type IN ('submitted', 'acknowledged', 'dispatched', 'in_progress', 'resolved', 'escalated')),
  description TEXT,
  created_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Upvotes table
CREATE TABLE upvotes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  issue_id UUID REFERENCES issues(id) ON DELETE CASCADE,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(issue_id, user_id)
);

-- Escalations table
CREATE TABLE escalations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  issue_id UUID REFERENCES issues(id) ON DELETE CASCADE,
  escalation_reason TEXT,
  escalated_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  escalated_to TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Notifications table
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  issue_id UUID REFERENCES issues(id) ON DELETE CASCADE,
  notification_type TEXT,
  message TEXT,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create indexes
CREATE INDEX idx_issues_location ON issues USING GIST (location);
CREATE INDEX idx_issues_status ON issues(status);
CREATE INDEX idx_issues_category ON issues(category_id);
CREATE INDEX idx_issues_ward ON issues(ward_id);
CREATE INDEX idx_reports_issue ON reports(issue_id);
CREATE INDEX idx_upvotes_issue ON upvotes(issue_id);
CREATE INDEX idx_timeline_issue ON timeline_events(issue_id);
CREATE INDEX idx_notifications_user ON notifications(user_id);

-- Enable RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE issues ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE media ENABLE ROW LEVEL SECURITY;
ALTER TABLE timeline_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE upvotes ENABLE ROW LEVEL SECURITY;
ALTER TABLE escalations ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- RLS Policies
-- Profiles are public (read-only), users can update their own
CREATE POLICY "Profiles are viewable by everyone" ON profiles
  FOR SELECT USING (true);

CREATE POLICY "Users can update their own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id);

-- Issues are public (read-only)
CREATE POLICY "Issues are viewable by everyone" ON issues
  FOR SELECT USING (true);

-- Reports are public (read-only)
CREATE POLICY "Reports are viewable by everyone" ON reports
  FOR SELECT USING (true);

-- Media is public (read-only)
CREATE POLICY "Media is viewable by everyone" ON media
  FOR SELECT USING (true);

-- Timeline events are public (read-only)
CREATE POLICY "Timeline events are viewable by everyone" ON timeline_events
  FOR SELECT USING (true);

-- Upvotes: users can manage their own
CREATE POLICY "Upvotes are viewable by everyone" ON upvotes
  FOR SELECT USING (true);

CREATE POLICY "Users can create upvotes" ON upvotes
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own upvotes" ON upvotes
  FOR DELETE USING (auth.uid() = user_id);

-- Notifications: users can view/update their own
CREATE POLICY "Users can view their own notifications" ON notifications
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own notifications" ON notifications
  FOR UPDATE USING (auth.uid() = user_id);
