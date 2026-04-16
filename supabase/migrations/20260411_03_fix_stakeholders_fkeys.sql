-- Fix the stakeholders table to properly map foreign keys for project_id and department_id
-- We alter the types to text and re-add the missing foreign keys

-- 1. Alter project_id to TEXT
ALTER TABLE public.stakeholders
  ALTER COLUMN project_id TYPE TEXT;

-- 2. Alter department_id to TEXT
ALTER TABLE public.stakeholders
  ALTER COLUMN department_id TYPE TEXT;

-- 3. Add Project FK
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'stakeholders_project_id_fkey'
  ) THEN
    ALTER TABLE public.stakeholders 
      ADD CONSTRAINT stakeholders_project_id_fkey 
      FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE CASCADE;
  END IF;
END $$;

-- 4. Add Department FK
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'stakeholders_department_id_fkey'
  ) THEN
    ALTER TABLE public.stakeholders 
      ADD CONSTRAINT stakeholders_department_id_fkey 
      FOREIGN KEY (department_id) REFERENCES public.departments(id) ON DELETE SET NULL;
  END IF;
END $$;
