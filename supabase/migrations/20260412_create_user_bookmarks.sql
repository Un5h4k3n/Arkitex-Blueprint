-- Migration: Create user_bookmarks table for Subscriptions/Favorites

CREATE TABLE IF NOT EXISTS public.user_bookmarks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT NOT NULL,
    organization_id TEXT, -- nullable in case of personal teams
    target_type TEXT NOT NULL CHECK (target_type IN ('company', 'project')),
    target_id UUID NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(user_id, target_type, target_id)
);

-- Index for fast lookup by user
CREATE INDEX IF NOT EXISTS idx_user_bookmarks_user ON public.user_bookmarks(user_id);
CREATE INDEX IF NOT EXISTS idx_user_bookmarks_org ON public.user_bookmarks(organization_id);

-- Enable RLS
ALTER TABLE public.user_bookmarks ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view their own bookmarks"
    ON public.user_bookmarks FOR SELECT
    USING (user_id = current_setting('app.user_id', true)::TEXT);

CREATE POLICY "Users can insert their own bookmarks"
    ON public.user_bookmarks FOR INSERT
    WITH CHECK (user_id = current_setting('app.user_id', true)::TEXT);

CREATE POLICY "Users can delete their own bookmarks"
    ON public.user_bookmarks FOR DELETE
    USING (user_id = current_setting('app.user_id', true)::TEXT);
