-- Dynamic Forms Table
CREATE TABLE IF NOT EXISTS public.dynamic_forms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  schema JSONB NOT NULL, -- The full DynamicFormSchema
  context_used JSONB, -- Array of strings
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Projects Table
CREATE TABLE IF NOT EXISTS public.projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  department_id UUID REFERENCES public.departments(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'completed', 'on_hold')),
  form_id UUID REFERENCES public.dynamic_forms(id), -- Link to the schema used
  form_data JSONB, -- The submission data
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_projects_company_id ON public.projects(company_id);
CREATE INDEX IF NOT EXISTS idx_projects_department_id ON public.projects(department_id);

-- RLS
ALTER TABLE public.dynamic_forms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;

-- Projects Policies
CREATE POLICY "Users can view projects of accessible companies"
  ON public.projects FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.companies c
      WHERE c.id = projects.company_id
    )
  );

CREATE POLICY "Users can insert projects for accessible companies"
  ON public.projects FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.companies c
      WHERE c.id = projects.company_id
    )
  );

CREATE POLICY "Users can update projects of accessible companies"
  ON public.projects FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.companies c
      WHERE c.id = projects.company_id
    )
  );

-- Dynamic Forms policies (generic read/write for now, could be scoped if needed)
CREATE POLICY "Authenticated users can view forms"
  ON public.dynamic_forms FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can insert forms"
  ON public.dynamic_forms FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

-- Trigger for updated_at
CREATE TRIGGER trigger_projects_updated_at
  BEFORE UPDATE ON public.projects
  FOR EACH ROW
  EXECUTE FUNCTION update_departments_updated_at(); -- Reusing existing function name if compatible, or create new
