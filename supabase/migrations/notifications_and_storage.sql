-- ============================================================
-- Run this in the Supabase SQL Editor
-- ============================================================

-- 0. Helper: extract lat/lng from PostGIS geometry for the tracking page map
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_issue_coords(p_issue_id UUID)
RETURNS TABLE(lat DOUBLE PRECISION, lng DOUBLE PRECISION)
LANGUAGE sql SECURITY DEFINER AS $$
  SELECT
    ST_Y(location::geometry)::double precision AS lat,
    ST_X(location::geometry)::double precision AS lng
  FROM public.issues
  WHERE id = p_issue_id AND location IS NOT NULL;
$$;

-- 1. Storage bucket for issue photos/videos
-- ============================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('issue-media', 'issue-media', true)
ON CONFLICT (id) DO NOTHING;

-- Allow authenticated users to upload into the bucket
CREATE POLICY "Auth users can upload issue media"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'issue-media');

-- Allow anyone to read (public feed shows thumbnails)
CREATE POLICY "Public read issue media"
  ON storage.objects FOR SELECT TO public
  USING (bucket_id = 'issue-media');

-- Allow owner to delete their own files
CREATE POLICY "Owner can delete issue media"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'issue-media' AND auth.uid()::text = (storage.foldername(name))[1]);


-- 2. Notify submitter when their issue status changes
-- ============================================================
CREATE OR REPLACE FUNCTION notify_issue_status_change()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    INSERT INTO public.notifications (user_id, issue_id, notification_type, message)
    VALUES (
      NEW.submitted_by,
      NEW.id,
      'status_change',
      'Your issue "' || NEW.title || '" status changed to ' || REPLACE(NEW.status, '_', ' ')
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS issue_status_notification ON public.issues;
CREATE TRIGGER issue_status_notification
  AFTER UPDATE ON public.issues
  FOR EACH ROW
  EXECUTE FUNCTION notify_issue_status_change();


-- 3. Notify submitter immediately after they submit an issue
-- ============================================================
CREATE OR REPLACE FUNCTION notify_issue_submitted()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.notifications (user_id, issue_id, notification_type, message)
  VALUES (
    NEW.submitted_by,
    NEW.id,
    'issue_submitted',
    'Your report "' || NEW.title || '" has been submitted and is now being reviewed.'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS issue_submitted_notification ON public.issues;
CREATE TRIGGER issue_submitted_notification
  AFTER INSERT ON public.issues
  FOR EACH ROW
  EXECUTE FUNCTION notify_issue_submitted();
