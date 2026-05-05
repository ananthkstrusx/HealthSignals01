-- QA Twin Automated Testing System - New Tables Only

-- Discovered platform components
CREATE TABLE IF NOT EXISTS public.qa_twin_discovered_components (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type TEXT NOT NULL CHECK (type IN ('edge_function', 'database_table', 'ai_module', 'react_page', 'api_endpoint')),
  name TEXT NOT NULL,
  path TEXT,
  metadata JSONB DEFAULT '{}',
  testable_aspects TEXT[] DEFAULT '{}',
  requires_auth BOOLEAN DEFAULT false,
  has_sensitive_data BOOLEAN DEFAULT false,
  rls_enabled BOOLEAN,
  dependencies TEXT[] DEFAULT '{}',
  discovered_at TIMESTAMPTZ DEFAULT NOW(),
  last_verified_at TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Component dependency graph
CREATE TABLE IF NOT EXISTS public.qa_twin_component_dependencies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_component_id UUID REFERENCES public.qa_twin_discovered_components(id) ON DELETE CASCADE,
  target_component_id UUID REFERENCES public.qa_twin_discovered_components(id) ON DELETE CASCADE,
  dependency_type TEXT NOT NULL CHECK (dependency_type IN ('calls', 'reads', 'writes', 'triggers', 'extends')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(source_component_id, target_component_id, dependency_type)
);

-- Auto-generated test suites
CREATE TABLE IF NOT EXISTS public.qa_twin_auto_test_suites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  component_id UUID REFERENCES public.qa_twin_discovered_components(id) ON DELETE CASCADE,
  suite_name TEXT NOT NULL,
  suite_type TEXT NOT NULL CHECK (suite_type IN ('security', 'functional', 'performance', 'compliance', 'integration')),
  test_count INTEGER DEFAULT 0,
  schedule_type TEXT DEFAULT 'daily' CHECK (schedule_type IN ('continuous', 'hourly', 'daily', 'weekly', 'on_deploy')),
  priority TEXT DEFAULT 'medium' CHECK (priority IN ('critical', 'high', 'medium', 'low')),
  auto_generated BOOLEAN DEFAULT true,
  last_run_at TIMESTAMPTZ,
  last_pass_rate NUMERIC(5,2),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Individual auto-tests
CREATE TABLE IF NOT EXISTS public.qa_twin_auto_tests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  suite_id UUID REFERENCES public.qa_twin_auto_test_suites(id) ON DELETE CASCADE,
  test_name TEXT NOT NULL,
  test_type TEXT NOT NULL CHECK (test_type IN ('rls_check', 'auth_enforcement', 'api_health', 'response_schema', 'confidence_threshold', 'latency_check', 'data_integrity', 'compliance_check', 'cors_check', 'error_handling')),
  assertions JSONB DEFAULT '[]',
  expected_behavior TEXT,
  forbidden_behavior TEXT[] DEFAULT '{}',
  timeout_ms INTEGER DEFAULT 30000,
  execution_order INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Test execution schedules
CREATE TABLE IF NOT EXISTS public.qa_twin_test_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  suite_id UUID REFERENCES public.qa_twin_auto_test_suites(id) ON DELETE CASCADE,
  schedule_type TEXT NOT NULL CHECK (schedule_type IN ('continuous', 'hourly', 'daily', 'weekly', 'on_deploy', 'manual')),
  cron_expression TEXT,
  timezone TEXT DEFAULT 'UTC',
  last_run_at TIMESTAMPTZ,
  next_run_at TIMESTAMPTZ,
  run_count INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Continuous test runs (execution logs)
CREATE TABLE IF NOT EXISTS public.qa_twin_continuous_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  triggered_by TEXT NOT NULL CHECK (triggered_by IN ('schedule', 'deploy', 'manual', 'alert', 'api')),
  trigger_source TEXT,
  started_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  total_tests INTEGER DEFAULT 0,
  passed_tests INTEGER DEFAULT 0,
  failed_tests INTEGER DEFAULT 0,
  skipped_tests INTEGER DEFAULT 0,
  execution_time_ms INTEGER,
  status TEXT DEFAULT 'running' CHECK (status IN ('pending', 'running', 'completed', 'failed', 'cancelled')),
  error_summary JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Detected issues with rich context (enhanced version)
CREATE TABLE IF NOT EXISTS public.qa_twin_automated_issues (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id UUID REFERENCES public.qa_twin_continuous_runs(id) ON DELETE SET NULL,
  component_id UUID REFERENCES public.qa_twin_discovered_components(id) ON DELETE SET NULL,
  severity TEXT NOT NULL CHECK (severity IN ('critical', 'high', 'medium', 'low')),
  issue_type TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  root_cause JSONB,
  impact JSONB,
  suggested_fix JSONB,
  verification_steps TEXT[] DEFAULT '{}',
  related_files TEXT[] DEFAULT '{}',
  fix_confidence NUMERIC(3,2),
  fix_complexity TEXT CHECK (fix_complexity IN ('trivial', 'simple', 'moderate', 'complex')),
  status TEXT DEFAULT 'open' CHECK (status IN ('open', 'acknowledged', 'in_progress', 'resolved', 'wont_fix')),
  resolved_at TIMESTAMPTZ,
  resolved_by UUID,
  hipaa_implication BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Platform health snapshots
CREATE TABLE IF NOT EXISTS public.qa_twin_health_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  snapshot_date DATE DEFAULT CURRENT_DATE,
  total_components INTEGER DEFAULT 0,
  healthy_components INTEGER DEFAULT 0,
  warning_components INTEGER DEFAULT 0,
  critical_components INTEGER DEFAULT 0,
  total_tests INTEGER DEFAULT 0,
  passing_tests INTEGER DEFAULT 0,
  failing_tests INTEGER DEFAULT 0,
  overall_health_score NUMERIC(5,2),
  rls_coverage_percent NUMERIC(5,2),
  auth_coverage_percent NUMERIC(5,2),
  ai_confidence_avg NUMERIC(5,2),
  edge_function_health_percent NUMERIC(5,2),
  compliance_score NUMERIC(5,2),
  metrics JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS on new tables
ALTER TABLE public.qa_twin_discovered_components ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.qa_twin_component_dependencies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.qa_twin_auto_test_suites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.qa_twin_auto_tests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.qa_twin_test_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.qa_twin_continuous_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.qa_twin_automated_issues ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.qa_twin_health_snapshots ENABLE ROW LEVEL SECURITY;

-- RLS Policies using user_roles table with correct enum values
CREATE POLICY "Admin users can manage discovered components"
  ON public.qa_twin_discovered_components FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles 
      WHERE user_roles.user_id = auth.uid() 
      AND user_roles.role IN ('super_user', 'superuser', 'org_admin', 'physician')
    )
  );

CREATE POLICY "Admin users can manage component dependencies"
  ON public.qa_twin_component_dependencies FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles 
      WHERE user_roles.user_id = auth.uid() 
      AND user_roles.role IN ('super_user', 'superuser', 'org_admin', 'physician')
    )
  );

CREATE POLICY "Admin users can manage test suites"
  ON public.qa_twin_auto_test_suites FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles 
      WHERE user_roles.user_id = auth.uid() 
      AND user_roles.role IN ('super_user', 'superuser', 'org_admin', 'physician')
    )
  );

CREATE POLICY "Admin users can manage auto tests"
  ON public.qa_twin_auto_tests FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles 
      WHERE user_roles.user_id = auth.uid() 
      AND user_roles.role IN ('super_user', 'superuser', 'org_admin', 'physician')
    )
  );

CREATE POLICY "Admin users can manage test schedules"
  ON public.qa_twin_test_schedules FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles 
      WHERE user_roles.user_id = auth.uid() 
      AND user_roles.role IN ('super_user', 'superuser', 'org_admin', 'physician')
    )
  );

CREATE POLICY "Admin users can manage continuous runs"
  ON public.qa_twin_continuous_runs FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles 
      WHERE user_roles.user_id = auth.uid() 
      AND user_roles.role IN ('super_user', 'superuser', 'org_admin', 'physician')
    )
  );

CREATE POLICY "Admin users can manage automated issues"
  ON public.qa_twin_automated_issues FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles 
      WHERE user_roles.user_id = auth.uid() 
      AND user_roles.role IN ('super_user', 'superuser', 'org_admin', 'physician')
    )
  );

CREATE POLICY "Admin users can view health snapshots"
  ON public.qa_twin_health_snapshots FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles 
      WHERE user_roles.user_id = auth.uid() 
      AND user_roles.role IN ('super_user', 'superuser', 'org_admin', 'physician')
    )
  );

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_qa_twin_discovered_components_type ON public.qa_twin_discovered_components(type);
CREATE INDEX IF NOT EXISTS idx_qa_twin_discovered_components_active ON public.qa_twin_discovered_components(is_active);
CREATE INDEX IF NOT EXISTS idx_qa_twin_auto_test_suites_component ON public.qa_twin_auto_test_suites(component_id);
CREATE INDEX IF NOT EXISTS idx_qa_twin_auto_test_suites_schedule ON public.qa_twin_auto_test_suites(schedule_type);
CREATE INDEX IF NOT EXISTS idx_qa_twin_auto_tests_suite ON public.qa_twin_auto_tests(suite_id);
CREATE INDEX IF NOT EXISTS idx_qa_twin_test_schedules_next_run ON public.qa_twin_test_schedules(next_run_at);
CREATE INDEX IF NOT EXISTS idx_qa_twin_continuous_runs_status ON public.qa_twin_continuous_runs(status);
CREATE INDEX IF NOT EXISTS idx_qa_twin_continuous_runs_started ON public.qa_twin_continuous_runs(started_at);
CREATE INDEX IF NOT EXISTS idx_qa_twin_automated_issues_severity ON public.qa_twin_automated_issues(severity);
CREATE INDEX IF NOT EXISTS idx_qa_twin_automated_issues_status ON public.qa_twin_automated_issues(status);
CREATE INDEX IF NOT EXISTS idx_qa_twin_health_snapshots_date ON public.qa_twin_health_snapshots(snapshot_date);