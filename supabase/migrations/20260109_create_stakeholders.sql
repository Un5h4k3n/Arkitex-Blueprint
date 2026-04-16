-- Stakeholders Table
CREATE TABLE IF NOT EXISTS public.stakeholders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  role TEXT NOT NULL, -- e.g., "Product Manager", "CEO", "End User"
  email TEXT,
  department_id UUID REFERENCES public.departments(id) ON DELETE SET NULL,
  seniority TEXT CHECK (seniority IN ('executive', 'senior', 'mid', 'junior', 'external')),
  involvement_level TEXT CHECK (involvement_level IN ('primary', 'secondary', 'advisory', 'reviewer')),
  notes TEXT,
  form_id UUID REFERENCES public.dynamic_forms(id), -- AI-generated questionnaire for this stakeholder
  form_data JSONB, -- Their responses
  interview_status TEXT NOT NULL DEFAULT 'pending' CHECK (interview_status IN ('pending', 'in_progress', 'completed', 'skipped')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_stakeholders_project_id ON public.stakeholders(project_id);
CREATE INDEX IF NOT EXISTS idx_stakeholders_department_id ON public.stakeholders(department_id);
CREATE INDEX IF NOT EXISTS idx_stakeholders_form_id ON public.stakeholders(form_id);

-- RLS
ALTER TABLE public.stakeholders ENABLE ROW LEVEL SECURITY;

-- Stakeholders Policies - scoped to project access
CREATE POLICY "Users can view stakeholders of accessible projects"
  ON public.stakeholders FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = stakeholders.project_id
      AND EXISTS (
        SELECT 1 FROM public.companies c
        WHERE c.id = p.company_id
      )
    )
  );

CREATE POLICY "Users can insert stakeholders for accessible projects"
  ON public.stakeholders FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = stakeholders.project_id
      AND EXISTS (
        SELECT 1 FROM public.companies c
        WHERE c.id = p.company_id
      )
    )
  );

CREATE POLICY "Users can update stakeholders of accessible projects"
  ON public.stakeholders FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = stakeholders.project_id
      AND EXISTS (
        SELECT 1 FROM public.companies c
        WHERE c.id = p.company_id
      )
    )
  );

CREATE POLICY "Users can delete stakeholders of accessible projects"
  ON public.stakeholders FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = stakeholders.project_id
      AND EXISTS (
        SELECT 1 FROM public.companies c
        WHERE c.id = p.company_id
      )
    )
  );

-- Trigger for updated_at
CREATE OR REPLACE FUNCTION update_stakeholders_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_stakeholders_updated_at
  BEFORE UPDATE ON public.stakeholders
  FOR EACH ROW
  EXECUTE FUNCTION update_stakeholders_updated_at();
