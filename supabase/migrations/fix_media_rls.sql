-- Fix media table RLS: add missing INSERT policy
-- The original complete_migration.sql only created a SELECT policy on media.
-- Without an INSERT policy, authenticated users get 403 when trying to attach photos.
--
-- Run this in: Supabase Dashboard → SQL Editor → New Query → paste → Run

-- Allow any authenticated user to insert a media record
CREATE POLICY "Authenticated users can insert media"
  ON public.media FOR INSERT TO authenticated
  WITH CHECK (true);
