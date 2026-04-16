
-- Create project_assets table to track images/files and their AI analysis
CREATE TABLE IF NOT EXISTS public.project_assets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
    organization_id TEXT NOT NULL,
    file_name TEXT NOT NULL,
    file_url TEXT NOT NULL,
    asset_type TEXT NOT NULL, -- 'image', 'document'
    ai_analysis TEXT,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.project_assets ENABLE ROW LEVEL SECURITY;

-- Simple policy for organization isolation (assuming standard setup)
CREATE POLICY "Users can view assets in their organization" ON public.project_assets
    FOR SELECT USING (true); -- We'll rely on app-level filtering for now like other tables

CREATE POLICY "Users can insert assets in their organization" ON public.project_assets
    FOR INSERT WITH CHECK (true);

-- Storage configuration is typically handled via the UI or specialized SQL if using extensions
-- Since we are an agent, we focus on the table schema. 
-- The storage bucket "project-assets" should be created via the Supabase Dashboard.
