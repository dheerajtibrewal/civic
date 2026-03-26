-- CivicPulse Complete Schema & Seed Data
-- Run this in Supabase SQL Editor

-- PART 2: Seed 6 realistic issues for testing
INSERT INTO issues (
  id, title, description, category_id, severity, status, location,
  latitude, longitude, address, ward_id, upvote_count, report_count,
  impact_score, created_by, created_at
) VALUES
  (
    'a1b2c3d4-e5f6-47a8-b9c0-d1e2f3a4b5c6'::uuid,
    'Severe Pothole on Main Street',
    'Large pothole near the intersection of Main and 5th Street. Approximately 2 feet in diameter and 6 inches deep. Poses a hazard to vehicles and pedestrians.',
    1,
    'high',
    'in_progress',
    'POINT(-74.0060 40.7128)'::geometry,
    40.7128,
    -74.0060,
    'Main Street & 5th Ave, Downtown District',
    1,
    47,
    12,
    8.5,
    'b2c3d4e5-f6a7-48b9-c0d1-e2f3a4b5c6d7'::uuid,
    NOW() - INTERVAL '5 days'
  ),
  (
    'b2c3d4e5-f6a7-48b9-c0d1-e2f3a4b5c6d7'::uuid,
    'Broken Streetlight on Oak Avenue',
    'The streetlight at Oak Avenue between 3rd and 4th Street is not functioning. This area is poorly lit at night, creating safety concerns.',
    2,
    'medium',
    'filed',
    'POINT(-74.0070 40.7138)'::geometry,
    40.7138,
    -74.0070,
    'Oak Avenue, Between 3rd & 4th Street',
    1,
    23,
    8,
    6.2,
    'c3d4e5f6-a7b8-49ca-d0e1-f3a4b5c6d7e8'::uuid,
    NOW() - INTERVAL '8 days'
  ),
  (
    'c3d4e5f6-a7b8-49ca-d0e1-f3a4b5c6d7e8'::uuid,
    'Graffiti on Community Center Wall',
    'Extensive graffiti on the south wall of the Community Center. Approximately 30 feet wide. Needs cleanup and may require repainting.',
    3,
    'low',
    'resolved',
    'POINT(-74.0050 40.7150)'::geometry,
    40.7150,
    -74.0050,
    'Community Center, Harbor District',
    2,
    5,
    3,
    3.1,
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
    40.7160,
    -74.0080,
    'Central Park, Downtown',
    1,
    12,
    5,
    4.3,
    'e5f6a7b8-c9da-51ec-f2a3-b5c6d7e8f9a0'::uuid,
    NOW() - INTERVAL '3 days'
  ),
  (
    'e5f6a7b8-c9da-51ec-f2a3-b5c6d7e8f9a0'::uuid,
    'Overflowing Trash Bins Near Transit Station',
    'Multiple trash bins are overflowing at the transit station entrance. Creates unsightly appearance and attracts wildlife.',
    5,
    'medium',
    'filed',
    'POINT(-74.0045 40.7145)'::geometry,
    40.7145,
    -74.0045,
    'Transit Station, Main District',
    2,
    34,
    9,
    7.1,
    'f6a7b8c9-dae0-52fd-a3b4-c6d7e8f9a0b1'::uuid,
    NOW() - INTERVAL '2 days'
  ),
  (
    'f6a7b8c9-dae0-52fd-a3b4-c6d7e8f9a0b1'::uuid,
    'Missing Crosswalk Markings',
    'The crosswalk markings at School Street and Park Avenue have faded significantly. Difficult for pedestrians to see the designated crossing area.',
    1,
    'high',
    'filed',
    'POINT(-74.0065 40.7155)'::geometry,
    40.7155,
    -74.0065,
    'School Street & Park Avenue',
    1,
    56,
    15,
    9.2,
    'a0b1c2d3-e4f5-53ae-b4c5-d7e8f9a0b1c2'::uuid,
    NOW() - INTERVAL '1 day'
  );

INSERT INTO reports (
  id, issue_id, user_id, title, description, address, media_count,
  created_at
) VALUES
  (
    '10000000-0000-0000-0000-000000000001'::uuid,
    'a1b2c3d4-e5f6-47a8-b9c0-d1e2f3a4b5c6'::uuid,
    'b2c3d4e5-f6a7-48b9-c0d1-e2f3a4b5c6d7'::uuid,
    'Pothole Report 1',
    'Just hit the pothole with my bicycle. Very dangerous.',
    'Main Street & 5th Ave',
    1,
    NOW() - INTERVAL '4 days'
  ),
  (
    '10000000-0000-0000-0000-000000000002'::uuid,
    'a1b2c3d4-e5f6-47a8-b9c0-d1e2f3a4b5c6'::uuid,
    'c3d4e5f6-a7b8-49ca-d0e1-f3a4b5c6d7e8'::uuid,
    'Pothole Report 2',
    'Multiple residents have complained about this pothole.',
    'Main Street & 5th Ave',
    0,
    NOW() - INTERVAL '3 days'
  ),
  (
    '10000000-0000-0000-0000-000000000003'::uuid,
    'f6a7b8c9-dae0-52fd-a3b4-c6d7e8f9a0b1'::uuid,
    'd4e5f6a7-b8c9-50db-e1f2-a4b5c6d7e8f9'::uuid,
    'Crosswalk Report',
    'School zone - children cannot safely see the crosswalk.',
    'School Street & Park Avenue',
    2,
    NOW() - INTERVAL '1 day'
  );

INSERT INTO upvotes (id, issue_id, user_id, created_at) VALUES
  ('20000000-0000-0000-0000-000000000001'::uuid, 'a1b2c3d4-e5f6-47a8-b9c0-d1e2f3a4b5c6'::uuid, 'b2c3d4e5-f6a7-48b9-c0d1-e2f3a4b5c6d7'::uuid, NOW() - INTERVAL '5 days'),
  ('20000000-0000-0000-0000-000000000002'::uuid, 'f6a7b8c9-dae0-52fd-a3b4-c6d7e8f9a0b1'::uuid, 'c3d4e5f6-a7b8-49ca-d0e1-f3a4b5c6d7e8'::uuid, NOW() - INTERVAL '1 day');

INSERT INTO notifications (
  id, user_id, issue_id, notification_type, message, is_read, created_at
) VALUES
  (
    '30000000-0000-0000-0000-000000000001'::uuid,
    'b2c3d4e5-f6a7-48b9-c0d1-e2f3a4b5c6d7'::uuid,
    'a1b2c3d4-e5f6-47a8-b9c0-d1e2f3a4b5c6'::uuid,
    'status_update',
    'Your reported issue: Severe Pothole on Main Street is now in progress',
    false,
    NOW() - INTERVAL '2 days'
  ),
  (
    '30000000-0000-0000-0000-000000000002'::uuid,
    'c3d4e5f6-a7b8-49ca-d0e1-f3a4b5c6d7e8'::uuid,
    'c3d4e5f6-a7b8-49ca-d0e1-f3a4b5c6d7e8'::uuid,
    'status_update',
    'Issue resolved: Graffiti on Community Center Wall has been cleaned up',
    true,
    NOW() - INTERVAL '5 days'
  );

SELECT COUNT(*) as issues_count FROM issues;
SELECT COUNT(*) as reports_count FROM reports;
SELECT COUNT(*) as notifications_count FROM notifications;
SELECT COUNT(*) as upvotes_count FROM upvotes;
