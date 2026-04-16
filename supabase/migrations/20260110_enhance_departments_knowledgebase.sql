-- Migration: Enhance Departments Table with Knowledgebase Fields
-- Description: Add JSONB columns for capabilities, metadata, key processes,
--              team composition, pain points, and setup progress tracking for 3-form sequence

-- Add new columns to departments table
ALTER TABLE public.departments
  ADD COLUMN IF NOT EXISTS capabilities JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS key_processes JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS team_composition JSONB DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS pain_points JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS setup_completed BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS setup_progress JSONB DEFAULT '{"form1": false, "form2": false, "form3": false}'::jsonb;

-- Add GIN indexes for efficient JSONB queries
CREATE INDEX IF NOT EXISTS idx_departments_capabilities ON public.departments USING gin(capabilities);
CREATE INDEX IF NOT EXISTS idx_departments_metadata ON public.departments USING gin(metadata);
CREATE INDEX IF NOT EXISTS idx_departments_key_processes ON public.departments USING gin(key_processes);
CREATE INDEX IF NOT EXISTS idx_departments_team_composition ON public.departments USING gin(team_composition);
CREATE INDEX IF NOT EXISTS idx_departments_pain_points ON public.departments USING gin(pain_points);

-- Add comment for documentation
COMMENT ON COLUMN public.departments.capabilities IS 'Array of department capabilities from Form 2: core competencies, service offerings';
COMMENT ON COLUMN public.departments.metadata IS 'Stores department structure from Form 1: function, reporting lines, strategic focus';
COMMENT ON COLUMN public.departments.key_processes IS 'Array of key business processes managed by this department';
COMMENT ON COLUMN public.departments.team_composition IS 'Team structure: roles, seniority levels, skill gaps';
COMMENT ON COLUMN public.departments.pain_points IS 'Array of pain points from Form 3: system dependencies, inefficiencies';
COMMENT ON COLUMN public.departments.setup_completed IS 'True when all 3 forms are completed';
COMMENT ON COLUMN public.departments.setup_progress IS 'Tracks completion of each form in the 3-form sequence';
