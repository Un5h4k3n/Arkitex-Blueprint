-- Systems Table
CREATE TABLE IF NOT EXISTS public.systems (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN (
    'crm', 'erp', 'hrms', 'identity', 'cloud', 'database',
    'analytics', 'communication', 'productivity', 'security', 'custom', 'other'
  )),
  vendor TEXT NOT NULL,
  version TEXT,
  deployment TEXT CHECK (deployment IN ('cloud', 'on_premise', 'hybrid')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'legacy', 'planned', 'sunset')),
  users INTEGER,
  department_ids JSONB, -- Array of department IDs
  integrations JSONB, -- Array of system IDs this integrates with
  api_available BOOLEAN NOT NULL DEFAULT false,
  ai_capabilities JSONB, -- Array of existing AI features
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_systems_company_id ON public.systems(company_id);
CREATE INDEX IF NOT EXISTS idx_systems_category ON public.systems(category);
CREATE INDEX IF NOT EXISTS idx_systems_status ON public.systems(status);

-- RLS
ALTER TABLE public.systems ENABLE ROW LEVEL SECURITY;

-- Systems Policies - scoped to company access
CREATE POLICY "Users can view systems of accessible companies"
  ON public.systems FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.companies c
      WHERE c.id = systems.company_id
    )
  );

CREATE POLICY "Users can insert systems for accessible companies"
  ON public.systems FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.companies c
      WHERE c.id = systems.company_id
    )
  );

CREATE POLICY "Users can update systems of accessible companies"
  ON public.systems FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.companies c
      WHERE c.id = systems.company_id
    )
  );

CREATE POLICY "Users can delete systems of accessible companies"
  ON public.systems FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.companies c
      WHERE c.id = systems.company_id
    )
  );

-- Trigger for updated_at
CREATE OR REPLACE FUNCTION update_systems_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_systems_updated_at
  BEFORE UPDATE ON public.systems
  FOR EACH ROW
  EXECUTE FUNCTION update_systems_updated_at();
