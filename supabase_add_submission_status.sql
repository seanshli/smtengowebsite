-- Lets staff track contact messages in the admin area.
--
-- api/admin/submissions.ts has always written these two columns, but no schema
-- file created them, so saving a status or a note failed. Applied to the live
-- database on 2026-12-25. Existing messages start as 'pending'.

ALTER TABLE public.contact_submissions
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'pending'
    CONSTRAINT contact_submissions_status_check CHECK (status IN ('pending', 'processing', 'completed')),
  ADD COLUMN IF NOT EXISTS notes TEXT;
