-- Migration: Enhance Companies Table with Knowledgebase Fields
-- Description: Add JSONB columns for metadata, compliance standards, industry attributes,
--              key challenges, and setup progress tracking for 3-form sequence

-- Add new columns to companies table
ALTER TABLE public.companies
  ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS compliance_standards JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS industry_attributes JSONB DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS key_challenges JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS setup_completed BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS setup_progress JSONB DEFAULT '{"form1": false, "form2": false, "form3": false}'::jsonb;

-- Add GIN indexes for efficient JSONB queries
CREATE INDEX IF NOT EXISTS idx_companies_metadata ON public.companies USING gin(metadata);
CREATE INDEX IF NOT EXISTS idx_companies_compliance ON public.companies USING gin(compliance_standards);
CREATE INDEX IF NOT EXISTS idx_companies_industry_attributes ON public.companies USING gin(industry_attributes);
CREATE INDEX IF NOT EXISTS idx_companies_key_challenges ON public.companies USING gin(key_challenges);

-- Add comment for documentation
COMMENT ON COLUMN public.companies.metadata IS 'Stores company basics from Form 1: business model, market position, strategic goals';
COMMENT ON COLUMN public.companies.compliance_standards IS 'Array of compliance standards from Form 3: HIPAA, GDPR, SOC2, etc.';
COMMENT ON COLUMN public.companies.industry_attributes IS 'Industry-specific attributes captured during setup';
COMMENT ON COLUMN public.companies.key_challenges IS 'Array of key business challenges identified during setup';
COMMENT ON COLUMN public.companies.setup_completed IS 'True when all 3 forms are completed';
COMMENT ON COLUMN public.companies.setup_progress IS 'Tracks completion of each form in the 3-form sequence';
