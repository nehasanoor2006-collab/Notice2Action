-- ============================================================
-- NOTICE2ACTION Initial Database Schema & RLS Policies
-- Agentware 72-Hour Hackathon | Track 2: Life Admin
-- ============================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Helper function for automatic updated_at timestamps
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ------------------------------------------------------------
-- 1. PROFILES
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text,
  full_name text NOT NULL DEFAULT '',
  education_level text,
  college text,
  course_branch text,
  graduation_year integer CHECK (graduation_year IS NULL OR (graduation_year >= 1950 AND graduation_year <= 2045)),
  skills text[] NOT NULL DEFAULT '{}',
  cgpa_or_percentage text,
  grade_scale text CHECK (grade_scale IS NULL OR grade_scale IN ('cgpa_10', 'cgpa_4', 'percentage', 'other')),
  preferred_opportunities text[] NOT NULL DEFAULT '{}',
  location text,
  onboarding_completed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER set_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- Auto-create empty profile row when a new auth user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', '')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can delete own profile"
  ON public.profiles FOR DELETE
  USING (auth.uid() = id);

-- ------------------------------------------------------------
-- 2. OPPORTUNITIES
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.opportunities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  organization text NOT NULL,
  opportunity_type text NOT NULL CHECK (
    opportunity_type IN ('scholarship', 'internship', 'fellowship', 'competition', 'grant', 'other')
  ),
  tracker_status text NOT NULL DEFAULT 'Saved' CHECK (
    tracker_status IN ('Saved', 'Reviewing', 'Preparing', 'Ready to Apply', 'Submitted', 'Rejected', 'Accepted')
  ),
  deadline date,
  deadline_text text,
  official_url text,
  latest_version_number integer NOT NULL DEFAULT 1,
  extracted_summary jsonb NOT NULL DEFAULT '{}'::jsonb,
  submission_confirmed_at timestamptz,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_opportunities_user_id ON public.opportunities(user_id);
CREATE INDEX IF NOT EXISTS idx_opportunities_deadline ON public.opportunities(user_id, deadline);
CREATE INDEX IF NOT EXISTS idx_opportunities_status ON public.opportunities(user_id, tracker_status);

CREATE TRIGGER set_opportunities_updated_at
  BEFORE UPDATE ON public.opportunities
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.opportunities ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own opportunities"
  ON public.opportunities FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own opportunities"
  ON public.opportunities FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own opportunities"
  ON public.opportunities FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own opportunities"
  ON public.opportunities FOR DELETE
  USING (auth.uid() = user_id);

-- ------------------------------------------------------------
-- 3. NOTICE VERSIONS (For version history & change detection)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.notice_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  opportunity_id uuid NOT NULL REFERENCES public.opportunities(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  version_number integer NOT NULL CHECK (version_number >= 1),
  source_type text NOT NULL CHECK (source_type IN ('pdf', 'text')),
  source_filename text,
  raw_text text NOT NULL,
  page_count integer,
  extracted_data jsonb NOT NULL,
  diff_from_previous jsonb,
  analysis_provider text NOT NULL DEFAULT 'gemini',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (opportunity_id, version_number)
);

CREATE INDEX IF NOT EXISTS idx_notice_versions_opportunity ON public.notice_versions(opportunity_id, version_number DESC);
CREATE INDEX IF NOT EXISTS idx_notice_versions_user ON public.notice_versions(user_id);

ALTER TABLE public.notice_versions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own notice versions"
  ON public.notice_versions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own notice versions"
  ON public.notice_versions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own notice versions"
  ON public.notice_versions FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own notice versions"
  ON public.notice_versions FOR DELETE
  USING (auth.uid() = user_id);

-- ------------------------------------------------------------
-- 4. ELIGIBILITY ASSESSMENTS
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.eligibility_assessments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  opportunity_id uuid NOT NULL REFERENCES public.opportunities(id) ON DELETE CASCADE,
  notice_version_id uuid REFERENCES public.notice_versions(id) ON DELETE SET NULL,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status text NOT NULL CHECK (
    status IN ('eligible', 'possibly_eligible', 'not_eligible', 'insufficient_information')
  ),
  confidence_note text NOT NULL,
  satisfied_requirements jsonb NOT NULL DEFAULT '[]'::jsonb,
  unsatisfied_requirements jsonb NOT NULL DEFAULT '[]'::jsonb,
  missing_information jsonb NOT NULL DEFAULT '[]'::jsonb,
  reasoning text NOT NULL,
  profile_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_eligibility_opportunity ON public.eligibility_assessments(opportunity_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_eligibility_user ON public.eligibility_assessments(user_id);

ALTER TABLE public.eligibility_assessments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own eligibility assessments"
  ON public.eligibility_assessments FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own eligibility assessments"
  ON public.eligibility_assessments FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own eligibility assessments"
  ON public.eligibility_assessments FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own eligibility assessments"
  ON public.eligibility_assessments FOR DELETE
  USING (auth.uid() = user_id);

-- ------------------------------------------------------------
-- 5. APPLICATION TASKS (Action Plan Checklist)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.application_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  opportunity_id uuid NOT NULL REFERENCES public.opportunities(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  category text NOT NULL CHECK (category IN ('document', 'form', 'step', 'verification')),
  priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('high', 'medium', 'low')),
  due_date date,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed')),
  completed_at timestamptz,
  evidence_reference text,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_tasks_opportunity ON public.application_tasks(opportunity_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_tasks_user ON public.application_tasks(user_id, status);

CREATE TRIGGER set_application_tasks_updated_at
  BEFORE UPDATE ON public.application_tasks
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.application_tasks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own tasks"
  ON public.application_tasks FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own tasks"
  ON public.application_tasks FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own tasks"
  ON public.application_tasks FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own tasks"
  ON public.application_tasks FOR DELETE
  USING (auth.uid() = user_id);

-- ------------------------------------------------------------
-- 6. AGENT ACTIVITY LOGS (Safety & Auditability)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.agent_activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  opportunity_id uuid REFERENCES public.opportunities(id) ON DELETE SET NULL,
  workflow_run_id uuid,
  action_type text NOT NULL,
  stage text NOT NULL,
  status text NOT NULL CHECK (status IN ('started', 'completed', 'paused', 'aborted', 'failed', 'confirmed')),
  message text NOT NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_activity_logs_user ON public.agent_activity_logs(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_logs_opportunity ON public.agent_activity_logs(opportunity_id, created_at DESC);

ALTER TABLE public.agent_activity_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own activity logs"
  ON public.agent_activity_logs FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own activity logs"
  ON public.agent_activity_logs FOR INSERT
  WITH CHECK (auth.uid() = user_id);
