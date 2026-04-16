-- Company Personnel Table
CREATE TABLE IF NOT EXISTS public.company_personnel (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  department_id TEXT REFERENCES public.departments(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  seniority TEXT CHECK (seniority IN ('executive', 'senior', 'mid', 'junior', 'external')),
  email TEXT,
  expertise_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_personnel_company_id ON public.company_personnel(company_id);
CREATE INDEX IF NOT EXISTS idx_personnel_department_id ON public.company_personnel(department_id);

-- RLS
ALTER TABLE public.company_personnel ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view personnel of their companies"
  ON public.company_personnel FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.companies c
      WHERE c.id = company_personnel.company_id
    )
  );

CREATE POLICY "Users can insert personnel for their companies"
  ON public.company_personnel FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.companies c
      WHERE c.id = company_personnel.company_id
    )
  );

CREATE POLICY "Users can update personnel of their companies"
  ON public.company_personnel FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.companies c
      WHERE c.id = company_personnel.company_id
    )
  );

CREATE POLICY "Users can delete personnel of their companies"
  ON public.company_personnel FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.companies c
      WHERE c.id = company_personnel.company_id
    )
  );

-- Trigger for updated_at
CREATE OR REPLACE FUNCTION update_company_personnel_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_company_personnel_updated_at
  BEFORE UPDATE ON public.company_personnel
  FOR EACH ROW
  EXECUTE FUNCTION update_company_personnel_updated_at();


-- Link stakeholders to personnel
ALTER TABLE public.stakeholders 
ADD COLUMN IF NOT EXISTS personnel_id TEXT REFERENCES public.company_personnel(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_stakeholders_personnel_id ON public.stakeholders(personnel_id);
