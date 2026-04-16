-- Migration: Add Stakeholder External Form Submission Fields
-- Description: Add fields for shareable password-protected links, tracking, and notifications

-- Add new columns to stakeholders table
ALTER TABLE public.stakeholders
  ADD COLUMN IF NOT EXISTS access_token TEXT UNIQUE,
  ADD COLUMN IF NOT EXISTS access_password TEXT,
  ADD COLUMN IF NOT EXISTS link_expires_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS form_submitted_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS form_viewed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS ip_address TEXT,
  ADD COLUMN IF NOT EXISTS notification_sent BOOLEAN DEFAULT false;

-- Add indexes for efficient queries
CREATE INDEX IF NOT EXISTS idx_stakeholders_access_token ON public.stakeholders(access_token);
CREATE INDEX IF NOT EXISTS idx_stakeholders_interview_status ON public.stakeholders(project_id, interview_status);
CREATE INDEX IF NOT EXISTS idx_stakeholders_link_expires ON public.stakeholders(link_expires_at) WHERE link_expires_at IS NOT NULL;

-- Add comments for documentation
COMMENT ON COLUMN public.stakeholders.access_token IS 'Unique UUID token for shareable external form link';
COMMENT ON COLUMN public.stakeholders.access_password IS 'Bcrypt hashed password for optional link protection';
COMMENT ON COLUMN public.stakeholders.link_expires_at IS 'Optional expiration timestamp for the access link (default 30 days)';
COMMENT ON COLUMN public.stakeholders.form_submitted_at IS 'Timestamp when stakeholder completed all 3 forms';
COMMENT ON COLUMN public.stakeholders.form_viewed_at IS 'Timestamp when stakeholder first opened the interview link';
COMMENT ON COLUMN public.stakeholders.ip_address IS 'IP address of stakeholder submission (for audit trail)';
COMMENT ON COLUMN public.stakeholders.notification_sent IS 'True when consultant has been notified of completion';
