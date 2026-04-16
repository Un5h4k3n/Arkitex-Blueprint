-- Migration: Enhance Insights and Add Requirements Analysis
-- Description: Add stakeholder tracking to insights and create centralized requirements analysis table

-- Enhance insights table with stakeholder tracking
ALTER TABLE public.insights
  ADD COLUMN IF NOT EXISTS stakeholder_id UUID REFERENCES public.stakeholders(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS extracted_from TEXT,
  ADD COLUMN IF NOT EXISTS confidence NUMERIC DEFAULT 0.8;

-- Add indexes for insights
CREATE INDEX IF NOT EXISTS idx_insights_stakeholder ON public.insights(stakeholder_id);
CREATE INDEX IF NOT EXISTS idx_insights_project ON public.insights(project_id);
CREATE INDEX IF NOT EXISTS idx_insights_extracted_from ON public.insights(extracted_from);

-- Add comments for insights columns
COMMENT ON COLUMN public.insights.stakeholder_id IS 'Reference to stakeholder if insight was extracted from stakeholder form';
COMMENT ON COLUMN public.insights.extracted_from IS 'Source of insight: stakeholder_form | discovery_chat | manual';
COMMENT ON COLUMN public.insights.confidence IS 'AI confidence score for extracted insights (0.0-1.0)';

-- Create requirements_analysis table for centralized analysis
CREATE TABLE IF NOT EXISTS public.requirements_analysis (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  organization_id TEXT NOT NULL,
  analysis_type TEXT NOT NULL,
  summary TEXT NOT NULL,
  key_requirements JSONB DEFAULT '[]'::jsonb,
  source_insights UUID[] DEFAULT '{}',
  confidence NUMERIC DEFAULT 0.8,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  -- Constraints
  CONSTRAINT valid_analysis_type CHECK (analysis_type IN ('functional', 'technical', 'compliance', 'integration'))
);

-- Add indexes for requirements_analysis
CREATE INDEX IF NOT EXISTS idx_requirements_project ON public.requirements_analysis(project_id);
CREATE INDEX IF NOT EXISTS idx_requirements_type ON public.requirements_analysis(project_id, analysis_type);
CREATE INDEX IF NOT EXISTS idx_requirements_org ON public.requirements_analysis(organization_id);

-- Add GIN index for JSONB requirements
CREATE INDEX IF NOT EXISTS idx_requirements_key_requirements ON public.requirements_analysis USING gin(key_requirements);

-- Enable RLS for requirements_analysis
ALTER TABLE public.requirements_analysis ENABLE ROW LEVEL SECURITY;

-- Create RLS policy for requirements_analysis
CREATE POLICY "Users can access org requirements"
ON public.requirements_analysis FOR ALL
USING (organization_id = current_setting('app.organization_id', true)::TEXT);

-- Add comments for requirements_analysis
COMMENT ON TABLE public.requirements_analysis IS 'Centralized AI-generated requirements analysis aggregating all stakeholder insights';
COMMENT ON COLUMN public.requirements_analysis.analysis_type IS 'Type of analysis: functional | technical | compliance | integration';
COMMENT ON COLUMN public.requirements_analysis.summary IS 'Executive summary of requirements (2-3 paragraphs)';
COMMENT ON COLUMN public.requirements_analysis.key_requirements IS 'Array of requirement objects with category, description, priority, source';
COMMENT ON COLUMN public.requirements_analysis.source_insights IS 'Array of insight UUIDs that contributed to this analysis';
COMMENT ON COLUMN public.requirements_analysis.confidence IS 'AI confidence score for the analysis (0.0-1.0)';

-- Create function to auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION update_requirements_analysis_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for auto-updating updated_at
CREATE TRIGGER trigger_update_requirements_analysis_timestamp
  BEFORE UPDATE ON public.requirements_analysis
  FOR EACH ROW
  EXECUTE FUNCTION update_requirements_analysis_updated_at();
