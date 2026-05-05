-- Create senior_care_tasks table if it doesn't exist
CREATE TABLE IF NOT EXISTS senior_care_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  senior_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  task_type TEXT NOT NULL CHECK (task_type IN ('appointment', 'medication', 'activity', 'assessment')),
  title TEXT NOT NULL,
  description TEXT,
  scheduled_time TIMESTAMPTZ NOT NULL,
  completed BOOLEAN DEFAULT false,
  completed_at TIMESTAMPTZ,
  assigned_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS for senior_care_tasks
ALTER TABLE senior_care_tasks ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist and recreate
DROP POLICY IF EXISTS "Caregivers can view tasks for their patients" ON senior_care_tasks;
DROP POLICY IF EXISTS "Caregivers can insert tasks for their patients" ON senior_care_tasks;
DROP POLICY IF EXISTS "Caregivers can update tasks for their patients" ON senior_care_tasks;
DROP POLICY IF EXISTS "Caregivers can delete tasks for their patients" ON senior_care_tasks;

-- Policy: Caregivers can view tasks for their patients
CREATE POLICY "Caregivers can view tasks for their patients"
  ON senior_care_tasks FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM senior_consent_management
      WHERE senior_consent_management.senior_id = senior_care_tasks.senior_id
      AND senior_consent_management.caregiver_id = auth.uid()
      AND senior_consent_management.consent_status = 'approved'
    )
    OR auth.uid() = senior_id
  );

-- Policy: Caregivers can insert tasks for their patients
CREATE POLICY "Caregivers can insert tasks for their patients"
  ON senior_care_tasks FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM senior_consent_management
      WHERE senior_consent_management.senior_id = senior_care_tasks.senior_id
      AND senior_consent_management.caregiver_id = auth.uid()
      AND senior_consent_management.consent_status = 'approved'
    )
  );

-- Policy: Caregivers can update tasks for their patients
CREATE POLICY "Caregivers can update tasks for their patients"
  ON senior_care_tasks FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM senior_consent_management
      WHERE senior_consent_management.senior_id = senior_care_tasks.senior_id
      AND senior_consent_management.caregiver_id = auth.uid()
      AND senior_consent_management.consent_status = 'approved'
    )
  );

-- Policy: Caregivers can delete tasks for their patients
CREATE POLICY "Caregivers can delete tasks for their patients"
  ON senior_care_tasks FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM senior_consent_management
      WHERE senior_consent_management.senior_id = senior_care_tasks.senior_id
      AND senior_consent_management.caregiver_id = auth.uid()
      AND senior_consent_management.consent_status = 'approved'
    )
  );

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_care_tasks_senior_id ON senior_care_tasks(senior_id);
CREATE INDEX IF NOT EXISTS idx_care_tasks_scheduled_time ON senior_care_tasks(scheduled_time);
CREATE INDEX IF NOT EXISTS idx_care_tasks_completed ON senior_care_tasks(completed);