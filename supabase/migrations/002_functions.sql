-- CivicPulse Database Functions

-- Function: find_duplicate_issue
-- Purpose: Find potential duplicate issues within 50m radius and same category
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
-- Purpose: Find duplicates using vector similarity of embeddings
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
-- Purpose: Detect ward from location using point-in-polygon lookup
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
-- Purpose: Update issue impact score based on upvotes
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
  VALUES (NEW.id, NEW.email);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION trigger_create_profile();
