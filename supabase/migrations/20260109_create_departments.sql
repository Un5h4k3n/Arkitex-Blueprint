-- Departments Table Migration
-- Allows companies to define organizational units (departments, divisions, agencies)

CREATE TABLE IF NOT EXISTS public.departments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'department' CHECK (type IN ('department', 'division', 'agency', 'business_unit', 'subsidiary')),
  parent_id UUID REFERENCES public.departments(id) ON DELETE SET NULL,
  contact_name TEXT,
  contact_email TEXT,
  budget NUMERIC,
  headcount INTEGER,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_departments_company_id ON public.departments(company_id);
CREATE INDEX IF NOT EXISTS idx_departments_parent_id ON public.departments(parent_id);

-- RLS Policies (assuming organization-based access through companies)
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;

-- Policy: Users can access departments of companies they have access to
CREATE POLICY "Users can view departments of accessible companies"
  ON public.departments
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.companies c
      WHERE c.id = departments.company_id
      -- Add organization check here based on your auth setup
    )
  );

CREATE POLICY "Users can insert departments for accessible companies"
  ON public.departments
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.companies c
      WHERE c.id = departments.company_id
    )
  );

CREATE POLICY "Users can update departments of accessible companies"
  ON public.departments
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.companies c
      WHERE c.id = departments.company_id
    )
  );

CREATE POLICY "Users can delete departments of accessible companies"
  ON public.departments
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.companies c
      WHERE c.id = departments.company_id
    )
  );

-- Trigger to auto-update updated_at
CREATE OR REPLACE FUNCTION update_departments_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_departments_updated_at
  BEFORE UPDATE ON public.departments
  FOR EACH ROW
  EXECUTE FUNCTION update_departments_updated_at();

COMMENT ON TABLE public.departments IS 'Organizational units within companies (departments, divisions, agencies, etc.)';
COMMENT ON COLUMN public.departments.type IS 'Type of organizational unit: department, division, agency, business_unit, subsidiary';
COMMENT ON COLUMN public.departments.parent_id IS 'Self-referencing FK for hierarchical structure';
