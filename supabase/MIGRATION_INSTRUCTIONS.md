# Database Migration Instructions

## Phase 1: Database Migrations

Four migration files have been created to enhance the database schema for the Companies → Departments → Projects workflow:

1. `20260110_enhance_companies_knowledgebase.sql` - Adds knowledgebase fields to companies
2. `20260110_enhance_departments_knowledgebase.sql` - Adds knowledgebase fields to departments
3. `20260110_add_stakeholder_links.sql` - Adds external form submission fields to stakeholders
4. `20260110_enhance_insights.sql` - Enhances insights and creates requirements_analysis table

## Option 1: Apply via Supabase Dashboard (Recommended)

1. Go to [Supabase Dashboard](https://app.supabase.com/project/jpjtbkfcxqcdokclqdrf)
2. Navigate to **SQL Editor**
3. Create a new query
4. Copy and paste the contents of each migration file in order:
   - First: `20260110_enhance_companies_knowledgebase.sql`
   - Second: `20260110_enhance_departments_knowledgebase.sql`
   - Third: `20260110_add_stakeholder_links.sql`
   - Fourth: `20260110_enhance_insights.sql`
5. Run each query
6. Verify success in the **Database** → **Tables** view

## Option 2: Apply via Supabase CLI

```bash
# Link your project (one-time setup)
npx supabase link --project-ref jpjtbkfcxqcdokclqdrf

# Push all migrations
npx supabase db push

# Or apply individual migrations
npx supabase db execute --file supabase/migrations/20260110_enhance_companies_knowledgebase.sql
npx supabase db execute --file supabase/migrations/20260110_enhance_departments_knowledgebase.sql
npx supabase db execute --file supabase/migrations/20260110_add_stakeholder_links.sql
npx supabase db execute --file supabase/migrations/20260110_enhance_insights.sql
```

## After Migrations Complete

1. Generate updated TypeScript types:
   ```bash
   npx supabase gen types typescript --project-id jpjtbkfcxqcdokclqdrf > src/lib/supabase/types.ts
   ```

2. Verify the following new columns exist:

   **Companies:**
   - metadata (JSONB)
   - compliance_standards (JSONB)
   - industry_attributes (JSONB)
   - key_challenges (JSONB)
   - setup_completed (BOOLEAN)
   - setup_progress (JSONB)

   **Departments:**
   - capabilities (JSONB)
   - metadata (JSONB)
   - key_processes (JSONB)
   - team_composition (JSONB)
   - pain_points (JSONB)
   - setup_completed (BOOLEAN)
   - setup_progress (JSONB)

   **Stakeholders:**
   - access_token (TEXT)
   - access_password (TEXT)
   - link_expires_at (TIMESTAMPTZ)
   - form_submitted_at (TIMESTAMPTZ)
   - form_viewed_at (TIMESTAMPTZ)
   - ip_address (TEXT)
   - notification_sent (BOOLEAN)

   **Insights:**
   - stakeholder_id (UUID)
   - extracted_from (TEXT)
   - confidence (NUMERIC)

   **Requirements Analysis (NEW TABLE):**
   - id, project_id, organization_id
   - analysis_type, summary, key_requirements
   - source_insights, confidence
   - created_at, updated_at

## Rollback (If Needed)

To rollback these migrations, create and run the following SQL:

```sql
-- Rollback requirements_analysis table
DROP TRIGGER IF EXISTS trigger_update_requirements_analysis_timestamp ON public.requirements_analysis;
DROP FUNCTION IF EXISTS update_requirements_analysis_updated_at();
DROP TABLE IF EXISTS public.requirements_analysis;

-- Rollback insights enhancements
DROP INDEX IF EXISTS idx_insights_stakeholder;
DROP INDEX IF EXISTS idx_insights_extracted_from;
ALTER TABLE public.insights
  DROP COLUMN IF EXISTS stakeholder_id,
  DROP COLUMN IF EXISTS extracted_from,
  DROP COLUMN IF EXISTS confidence;

-- Rollback stakeholders enhancements
DROP INDEX IF EXISTS idx_stakeholders_access_token;
DROP INDEX IF EXISTS idx_stakeholders_interview_status;
DROP INDEX IF EXISTS idx_stakeholders_link_expires;
ALTER TABLE public.stakeholders
  DROP COLUMN IF EXISTS access_token,
  DROP COLUMN IF EXISTS access_password,
  DROP COLUMN IF EXISTS link_expires_at,
  DROP COLUMN IF EXISTS form_submitted_at,
  DROP COLUMN IF EXISTS form_viewed_at,
  DROP COLUMN IF EXISTS ip_address,
  DROP COLUMN IF EXISTS notification_sent;

-- Rollback departments enhancements
DROP INDEX IF EXISTS idx_departments_capabilities;
DROP INDEX IF EXISTS idx_departments_metadata;
DROP INDEX IF EXISTS idx_departments_key_processes;
DROP INDEX IF EXISTS idx_departments_team_composition;
DROP INDEX IF EXISTS idx_departments_pain_points;
ALTER TABLE public.departments
  DROP COLUMN IF EXISTS capabilities,
  DROP COLUMN IF EXISTS metadata,
  DROP COLUMN IF EXISTS key_processes,
  DROP COLUMN IF EXISTS team_composition,
  DROP COLUMN IF EXISTS pain_points,
  DROP COLUMN IF EXISTS setup_completed,
  DROP COLUMN IF EXISTS setup_progress;

-- Rollback companies enhancements
DROP INDEX IF EXISTS idx_companies_metadata;
DROP INDEX IF EXISTS idx_companies_compliance;
DROP INDEX IF EXISTS idx_companies_industry_attributes;
DROP INDEX IF EXISTS idx_companies_key_challenges;
ALTER TABLE public.companies
  DROP COLUMN IF EXISTS metadata,
  DROP COLUMN IF EXISTS compliance_standards,
  DROP COLUMN IF EXISTS industry_attributes,
  DROP COLUMN IF EXISTS key_challenges,
  DROP COLUMN IF EXISTS setup_completed,
  DROP COLUMN IF EXISTS setup_progress;
```
