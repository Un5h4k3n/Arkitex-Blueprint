-- Companies Table Migration
-- This is the foundational table for client organizations
-- Must be run BEFORE departments, projects, and other dependent tables

CREATE TABLE IF NOT EXISTS public.companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id TEXT NOT NULL, -- Clerk organization ID
  name TEXT NOT NULL,
  domain TEXT,
  industry TEXT,
  size TEXT, -- e.g., "1-10", "11-50", "51-200", "201-500", "501-1000", "1000+"
  location TEXT, -- City, State format
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_companies_organization_id ON public.companies(organization_id);
CREATE INDEX IF NOT EXISTS idx_companies_name ON public.companies(name);

-- RLS Policies (organization-based access via Clerk)
ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view companies in their organization
CREATE POLICY "Users can view companies in their organization"
  ON public.companies
  FOR SELECT
  USING (
    organization_id = (SELECT auth.jwt() ->> 'org_id')
  );

CREATE POLICY "Users can insert companies for their organization"
  ON public.companies
  FOR INSERT
  WITH CHECK (
    organization_id = (SELECT auth.jwt() ->> 'org_id')
  );

CREATE POLICY "Users can update companies in their organization"
  ON public.companies
  FOR UPDATE
  USING (
    organization_id = (SELECT auth.jwt() ->> 'org_id')
  );

CREATE POLICY "Users can delete companies in their organization"
  ON public.companies
  FOR DELETE
  USING (
    organization_id = (SELECT auth.jwt() ->> 'org_id')
  );

-- Trigger for updated_at
CREATE OR REPLACE FUNCTION update_companies_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_companies_updated_at
  BEFORE UPDATE ON public.companies
  FOR EACH ROW
  EXECUTE FUNCTION update_companies_updated_at();

COMMENT ON TABLE public.companies IS 'Client organizations managed by the platform';
COMMENT ON COLUMN public.companies.organization_id IS 'Clerk organization ID for multi-tenancy';
COMMENT ON COLUMN public.companies.size IS 'Employee count range as a string';
