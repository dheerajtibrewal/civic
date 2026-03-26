-- ============================================================
-- Add is_anonymous flag to issues table
-- Run this in the Supabase SQL Editor
-- ============================================================

ALTER TABLE public.issues
  ADD COLUMN IF NOT EXISTS is_anonymous BOOLEAN NOT NULL DEFAULT false;
