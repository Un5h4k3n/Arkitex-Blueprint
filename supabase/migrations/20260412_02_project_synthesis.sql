-- Migration: 20260412_02_project_synthesis
-- Description: Adds intended systems and synthesis features to the projects table.

-- Add new columns for project synthesis and scoping context
ALTER TABLE public.projects 
  ADD COLUMN IF NOT EXISTS intended_systems JSONB,
  ADD COLUMN IF NOT EXISTS synthesis_status TEXT DEFAULT 'pending' CHECK (synthesis_status IN ('pending', 'processing', 'completed', 'failed')),
  ADD COLUMN IF NOT EXISTS synthesis_data JSONB;

-- Note: The intended_systems JSONB will store an array of system representation objects 
-- e.g., [{ systemId: UUID, name: string, category: string }]

-- The synthesis_data JSONB will store structured output from AI requirements generation
-- conforming to the Agile format and React Flow requirements.
