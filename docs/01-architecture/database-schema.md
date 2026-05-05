# Database Schema Documentation

## Overview

The Forecura platform uses PostgreSQL with 609 tables organized by functional module. All tables implement Row-Level Security (RLS) for multi-tenant data isolation.

---

## Schema Organization

### Table Categories

| Category | Table Count | Description |
|----------|-------------|-------------|
| User Management | ~20 | Profiles, roles, permissions |
| Clinical Data | ~80 | PHI, vitals, biomarkers |
| AI Analysis | ~100 | ML results, predictions |
| Audit & Compliance | ~30 | Logs, consent, tracking |
| Configuration | ~40 | Settings, thresholds |
| Integrations | ~25 | External service data |
| Workflows | ~50 | Agentic AI processes |

---

## Core Tables

### User & Organization

```sql
-- User profiles (linked to auth.users)
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id),
  full_name TEXT,
  email TEXT,
  phone TEXT,
  date_of_birth DATE,
  gender TEXT,
  avatar_url TEXT,
  organization_id UUID REFERENCES organizations(id),
  role TEXT DEFAULT 'patient',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Organizations (multi-tenant)
CREATE TABLE public.organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE,
  settings JSONB DEFAULT '{}',
  subscription_tier TEXT DEFAULT 'basic',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- User roles for RBAC
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id),
  role_name TEXT NOT NULL,
  organization_id UUID REFERENCES organizations(id),
  granted_by UUID REFERENCES profiles(id),
  granted_at TIMESTAMPTZ DEFAULT now()
);
```

### VitalFusion Data

```sql
-- VitalFusion scan results
CREATE TABLE public.vitalfusion_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id),
  timestamp TIMESTAMPTZ DEFAULT now(),
  
  -- Vital signs
  vitals JSONB, -- {heartRate, hrv, bloodPressure, spo2, respiratoryRate}
  
  -- Biomarkers
  biomarkers JSONB, -- {glucose, hba1c, cholesterol, hemoglobin, etc}
  
  -- Cognitive metrics
  cognitive JSONB, -- {attention, fatigue, mood, alertness}
  
  -- Composite scores
  composite_scores JSONB,
  
  -- Quality metrics
  signal_quality NUMERIC,
  confidence_score NUMERIC,
  
  -- Processing metadata
  scan_duration INTEGER,
  device_info JSONB,
  environment_score JSONB,
  
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ABSE stabilized readings
CREATE TABLE public.abse_stabilized_readings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  
  -- Raw values
  raw_blood_glucose NUMERIC,
  raw_hba1c NUMERIC,
  raw_hemoglobin NUMERIC,
  raw_cholesterol NUMERIC,
  
  -- Stabilized values
  stabilized_blood_glucose NUMERIC,
  stabilized_hba1c NUMERIC,
  stabilized_hemoglobin NUMERIC,
  stabilized_cholesterol NUMERIC,
  
  -- Correction factors
  environment_correction_factor NUMERIC,
  device_correction_factor NUMERIC,
  baseline_correction_factor NUMERIC,
  
  -- Quality scores
  stability_score NUMERIC,
  coherence_score NUMERIC,
  confidence_score NUMERIC,
  
  created_at TIMESTAMPTZ DEFAULT now()
);
```

### AI Analysis Results

```sql
-- ECG analyses
CREATE TABLE public.ai_ecg_analyses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id),
  ecg_type TEXT, -- '12-lead', 'rppg-derived', etc
  ecg_data JSONB,
  
  -- Analysis results
  heart_rate INTEGER,
  rhythm_classification TEXT,
  pr_interval NUMERIC,
  qrs_duration NUMERIC,
  qt_interval NUMERIC,
  anomalies JSONB,
  
  -- AI metadata
  ai_model TEXT,
  confidence_score NUMERIC,
  recommendations TEXT[],
  
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Dermatology analyses
CREATE TABLE public.ai_dermatology_analyses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id),
  image_url TEXT,
  body_location TEXT,
  
  -- Analysis results
  skin_condition TEXT,
  ai_diagnoses JSONB,
  confidence_score NUMERIC,
  
  -- AI metadata
  ai_model TEXT,
  feature_importance JSONB,
  
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Cognitive assessments
CREATE TABLE public.ai_cognitive_assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id),
  session_id TEXT,
  
  -- Composite scores
  cas_plus_plus NUMERIC, -- Cognitive Assessment Score
  domain_scores JSONB, -- {memory, attention, language, executive}
  
  -- Supporting data
  behavioral_vector JSONB,
  biomarker_vector JSONB,
  neuropsychiatry_vector JSONB,
  
  -- Clinician validation
  clinician_validated BOOLEAN DEFAULT false,
  clinician_notes TEXT,
  
  created_at TIMESTAMPTZ DEFAULT now()
);
```

### Clinical Records

```sql
-- Health vault entries
CREATE TABLE public.health_vault_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id),
  entry_type TEXT, -- 'vital', 'lab', 'medication', etc
  entry_date DATE,
  data JSONB,
  source TEXT, -- 'manual', 'vitalfusion', 'wearable', etc
  verified BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Wound management
CREATE TABLE public.wound_management_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id),
  wound_type TEXT,
  body_location TEXT,
  initial_size JSONB,
  current_size JSONB,
  healing_progress NUMERIC,
  images JSONB[],
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Medication tracking
CREATE TABLE public.medications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id),
  medication_name TEXT,
  dosage TEXT,
  frequency TEXT,
  start_date DATE,
  end_date DATE,
  prescriber_id UUID REFERENCES profiles(id),
  adherence_rate NUMERIC,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

### Consent & Audit

```sql
-- Consent records
CREATE TABLE public.consent_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id),
  consent_type TEXT, -- 'phi_storage', 'ai_analysis', 'data_sharing'
  consent_given BOOLEAN,
  consent_date TIMESTAMPTZ,
  ip_address TEXT,
  user_agent TEXT,
  expires_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Audit logs
CREATE TABLE public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID,
  action TEXT,
  resource_type TEXT,
  resource_id UUID,
  old_values JSONB,
  new_values JSONB,
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Security events
CREATE TABLE public.security_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type TEXT,
  severity TEXT, -- 'info', 'warning', 'critical'
  user_id UUID,
  details JSONB,
  resolved BOOLEAN DEFAULT false,
  resolved_by UUID,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

---

## Row-Level Security (RLS)

### Policy Patterns

#### User-Owned Data
```sql
-- Users can only access their own data
CREATE POLICY "Users can view own data"
ON public.vitalfusion_results
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own data"
ON public.vitalfusion_results
FOR INSERT
WITH CHECK (auth.uid() = user_id);
```

#### Organization-Scoped Data
```sql
-- Organization members can access org data
CREATE POLICY "Org members can view org data"
ON public.organization_settings
FOR SELECT
USING (
  organization_id IN (
    SELECT organization_id FROM profiles WHERE id = auth.uid()
  )
);
```

#### Role-Based Access
```sql
-- Physicians can view patient data in their org
CREATE POLICY "Physicians can view patients"
ON public.profiles
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM user_roles
    WHERE user_id = auth.uid()
    AND role_name IN ('physician', 'nurse', 'pa_admin')
    AND organization_id = profiles.organization_id
  )
);
```

#### Medical Team Access
```sql
-- Medical team members can access assigned patients
CREATE POLICY "Medical team access"
ON public.health_vault_entries
FOR SELECT
USING (
  user_id = auth.uid()
  OR EXISTS (
    SELECT 1 FROM medical_team_members
    WHERE patient_id = health_vault_entries.user_id
    AND provider_id = auth.uid()
    AND status = 'active'
  )
);
```

---

## Entity Relationships

### User-Centric Model

```
                    ┌─────────────────┐
                    │   auth.users    │
                    │   (Supabase)    │
                    └────────┬────────┘
                             │
                             ▼
                    ┌─────────────────┐
                    │    profiles     │
                    │                 │
                    └────────┬────────┘
                             │
         ┌───────────────────┼───────────────────┐
         │                   │                   │
         ▼                   ▼                   ▼
┌─────────────────┐ ┌─────────────────┐ ┌─────────────────┐
│  user_roles     │ │ consent_records │ │ organization    │
│                 │ │                 │ │ membership      │
└─────────────────┘ └─────────────────┘ └─────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────────────┐
│                    CLINICAL DATA                         │
├─────────────────┬─────────────────┬─────────────────────┤
│ vitalfusion_    │ health_vault_   │ ai_*_analyses       │
│ results         │ entries         │                     │
└─────────────────┴─────────────────┴─────────────────────┘
```

### AI Workflow Model

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│ agentic_ai_     │────▶│ agentic_agent_  │────▶│ agentic_        │
│ workflows       │     │ results         │     │ workflow_steps  │
└─────────────────┘     └─────────────────┘     └─────────────────┘
         │
         │
         ▼
┌─────────────────────────────────────────────────────────┐
│              SPECIALIZED AI RESULTS                      │
├─────────────────┬─────────────────┬─────────────────────┤
│ agentic_ecg_    │ agentic_        │ agentic_symptom_    │
│ results         │ dermatology_    │ results             │
│                 │ results         │                     │
└─────────────────┴─────────────────┴─────────────────────┘
```

---

## Indexes

### Performance Indexes
```sql
-- User-based lookups (most common pattern)
CREATE INDEX idx_vitalfusion_user_id ON vitalfusion_results(user_id);
CREATE INDEX idx_vitalfusion_timestamp ON vitalfusion_results(timestamp DESC);

-- Organization-based lookups
CREATE INDEX idx_profiles_org ON profiles(organization_id);

-- Composite indexes for common queries
CREATE INDEX idx_health_vault_user_date 
ON health_vault_entries(user_id, entry_date DESC);

-- JSONB indexes for biomarker queries
CREATE INDEX idx_vitalfusion_biomarkers 
ON vitalfusion_results USING gin(biomarkers);
```

---

## Database Functions

### Utility Functions
```sql
-- Update timestamp trigger
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply to tables
CREATE TRIGGER update_profiles_updated_at
BEFORE UPDATE ON profiles
FOR EACH ROW EXECUTE FUNCTION update_updated_at();
```

### Business Logic Functions
```sql
-- Get user's latest VitalFusion result
CREATE OR REPLACE FUNCTION get_latest_vitalfusion(p_user_id UUID)
RETURNS vitalfusion_results AS $$
BEGIN
  RETURN (
    SELECT * FROM vitalfusion_results
    WHERE user_id = p_user_id
    ORDER BY timestamp DESC
    LIMIT 1
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

---

## Data Retention

### Retention Policies
| Data Type | Retention Period | Action |
|-----------|------------------|--------|
| Audit logs | 7 years | Archive to cold storage |
| Session logs | 90 days | Delete |
| Temp scan data | 24 hours | Delete |
| Clinical data | Indefinite | Per consent |
| AI results | 5 years | Archive |

### Cleanup Functions
```sql
-- Scheduled cleanup of expired sessions
CREATE OR REPLACE FUNCTION cleanup_expired_sessions()
RETURNS void AS $$
BEGIN
  DELETE FROM sessions WHERE expires_at < now();
END;
$$ LANGUAGE plpgsql;
```

---

## Migration Strategy

### Migration Files Location
```
supabase/migrations/
├── 20240101000000_initial_schema.sql
├── 20240115000000_add_vitalfusion.sql
├── 20240201000000_add_abse_tables.sql
└── ...
```

### Migration Best Practices
1. Always include rollback statements
2. Test migrations on staging first
3. Use transactions for multi-statement changes
4. Document breaking changes

---

## Related Documentation

- [System Architecture](./system-architecture.md)
- [Security Architecture](./security-architecture.md)
- [API Reference](../10-api-reference/)
