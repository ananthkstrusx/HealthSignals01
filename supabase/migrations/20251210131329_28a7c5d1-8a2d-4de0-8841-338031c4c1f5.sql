
-- =====================================================
-- FORECURA MONITORING MODULE - COMPLETE SCHEMA
-- With US Pharmacopeia Medications & ICD-10 Codes
-- =====================================================

-- 1. US Pharmacopeia Standard Medications Table
CREATE TABLE monitoring_usp_medications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ndc_code TEXT UNIQUE, -- National Drug Code
  generic_name TEXT NOT NULL,
  brand_name TEXT,
  drug_class TEXT NOT NULL,
  therapeutic_category TEXT,
  route TEXT NOT NULL, -- PO, IV, IM, SC, topical, etc.
  dosage_form TEXT NOT NULL, -- tablet, capsule, injection, etc.
  strength TEXT NOT NULL, -- e.g., "25 mg", "10 mg/mL"
  strength_unit TEXT NOT NULL, -- mg, mcg, mL, etc.
  typical_dose_adult TEXT,
  typical_dose_pediatric TEXT,
  max_daily_dose TEXT,
  frequency_options JSONB DEFAULT '["once daily", "twice daily", "three times daily", "four times daily", "every 4 hours", "every 6 hours", "every 8 hours", "every 12 hours", "as needed"]',
  contraindications JSONB DEFAULT '[]',
  interactions JSONB DEFAULT '[]',
  pregnancy_category TEXT, -- A, B, C, D, X
  controlled_substance_schedule TEXT, -- I, II, III, IV, V, or null
  requires_double_sign BOOLEAN DEFAULT FALSE,
  is_high_alert BOOLEAN DEFAULT FALSE,
  storage_requirements TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. ICD-10 Diagnosis Codes Table
CREATE TABLE monitoring_icd10_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL, -- Chapter/Category
  subcategory TEXT,
  is_billable BOOLEAN DEFAULT TRUE,
  includes_notes TEXT,
  excludes1_notes TEXT,
  excludes2_notes TEXT,
  code_first_notes TEXT,
  use_additional_notes TEXT,
  severity_level TEXT, -- mild, moderate, severe
  body_system TEXT,
  is_chronic BOOLEAN DEFAULT FALSE,
  is_acute BOOLEAN DEFAULT FALSE,
  typical_los_days INTEGER, -- Typical length of stay
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Standard Device Catalog (Enhanced)
CREATE TABLE monitoring_standard_devices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  manufacturer TEXT NOT NULL,
  model TEXT NOT NULL,
  device_type TEXT NOT NULL,
  device_category TEXT, -- vital_monitor, glucose_meter, pulse_ox, etc.
  supported_parameters JSONB DEFAULT '[]',
  connectivity_options JSONB DEFAULT '[]',
  fhir_device_type TEXT,
  is_portable BOOLEAN DEFAULT FALSE,
  is_wearable BOOLEAN DEFAULT FALSE,
  requires_calibration BOOLEAN DEFAULT FALSE,
  calibration_frequency_days INTEGER,
  fda_clearance TEXT,
  typical_accuracy TEXT,
  battery_type TEXT,
  wireless_protocols JSONB DEFAULT '[]',
  image_url TEXT,
  documentation_url TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. LOINC Parameter Reference (Enhanced)
CREATE TABLE monitoring_loinc_parameters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  loinc_code TEXT UNIQUE NOT NULL,
  display_name TEXT NOT NULL,
  short_name TEXT,
  unit TEXT NOT NULL,
  ucum_unit TEXT, -- UCUM standard unit
  category TEXT,
  specimen_type TEXT, -- blood, urine, etc.
  method_type TEXT,
  min_normal NUMERIC,
  max_normal NUMERIC,
  critical_low NUMERIC,
  critical_high NUMERIC,
  panic_low NUMERIC,
  panic_high NUMERIC,
  monitoring_frequency_inpatient TEXT,
  monitoring_frequency_outpatient TEXT,
  decimal_precision INTEGER DEFAULT 1,
  is_calculated BOOLEAN DEFAULT FALSE,
  calculation_formula TEXT,
  related_codes JSONB DEFAULT '[]',
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Patient Admissions (Mode-aware)
CREATE TABLE monitoring_patient_admissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL,
  organization_id UUID,
  
  -- Mode
  admission_type TEXT NOT NULL DEFAULT 'inpatient',
  
  -- Inpatient fields
  bed_number TEXT,
  room_number TEXT,
  ward TEXT,
  unit_type TEXT, -- ICU, CCU, general, step-down
  
  -- Outpatient fields
  clinic_name TEXT,
  exam_room TEXT,
  appointment_time TIMESTAMPTZ,
  visit_reason TEXT,
  visit_type TEXT, -- routine, follow-up, urgent, procedure
  
  -- Clinical info
  admission_date TIMESTAMPTZ DEFAULT NOW(),
  admitting_diagnosis_code TEXT REFERENCES monitoring_icd10_codes(code),
  admitting_diagnosis_text TEXT,
  secondary_diagnoses JSONB DEFAULT '[]',
  chief_complaint TEXT,
  
  -- Allergies
  allergies JSONB DEFAULT '[]',
  
  -- Status
  acuity_level TEXT, -- 1-5 or critical, serious, fair, good
  code_status TEXT DEFAULT 'full', -- full, DNR, DNI, comfort
  isolation_type TEXT,
  fall_risk_level TEXT,
  
  -- Discharge
  expected_discharge TIMESTAMPTZ,
  actual_discharge TIMESTAMPTZ,
  discharge_disposition TEXT,
  discharge_diagnosis_code TEXT,
  
  is_active BOOLEAN DEFAULT TRUE,
  notes TEXT,
  created_by UUID,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Patient-Device Assignments
CREATE TABLE monitoring_patient_devices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_admission_id UUID NOT NULL REFERENCES monitoring_patient_admissions(id) ON DELETE CASCADE,
  device_id UUID NOT NULL,
  assignment_type TEXT NOT NULL DEFAULT 'dedicated',
  assigned_at TIMESTAMPTZ DEFAULT NOW(),
  assigned_by UUID,
  unassigned_at TIMESTAMPTZ,
  unassigned_by UUID,
  notes TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Duty/Staff Assignments
CREATE TABLE monitoring_duty_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_admission_id UUID REFERENCES monitoring_patient_admissions(id) ON DELETE CASCADE,
  ward TEXT,
  clinic_name TEXT,
  staff_id UUID NOT NULL,
  role_type TEXT NOT NULL,
  assignment_type TEXT NOT NULL DEFAULT 'shift',
  shift_start TIMESTAMPTZ NOT NULL,
  shift_end TIMESTAMPTZ NOT NULL,
  is_primary BOOLEAN DEFAULT FALSE,
  notes TEXT,
  created_by UUID,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. Patient Actions (Action Tracking)
CREATE TABLE monitoring_patient_actions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_admission_id UUID NOT NULL REFERENCES monitoring_patient_admissions(id) ON DELETE CASCADE,
  action_type TEXT NOT NULL,
  action_category TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  priority TEXT DEFAULT 'normal',
  status TEXT DEFAULT 'completed',
  
  -- Timing
  scheduled_time TIMESTAMPTZ,
  completed_time TIMESTAMPTZ DEFAULT NOW(),
  
  -- Actors
  performed_by UUID,
  verified_by UUID,
  
  -- Medication specific
  medication_id UUID REFERENCES monitoring_usp_medications(id),
  medication_dose TEXT,
  medication_route TEXT,
  
  -- Related data
  related_reading_id UUID,
  related_alert_id UUID,
  related_task_id UUID,
  
  -- Notes & attachments
  notes TEXT,
  attachments JSONB DEFAULT '[]',
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. Care Tasks (Workflow)
CREATE TABLE monitoring_care_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_admission_id UUID NOT NULL REFERENCES monitoring_patient_admissions(id) ON DELETE CASCADE,
  task_type TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  priority TEXT DEFAULT 'normal',
  status TEXT DEFAULT 'pending',
  
  -- Assignment
  assigned_to UUID,
  assigned_role TEXT,
  
  -- Timing
  due_time TIMESTAMPTZ NOT NULL,
  completed_time TIMESTAMPTZ,
  completed_by UUID,
  
  -- Recurrence
  is_recurring BOOLEAN DEFAULT FALSE,
  recurrence_rule TEXT,
  parent_task_id UUID,
  
  -- Medication specific
  medication_id UUID REFERENCES monitoring_usp_medications(id),
  medication_dose TEXT,
  
  -- Escalation
  escalation_minutes INTEGER,
  escalated_at TIMESTAMPTZ,
  escalated_to UUID,
  
  notes TEXT,
  created_by UUID,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 10. Clinical Notes
CREATE TABLE monitoring_clinical_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_admission_id UUID NOT NULL REFERENCES monitoring_patient_admissions(id) ON DELETE CASCADE,
  note_type TEXT NOT NULL,
  title TEXT,
  content TEXT NOT NULL,
  priority TEXT DEFAULT 'normal',
  
  -- Author
  author_id UUID NOT NULL,
  author_role TEXT,
  
  -- Flags
  is_pinned BOOLEAN DEFAULT FALSE,
  is_confidential BOOLEAN DEFAULT FALSE,
  requires_cosign BOOLEAN DEFAULT FALSE,
  cosigned_by UUID,
  cosigned_at TIMESTAMPTZ,
  
  -- Related
  related_action_id UUID REFERENCES monitoring_patient_actions(id),
  related_task_id UUID REFERENCES monitoring_care_tasks(id),
  related_diagnosis_code TEXT,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 11. Medication Orders
CREATE TABLE monitoring_medication_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_admission_id UUID NOT NULL REFERENCES monitoring_patient_admissions(id) ON DELETE CASCADE,
  medication_id UUID NOT NULL REFERENCES monitoring_usp_medications(id),
  
  -- Order details
  order_type TEXT NOT NULL DEFAULT 'scheduled', -- scheduled, PRN, one-time, continuous
  dose TEXT NOT NULL,
  dose_unit TEXT NOT NULL,
  route TEXT NOT NULL,
  frequency TEXT NOT NULL,
  duration_days INTEGER,
  
  -- Timing
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ,
  
  -- PRN specific
  prn_reason TEXT,
  max_prn_doses_per_day INTEGER,
  
  -- Ordering
  ordered_by UUID NOT NULL,
  ordered_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Verification
  verified_by UUID,
  verified_at TIMESTAMPTZ,
  
  -- Status
  status TEXT DEFAULT 'active', -- active, held, discontinued, completed
  discontinued_by UUID,
  discontinued_at TIMESTAMPTZ,
  discontinue_reason TEXT,
  
  -- Clinical
  indication TEXT,
  diagnosis_code TEXT,
  special_instructions TEXT,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 12. Medication Administrations (MAR)
CREATE TABLE monitoring_medication_administrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES monitoring_medication_orders(id),
  patient_admission_id UUID NOT NULL REFERENCES monitoring_patient_admissions(id),
  medication_id UUID NOT NULL REFERENCES monitoring_usp_medications(id),
  
  -- Administration details
  scheduled_time TIMESTAMPTZ NOT NULL,
  administered_time TIMESTAMPTZ,
  administered_dose TEXT,
  administered_route TEXT,
  
  -- Status
  status TEXT DEFAULT 'scheduled', -- scheduled, given, held, refused, not_given
  hold_reason TEXT,
  refusal_reason TEXT,
  not_given_reason TEXT,
  
  -- Staff
  administered_by UUID,
  witnessed_by UUID, -- For controlled substances
  
  -- Patient response
  patient_response TEXT,
  adverse_reaction BOOLEAN DEFAULT FALSE,
  reaction_details TEXT,
  
  -- Site (for injections)
  administration_site TEXT,
  
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS on all tables
ALTER TABLE monitoring_usp_medications ENABLE ROW LEVEL SECURITY;
ALTER TABLE monitoring_icd10_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE monitoring_standard_devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE monitoring_loinc_parameters ENABLE ROW LEVEL SECURITY;
ALTER TABLE monitoring_patient_admissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE monitoring_patient_devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE monitoring_duty_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE monitoring_patient_actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE monitoring_care_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE monitoring_clinical_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE monitoring_medication_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE monitoring_medication_administrations ENABLE ROW LEVEL SECURITY;

-- RLS Policies for reference tables (read-only for authenticated)
CREATE POLICY "Reference tables readable by authenticated users" ON monitoring_usp_medications FOR SELECT TO authenticated USING (true);
CREATE POLICY "Reference tables readable by authenticated users" ON monitoring_icd10_codes FOR SELECT TO authenticated USING (true);
CREATE POLICY "Reference tables readable by authenticated users" ON monitoring_standard_devices FOR SELECT TO authenticated USING (true);
CREATE POLICY "Reference tables readable by authenticated users" ON monitoring_loinc_parameters FOR SELECT TO authenticated USING (true);

-- RLS Policies for clinical tables
CREATE POLICY "Patient admissions viewable by authenticated" ON monitoring_patient_admissions FOR SELECT TO authenticated USING (true);
CREATE POLICY "Patient admissions manageable by authenticated" ON monitoring_patient_admissions FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Patient devices viewable by authenticated" ON monitoring_patient_devices FOR SELECT TO authenticated USING (true);
CREATE POLICY "Patient devices manageable by authenticated" ON monitoring_patient_devices FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Duty assignments viewable by authenticated" ON monitoring_duty_assignments FOR SELECT TO authenticated USING (true);
CREATE POLICY "Duty assignments manageable by authenticated" ON monitoring_duty_assignments FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Patient actions viewable by authenticated" ON monitoring_patient_actions FOR SELECT TO authenticated USING (true);
CREATE POLICY "Patient actions manageable by authenticated" ON monitoring_patient_actions FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Care tasks viewable by authenticated" ON monitoring_care_tasks FOR SELECT TO authenticated USING (true);
CREATE POLICY "Care tasks manageable by authenticated" ON monitoring_care_tasks FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Clinical notes viewable by authenticated" ON monitoring_clinical_notes FOR SELECT TO authenticated USING (true);
CREATE POLICY "Clinical notes manageable by authenticated" ON monitoring_clinical_notes FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Medication orders viewable by authenticated" ON monitoring_medication_orders FOR SELECT TO authenticated USING (true);
CREATE POLICY "Medication orders manageable by authenticated" ON monitoring_medication_orders FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Medication administrations viewable by authenticated" ON monitoring_medication_administrations FOR SELECT TO authenticated USING (true);
CREATE POLICY "Medication administrations manageable by authenticated" ON monitoring_medication_administrations FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Indexes for performance
CREATE INDEX idx_usp_medications_generic ON monitoring_usp_medications(generic_name);
CREATE INDEX idx_usp_medications_class ON monitoring_usp_medications(drug_class);
CREATE INDEX idx_icd10_code ON monitoring_icd10_codes(code);
CREATE INDEX idx_icd10_category ON monitoring_icd10_codes(category);
CREATE INDEX idx_icd10_body_system ON monitoring_icd10_codes(body_system);
CREATE INDEX idx_patient_admissions_patient ON monitoring_patient_admissions(patient_id);
CREATE INDEX idx_patient_admissions_type ON monitoring_patient_admissions(admission_type);
CREATE INDEX idx_patient_admissions_active ON monitoring_patient_admissions(is_active);
CREATE INDEX idx_care_tasks_admission ON monitoring_care_tasks(patient_admission_id);
CREATE INDEX idx_care_tasks_status ON monitoring_care_tasks(status);
CREATE INDEX idx_care_tasks_due ON monitoring_care_tasks(due_time);
CREATE INDEX idx_patient_actions_admission ON monitoring_patient_actions(patient_admission_id);
CREATE INDEX idx_clinical_notes_admission ON monitoring_clinical_notes(patient_admission_id);
CREATE INDEX idx_med_orders_admission ON monitoring_medication_orders(patient_admission_id);
CREATE INDEX idx_med_admin_order ON monitoring_medication_administrations(order_id);
CREATE INDEX idx_med_admin_scheduled ON monitoring_medication_administrations(scheduled_time);

-- =====================================================
-- SEED DATA: US Pharmacopeia Medications (Common)
-- =====================================================
INSERT INTO monitoring_usp_medications (ndc_code, generic_name, brand_name, drug_class, therapeutic_category, route, dosage_form, strength, strength_unit, typical_dose_adult, max_daily_dose, pregnancy_category, is_high_alert, requires_double_sign) VALUES
-- Cardiovascular
('00093-0311-01', 'Metoprolol Tartrate', 'Lopressor', 'Beta Blocker', 'Cardiovascular', 'PO', 'tablet', '25', 'mg', '25-100mg twice daily', '400mg', 'C', false, false),
('00093-0312-01', 'Metoprolol Tartrate', 'Lopressor', 'Beta Blocker', 'Cardiovascular', 'PO', 'tablet', '50', 'mg', '25-100mg twice daily', '400mg', 'C', false, false),
('00093-0313-01', 'Metoprolol Tartrate', 'Lopressor', 'Beta Blocker', 'Cardiovascular', 'PO', 'tablet', '100', 'mg', '25-100mg twice daily', '400mg', 'C', false, false),
('00378-0001-01', 'Lisinopril', 'Prinivil', 'ACE Inhibitor', 'Cardiovascular', 'PO', 'tablet', '5', 'mg', '5-40mg once daily', '80mg', 'D', false, false),
('00378-0002-01', 'Lisinopril', 'Prinivil', 'ACE Inhibitor', 'Cardiovascular', 'PO', 'tablet', '10', 'mg', '5-40mg once daily', '80mg', 'D', false, false),
('00378-0003-01', 'Lisinopril', 'Prinivil', 'ACE Inhibitor', 'Cardiovascular', 'PO', 'tablet', '20', 'mg', '5-40mg once daily', '80mg', 'D', false, false),
('00378-0004-01', 'Lisinopril', 'Prinivil', 'ACE Inhibitor', 'Cardiovascular', 'PO', 'tablet', '40', 'mg', '5-40mg once daily', '80mg', 'D', false, false),
('00074-3289-01', 'Amlodipine', 'Norvasc', 'Calcium Channel Blocker', 'Cardiovascular', 'PO', 'tablet', '5', 'mg', '5-10mg once daily', '10mg', 'C', false, false),
('00074-3290-01', 'Amlodipine', 'Norvasc', 'Calcium Channel Blocker', 'Cardiovascular', 'PO', 'tablet', '10', 'mg', '5-10mg once daily', '10mg', 'C', false, false),
('00003-0894-01', 'Atorvastatin', 'Lipitor', 'Statin', 'Cardiovascular', 'PO', 'tablet', '10', 'mg', '10-80mg once daily', '80mg', 'X', false, false),
('00003-0895-01', 'Atorvastatin', 'Lipitor', 'Statin', 'Cardiovascular', 'PO', 'tablet', '20', 'mg', '10-80mg once daily', '80mg', 'X', false, false),
('00003-0896-01', 'Atorvastatin', 'Lipitor', 'Statin', 'Cardiovascular', 'PO', 'tablet', '40', 'mg', '10-80mg once daily', '80mg', 'X', false, false),
('00006-0749-01', 'Losartan', 'Cozaar', 'ARB', 'Cardiovascular', 'PO', 'tablet', '25', 'mg', '25-100mg once daily', '100mg', 'D', false, false),
('00006-0750-01', 'Losartan', 'Cozaar', 'ARB', 'Cardiovascular', 'PO', 'tablet', '50', 'mg', '25-100mg once daily', '100mg', 'D', false, false),
('00006-0751-01', 'Losartan', 'Cozaar', 'ARB', 'Cardiovascular', 'PO', 'tablet', '100', 'mg', '25-100mg once daily', '100mg', 'D', false, false),
('00173-0519-01', 'Furosemide', 'Lasix', 'Loop Diuretic', 'Cardiovascular', 'PO', 'tablet', '20', 'mg', '20-80mg once or twice daily', '600mg', 'C', false, false),
('00173-0520-01', 'Furosemide', 'Lasix', 'Loop Diuretic', 'Cardiovascular', 'PO', 'tablet', '40', 'mg', '20-80mg once or twice daily', '600mg', 'C', false, false),
('00173-0521-01', 'Furosemide', 'Lasix', 'Loop Diuretic', 'Cardiovascular', 'IV', 'injection', '10', 'mg/mL', '20-40mg IV', '600mg', 'C', true, false),
('00310-0155-01', 'Aspirin', 'Bayer', 'NSAID/Antiplatelet', 'Cardiovascular', 'PO', 'tablet', '81', 'mg', '81-325mg once daily', '4000mg', 'D', false, false),
('00310-0156-01', 'Aspirin', 'Bayer', 'NSAID/Antiplatelet', 'Cardiovascular', 'PO', 'tablet', '325', 'mg', '81-325mg once daily', '4000mg', 'D', false, false),
('63323-0262-01', 'Clopidogrel', 'Plavix', 'Antiplatelet', 'Cardiovascular', 'PO', 'tablet', '75', 'mg', '75mg once daily', '75mg', 'B', false, false),
('00087-2790-01', 'Warfarin', 'Coumadin', 'Anticoagulant', 'Cardiovascular', 'PO', 'tablet', '5', 'mg', 'Per INR', 'Per INR', 'X', true, false),

-- Diabetes
('00002-1433-01', 'Metformin', 'Glucophage', 'Biguanide', 'Diabetes', 'PO', 'tablet', '500', 'mg', '500-1000mg twice daily', '2550mg', 'B', false, false),
('00002-1434-01', 'Metformin', 'Glucophage', 'Biguanide', 'Diabetes', 'PO', 'tablet', '850', 'mg', '500-1000mg twice daily', '2550mg', 'B', false, false),
('00002-1435-01', 'Metformin', 'Glucophage', 'Biguanide', 'Diabetes', 'PO', 'tablet', '1000', 'mg', '500-1000mg twice daily', '2550mg', 'B', false, false),
('00002-7510-01', 'Glipizide', 'Glucotrol', 'Sulfonylurea', 'Diabetes', 'PO', 'tablet', '5', 'mg', '5-10mg once or twice daily', '40mg', 'C', false, false),
('00002-7511-01', 'Glipizide', 'Glucotrol', 'Sulfonylurea', 'Diabetes', 'PO', 'tablet', '10', 'mg', '5-10mg once or twice daily', '40mg', 'C', false, false),
('00169-1833-11', 'Insulin Lispro', 'Humalog', 'Rapid-Acting Insulin', 'Diabetes', 'SC', 'injection', '100', 'units/mL', 'Per sliding scale', 'Per protocol', 'B', true, true),
('00169-7501-11', 'Insulin Glargine', 'Lantus', 'Long-Acting Insulin', 'Diabetes', 'SC', 'injection', '100', 'units/mL', '10-80 units once daily', 'Per protocol', 'C', true, true),
('00002-8215-01', 'Regular Insulin', 'Humulin R', 'Short-Acting Insulin', 'Diabetes', 'SC/IV', 'injection', '100', 'units/mL', 'Per sliding scale', 'Per protocol', 'B', true, true),

-- Pain Management
('00591-0385-01', 'Acetaminophen', 'Tylenol', 'Analgesic', 'Pain', 'PO', 'tablet', '325', 'mg', '325-1000mg every 4-6 hours', '4000mg', 'B', false, false),
('00591-0386-01', 'Acetaminophen', 'Tylenol', 'Analgesic', 'Pain', 'PO', 'tablet', '500', 'mg', '325-1000mg every 4-6 hours', '4000mg', 'B', false, false),
('00591-0388-01', 'Acetaminophen', 'Tylenol', 'Analgesic', 'Pain', 'IV', 'injection', '10', 'mg/mL', '650-1000mg every 4-6 hours', '4000mg', 'B', false, false),
('00591-2167-01', 'Ibuprofen', 'Advil', 'NSAID', 'Pain', 'PO', 'tablet', '200', 'mg', '200-800mg every 4-6 hours', '3200mg', 'C', false, false),
('00591-2168-01', 'Ibuprofen', 'Advil', 'NSAID', 'Pain', 'PO', 'tablet', '400', 'mg', '200-800mg every 4-6 hours', '3200mg', 'C', false, false),
('00591-2169-01', 'Ibuprofen', 'Advil', 'NSAID', 'Pain', 'PO', 'tablet', '600', 'mg', '200-800mg every 4-6 hours', '3200mg', 'C', false, false),
('00406-0512-01', 'Morphine Sulfate', 'MS Contin', 'Opioid', 'Pain', 'PO', 'tablet', '15', 'mg', '15-30mg every 4 hours', 'Per protocol', 'C', true, true),
('00406-0513-01', 'Morphine Sulfate', 'MS Contin', 'Opioid', 'Pain', 'IV', 'injection', '4', 'mg/mL', '2-4mg every 2-4 hours', 'Per protocol', 'C', true, true),
('00591-3546-01', 'Hydrocodone/APAP', 'Vicodin', 'Opioid Combination', 'Pain', 'PO', 'tablet', '5/325', 'mg', '1-2 tablets every 4-6 hours', '8 tablets', 'C', true, false),
('00591-0777-01', 'Oxycodone', 'OxyContin', 'Opioid', 'Pain', 'PO', 'tablet', '5', 'mg', '5-15mg every 4-6 hours', 'Per protocol', 'B', true, true),
('00591-0778-01', 'Oxycodone', 'OxyContin', 'Opioid', 'Pain', 'PO', 'tablet', '10', 'mg', '5-15mg every 4-6 hours', 'Per protocol', 'B', true, true),
('63481-0623-01', 'Fentanyl', 'Sublimaze', 'Opioid', 'Pain', 'IV', 'injection', '50', 'mcg/mL', '25-100mcg', 'Per protocol', 'C', true, true),
('00409-1276-01', 'Tramadol', 'Ultram', 'Opioid-like', 'Pain', 'PO', 'tablet', '50', 'mg', '50-100mg every 4-6 hours', '400mg', 'C', false, false),

-- Antibiotics
('00093-2264-01', 'Amoxicillin', 'Amoxil', 'Penicillin', 'Antibiotic', 'PO', 'capsule', '500', 'mg', '500mg every 8 hours', '3000mg', 'B', false, false),
('00093-2265-01', 'Amoxicillin', 'Amoxil', 'Penicillin', 'Antibiotic', 'PO', 'capsule', '250', 'mg', '250-500mg every 8 hours', '3000mg', 'B', false, false),
('00074-3006-01', 'Azithromycin', 'Zithromax', 'Macrolide', 'Antibiotic', 'PO', 'tablet', '250', 'mg', '500mg day 1, 250mg days 2-5', '500mg', 'B', false, false),
('00074-3007-01', 'Azithromycin', 'Zithromax', 'Macrolide', 'Antibiotic', 'PO', 'tablet', '500', 'mg', '500mg day 1, 250mg days 2-5', '500mg', 'B', false, false),
('00093-0088-01', 'Ciprofloxacin', 'Cipro', 'Fluoroquinolone', 'Antibiotic', 'PO', 'tablet', '250', 'mg', '250-750mg every 12 hours', '1500mg', 'C', false, false),
('00093-0089-01', 'Ciprofloxacin', 'Cipro', 'Fluoroquinolone', 'Antibiotic', 'PO', 'tablet', '500', 'mg', '250-750mg every 12 hours', '1500mg', 'C', false, false),
('00093-0090-01', 'Ciprofloxacin', 'Cipro', 'Fluoroquinolone', 'Antibiotic', 'IV', 'injection', '10', 'mg/mL', '200-400mg every 12 hours', '800mg', 'C', false, false),
('00409-4587-01', 'Ceftriaxone', 'Rocephin', 'Cephalosporin', 'Antibiotic', 'IV/IM', 'injection', '1', 'g', '1-2g every 24 hours', '4g', 'B', false, false),
('00409-4588-01', 'Ceftriaxone', 'Rocephin', 'Cephalosporin', 'Antibiotic', 'IV/IM', 'injection', '2', 'g', '1-2g every 24 hours', '4g', 'B', false, false),
('00409-1177-01', 'Vancomycin', 'Vancocin', 'Glycopeptide', 'Antibiotic', 'IV', 'injection', '500', 'mg', '15-20mg/kg every 8-12 hours', 'Per levels', 'C', true, false),
('00093-0752-01', 'Levofloxacin', 'Levaquin', 'Fluoroquinolone', 'Antibiotic', 'PO', 'tablet', '500', 'mg', '500-750mg once daily', '750mg', 'C', false, false),
('00093-0753-01', 'Levofloxacin', 'Levaquin', 'Fluoroquinolone', 'Antibiotic', 'PO', 'tablet', '750', 'mg', '500-750mg once daily', '750mg', 'C', false, false),

-- GI Medications
('00186-0041-01', 'Omeprazole', 'Prilosec', 'PPI', 'Gastrointestinal', 'PO', 'capsule', '20', 'mg', '20-40mg once daily', '40mg', 'C', false, false),
('00186-0042-01', 'Omeprazole', 'Prilosec', 'PPI', 'Gastrointestinal', 'PO', 'capsule', '40', 'mg', '20-40mg once daily', '40mg', 'C', false, false),
('00186-5040-01', 'Pantoprazole', 'Protonix', 'PPI', 'Gastrointestinal', 'PO', 'tablet', '40', 'mg', '40mg once daily', '40mg', 'B', false, false),
('00186-5041-01', 'Pantoprazole', 'Protonix', 'PPI', 'Gastrointestinal', 'IV', 'injection', '40', 'mg', '40mg once daily', '80mg', 'B', false, false),
('00054-0172-01', 'Ondansetron', 'Zofran', 'Antiemetic', 'Gastrointestinal', 'PO', 'tablet', '4', 'mg', '4-8mg every 8 hours', '24mg', 'B', false, false),
('00054-0173-01', 'Ondansetron', 'Zofran', 'Antiemetic', 'Gastrointestinal', 'PO', 'tablet', '8', 'mg', '4-8mg every 8 hours', '24mg', 'B', false, false),
('00054-0174-01', 'Ondansetron', 'Zofran', 'Antiemetic', 'Gastrointestinal', 'IV', 'injection', '2', 'mg/mL', '4mg every 8 hours', '24mg', 'B', false, false),
('00054-4299-01', 'Metoclopramide', 'Reglan', 'Prokinetic', 'Gastrointestinal', 'PO', 'tablet', '10', 'mg', '10mg four times daily', '40mg', 'B', false, false),

-- Respiratory
('00173-0682-01', 'Albuterol', 'Ventolin', 'Beta-2 Agonist', 'Respiratory', 'INH', 'MDI', '90', 'mcg/puff', '1-2 puffs every 4-6 hours', '12 puffs', 'C', false, false),
('00173-0683-01', 'Albuterol', 'Ventolin', 'Beta-2 Agonist', 'Respiratory', 'NEB', 'solution', '2.5', 'mg/3mL', '2.5mg every 4-6 hours', '30mg', 'C', false, false),
('00173-0392-01', 'Ipratropium', 'Atrovent', 'Anticholinergic', 'Respiratory', 'INH', 'MDI', '17', 'mcg/puff', '2 puffs four times daily', '12 puffs', 'B', false, false),
('00310-0100-01', 'Fluticasone', 'Flovent', 'Corticosteroid', 'Respiratory', 'INH', 'MDI', '110', 'mcg/puff', '1-2 puffs twice daily', '880mcg', 'C', false, false),
('00310-0101-01', 'Fluticasone', 'Flovent', 'Corticosteroid', 'Respiratory', 'INH', 'MDI', '220', 'mcg/puff', '1-2 puffs twice daily', '880mcg', 'C', false, false),
('00009-0347-01', 'Prednisone', 'Deltasone', 'Corticosteroid', 'Respiratory', 'PO', 'tablet', '5', 'mg', '5-60mg daily', '80mg', 'C', false, false),
('00009-0348-01', 'Prednisone', 'Deltasone', 'Corticosteroid', 'Respiratory', 'PO', 'tablet', '10', 'mg', '5-60mg daily', '80mg', 'C', false, false),
('00009-0349-01', 'Prednisone', 'Deltasone', 'Corticosteroid', 'Respiratory', 'PO', 'tablet', '20', 'mg', '5-60mg daily', '80mg', 'C', false, false),

-- Psychiatric/Neurologic
('00002-4210-01', 'Sertraline', 'Zoloft', 'SSRI', 'Psychiatric', 'PO', 'tablet', '50', 'mg', '50-200mg once daily', '200mg', 'C', false, false),
('00002-4211-01', 'Sertraline', 'Zoloft', 'SSRI', 'Psychiatric', 'PO', 'tablet', '100', 'mg', '50-200mg once daily', '200mg', 'C', false, false),
('00069-2610-01', 'Escitalopram', 'Lexapro', 'SSRI', 'Psychiatric', 'PO', 'tablet', '10', 'mg', '10-20mg once daily', '20mg', 'C', false, false),
('00069-2611-01', 'Escitalopram', 'Lexapro', 'SSRI', 'Psychiatric', 'PO', 'tablet', '20', 'mg', '10-20mg once daily', '20mg', 'C', false, false),
('00093-5243-01', 'Trazodone', 'Desyrel', 'SARI', 'Psychiatric', 'PO', 'tablet', '50', 'mg', '50-150mg at bedtime', '400mg', 'C', false, false),
('00093-5244-01', 'Trazodone', 'Desyrel', 'SARI', 'Psychiatric', 'PO', 'tablet', '100', 'mg', '50-150mg at bedtime', '400mg', 'C', false, false),
('00140-0001-01', 'Lorazepam', 'Ativan', 'Benzodiazepine', 'Psychiatric', 'PO', 'tablet', '0.5', 'mg', '0.5-2mg every 8 hours', '6mg', 'D', false, false),
('00140-0002-01', 'Lorazepam', 'Ativan', 'Benzodiazepine', 'Psychiatric', 'PO', 'tablet', '1', 'mg', '0.5-2mg every 8 hours', '6mg', 'D', false, false),
('00140-0003-01', 'Lorazepam', 'Ativan', 'Benzodiazepine', 'Psychiatric', 'IV', 'injection', '2', 'mg/mL', '0.5-2mg every 4-6 hours', '10mg', 'D', true, false),
('00074-6011-01', 'Gabapentin', 'Neurontin', 'Anticonvulsant', 'Neurologic', 'PO', 'capsule', '100', 'mg', '300-600mg three times daily', '3600mg', 'C', false, false),
('00074-6012-01', 'Gabapentin', 'Neurontin', 'Anticonvulsant', 'Neurologic', 'PO', 'capsule', '300', 'mg', '300-600mg three times daily', '3600mg', 'C', false, false),
('00074-6013-01', 'Gabapentin', 'Neurontin', 'Anticonvulsant', 'Neurologic', 'PO', 'capsule', '400', 'mg', '300-600mg three times daily', '3600mg', 'C', false, false),

-- Anticoagulants
('00409-2720-01', 'Heparin', 'Heparin', 'Anticoagulant', 'Hematology', 'IV', 'injection', '1000', 'units/mL', 'Per protocol', 'Per protocol', 'C', true, true),
('00409-2721-01', 'Heparin', 'Heparin', 'Anticoagulant', 'Hematology', 'SC', 'injection', '5000', 'units/0.5mL', '5000 units every 8-12 hours', '15000 units', 'C', true, true),
('00409-2722-01', 'Enoxaparin', 'Lovenox', 'LMWH', 'Hematology', 'SC', 'injection', '40', 'mg/0.4mL', '40mg once daily or 1mg/kg twice daily', 'Per weight', 'B', true, true),
('00409-2723-01', 'Enoxaparin', 'Lovenox', 'LMWH', 'Hematology', 'SC', 'injection', '30', 'mg/0.3mL', '30mg twice daily', 'Per weight', 'B', true, true),

-- Emergency/Critical Care
('00409-1901-01', 'Epinephrine', 'Adrenalin', 'Sympathomimetic', 'Emergency', 'IV/SC/IM', 'injection', '1', 'mg/mL', '0.3-0.5mg IM (anaphylaxis)', 'Per protocol', 'C', true, true),
('00409-1902-01', 'Atropine', 'Atropine', 'Anticholinergic', 'Emergency', 'IV', 'injection', '0.4', 'mg/mL', '0.5-1mg (bradycardia)', '3mg', 'C', true, false),
('00409-1903-01', 'Amiodarone', 'Cordarone', 'Antiarrhythmic', 'Emergency', 'IV', 'injection', '50', 'mg/mL', '150-300mg IV bolus', 'Per protocol', 'D', true, true),
('00409-4277-01', 'Dopamine', 'Intropin', 'Vasopressor', 'Emergency', 'IV', 'infusion', '40', 'mg/mL', '2-20 mcg/kg/min', 'Per protocol', 'C', true, true),
('00409-4278-01', 'Norepinephrine', 'Levophed', 'Vasopressor', 'Emergency', 'IV', 'infusion', '1', 'mg/mL', '0.1-0.5 mcg/kg/min', 'Per protocol', 'C', true, true),

-- Electrolytes/Fluids
('00409-7953-01', 'Potassium Chloride', 'KCl', 'Electrolyte', 'Fluid/Electrolyte', 'PO', 'tablet', '10', 'mEq', '10-40 mEq daily', '100 mEq', 'C', false, false),
('00409-7954-01', 'Potassium Chloride', 'KCl', 'Electrolyte', 'Fluid/Electrolyte', 'IV', 'injection', '2', 'mEq/mL', '10-40 mEq per liter', '40 mEq/h', 'C', true, true),
('00409-7955-01', 'Magnesium Sulfate', 'MgSO4', 'Electrolyte', 'Fluid/Electrolyte', 'IV', 'injection', '500', 'mg/mL', '1-2g IV', '8g', 'A', true, false),
('00409-4888-01', 'Sodium Chloride 0.9%', 'Normal Saline', 'IV Fluid', 'Fluid/Electrolyte', 'IV', 'solution', '0.9', '%', '500-1000mL', 'Per protocol', 'A', false, false),
('00409-4889-01', 'Lactated Ringers', 'LR', 'IV Fluid', 'Fluid/Electrolyte', 'IV', 'solution', '1000', 'mL', '500-1000mL', 'Per protocol', 'A', false, false),
('00409-7779-01', 'Dextrose 5%', 'D5W', 'IV Fluid', 'Fluid/Electrolyte', 'IV', 'solution', '5', '%', '500-1000mL', 'Per protocol', 'A', false, false);

-- =====================================================
-- SEED DATA: ICD-10 Codes (Common Diagnoses)
-- =====================================================
INSERT INTO monitoring_icd10_codes (code, description, category, subcategory, body_system, is_chronic, is_acute, typical_los_days, severity_level) VALUES
-- Cardiovascular
('I10', 'Essential (primary) hypertension', 'Diseases of the circulatory system', 'Hypertensive diseases', 'Cardiovascular', true, false, NULL, 'moderate'),
('I11.0', 'Hypertensive heart disease with heart failure', 'Diseases of the circulatory system', 'Hypertensive diseases', 'Cardiovascular', true, false, 5, 'severe'),
('I11.9', 'Hypertensive heart disease without heart failure', 'Diseases of the circulatory system', 'Hypertensive diseases', 'Cardiovascular', true, false, NULL, 'moderate'),
('I20.0', 'Unstable angina', 'Diseases of the circulatory system', 'Ischemic heart diseases', 'Cardiovascular', false, true, 3, 'severe'),
('I21.0', 'ST elevation (STEMI) myocardial infarction of anterior wall', 'Diseases of the circulatory system', 'Ischemic heart diseases', 'Cardiovascular', false, true, 5, 'severe'),
('I21.1', 'ST elevation (STEMI) myocardial infarction of inferior wall', 'Diseases of the circulatory system', 'Ischemic heart diseases', 'Cardiovascular', false, true, 5, 'severe'),
('I21.4', 'Non-ST elevation (NSTEMI) myocardial infarction', 'Diseases of the circulatory system', 'Ischemic heart diseases', 'Cardiovascular', false, true, 4, 'severe'),
('I25.10', 'Atherosclerotic heart disease of native coronary artery without angina pectoris', 'Diseases of the circulatory system', 'Ischemic heart diseases', 'Cardiovascular', true, false, NULL, 'moderate'),
('I48.0', 'Paroxysmal atrial fibrillation', 'Diseases of the circulatory system', 'Other cardiac arrhythmias', 'Cardiovascular', true, true, 2, 'moderate'),
('I48.1', 'Persistent atrial fibrillation', 'Diseases of the circulatory system', 'Other cardiac arrhythmias', 'Cardiovascular', true, false, 2, 'moderate'),
('I48.2', 'Chronic atrial fibrillation', 'Diseases of the circulatory system', 'Other cardiac arrhythmias', 'Cardiovascular', true, false, NULL, 'moderate'),
('I48.91', 'Unspecified atrial fibrillation', 'Diseases of the circulatory system', 'Other cardiac arrhythmias', 'Cardiovascular', true, false, 2, 'moderate'),
('I50.1', 'Left ventricular failure, unspecified', 'Diseases of the circulatory system', 'Heart failure', 'Cardiovascular', true, true, 5, 'severe'),
('I50.20', 'Unspecified systolic (congestive) heart failure', 'Diseases of the circulatory system', 'Heart failure', 'Cardiovascular', true, false, 5, 'severe'),
('I50.21', 'Acute systolic (congestive) heart failure', 'Diseases of the circulatory system', 'Heart failure', 'Cardiovascular', true, true, 5, 'severe'),
('I50.22', 'Chronic systolic (congestive) heart failure', 'Diseases of the circulatory system', 'Heart failure', 'Cardiovascular', true, false, 4, 'severe'),
('I50.23', 'Acute on chronic systolic (congestive) heart failure', 'Diseases of the circulatory system', 'Heart failure', 'Cardiovascular', true, true, 5, 'severe'),
('I50.30', 'Unspecified diastolic (congestive) heart failure', 'Diseases of the circulatory system', 'Heart failure', 'Cardiovascular', true, false, 4, 'severe'),
('I50.9', 'Heart failure, unspecified', 'Diseases of the circulatory system', 'Heart failure', 'Cardiovascular', true, false, 4, 'severe'),
('I63.9', 'Cerebral infarction, unspecified', 'Diseases of the circulatory system', 'Cerebrovascular diseases', 'Cardiovascular', false, true, 7, 'severe'),

-- Respiratory
('J06.9', 'Acute upper respiratory infection, unspecified', 'Diseases of the respiratory system', 'Acute upper respiratory infections', 'Respiratory', false, true, NULL, 'mild'),
('J18.9', 'Pneumonia, unspecified organism', 'Diseases of the respiratory system', 'Pneumonia', 'Respiratory', false, true, 5, 'moderate'),
('J18.1', 'Lobar pneumonia, unspecified organism', 'Diseases of the respiratory system', 'Pneumonia', 'Respiratory', false, true, 5, 'moderate'),
('J44.0', 'Chronic obstructive pulmonary disease with acute lower respiratory infection', 'Diseases of the respiratory system', 'COPD', 'Respiratory', true, true, 5, 'severe'),
('J44.1', 'Chronic obstructive pulmonary disease with (acute) exacerbation', 'Diseases of the respiratory system', 'COPD', 'Respiratory', true, true, 5, 'severe'),
('J44.9', 'Chronic obstructive pulmonary disease, unspecified', 'Diseases of the respiratory system', 'COPD', 'Respiratory', true, false, NULL, 'moderate'),
('J45.20', 'Mild intermittent asthma, uncomplicated', 'Diseases of the respiratory system', 'Asthma', 'Respiratory', true, false, NULL, 'mild'),
('J45.30', 'Mild persistent asthma, uncomplicated', 'Diseases of the respiratory system', 'Asthma', 'Respiratory', true, false, NULL, 'mild'),
('J45.40', 'Moderate persistent asthma, uncomplicated', 'Diseases of the respiratory system', 'Asthma', 'Respiratory', true, false, NULL, 'moderate'),
('J45.50', 'Severe persistent asthma, uncomplicated', 'Diseases of the respiratory system', 'Asthma', 'Respiratory', true, false, NULL, 'severe'),
('J45.901', 'Unspecified asthma with (acute) exacerbation', 'Diseases of the respiratory system', 'Asthma', 'Respiratory', true, true, 3, 'moderate'),
('J96.00', 'Acute respiratory failure, unspecified whether with hypoxia or hypercapnia', 'Diseases of the respiratory system', 'Respiratory failure', 'Respiratory', false, true, 7, 'severe'),
('J96.01', 'Acute respiratory failure with hypoxia', 'Diseases of the respiratory system', 'Respiratory failure', 'Respiratory', false, true, 7, 'severe'),
('J96.02', 'Acute respiratory failure with hypercapnia', 'Diseases of the respiratory system', 'Respiratory failure', 'Respiratory', false, true, 7, 'severe'),

-- Diabetes
('E10.9', 'Type 1 diabetes mellitus without complications', 'Endocrine, nutritional and metabolic diseases', 'Diabetes mellitus', 'Endocrine', true, false, NULL, 'moderate'),
('E10.65', 'Type 1 diabetes mellitus with hyperglycemia', 'Endocrine, nutritional and metabolic diseases', 'Diabetes mellitus', 'Endocrine', true, true, 2, 'moderate'),
('E11.9', 'Type 2 diabetes mellitus without complications', 'Endocrine, nutritional and metabolic diseases', 'Diabetes mellitus', 'Endocrine', true, false, NULL, 'moderate'),
('E11.65', 'Type 2 diabetes mellitus with hyperglycemia', 'Endocrine, nutritional and metabolic diseases', 'Diabetes mellitus', 'Endocrine', true, true, 2, 'moderate'),
('E11.21', 'Type 2 diabetes mellitus with diabetic nephropathy', 'Endocrine, nutritional and metabolic diseases', 'Diabetes mellitus', 'Endocrine', true, false, NULL, 'severe'),
('E11.22', 'Type 2 diabetes mellitus with diabetic chronic kidney disease', 'Endocrine, nutritional and metabolic diseases', 'Diabetes mellitus', 'Endocrine', true, false, NULL, 'severe'),
('E11.40', 'Type 2 diabetes mellitus with diabetic neuropathy, unspecified', 'Endocrine, nutritional and metabolic diseases', 'Diabetes mellitus', 'Endocrine', true, false, NULL, 'moderate'),
('E11.42', 'Type 2 diabetes mellitus with diabetic polyneuropathy', 'Endocrine, nutritional and metabolic diseases', 'Diabetes mellitus', 'Endocrine', true, false, NULL, 'moderate'),
('E13.10', 'Other specified diabetes mellitus with ketoacidosis without coma', 'Endocrine, nutritional and metabolic diseases', 'Diabetes mellitus', 'Endocrine', true, true, 3, 'severe'),
('E13.11', 'Other specified diabetes mellitus with ketoacidosis with coma', 'Endocrine, nutritional and metabolic diseases', 'Diabetes mellitus', 'Endocrine', true, true, 5, 'severe'),

-- Kidney Disease
('N17.9', 'Acute kidney failure, unspecified', 'Diseases of the genitourinary system', 'Acute kidney failure', 'Renal', false, true, 5, 'severe'),
('N18.1', 'Chronic kidney disease, stage 1', 'Diseases of the genitourinary system', 'Chronic kidney disease', 'Renal', true, false, NULL, 'mild'),
('N18.2', 'Chronic kidney disease, stage 2 (mild)', 'Diseases of the genitourinary system', 'Chronic kidney disease', 'Renal', true, false, NULL, 'mild'),
('N18.3', 'Chronic kidney disease, stage 3 (moderate)', 'Diseases of the genitourinary system', 'Chronic kidney disease', 'Renal', true, false, NULL, 'moderate'),
('N18.4', 'Chronic kidney disease, stage 4 (severe)', 'Diseases of the genitourinary system', 'Chronic kidney disease', 'Renal', true, false, NULL, 'severe'),
('N18.5', 'Chronic kidney disease, stage 5', 'Diseases of the genitourinary system', 'Chronic kidney disease', 'Renal', true, false, NULL, 'severe'),
('N18.6', 'End stage renal disease', 'Diseases of the genitourinary system', 'Chronic kidney disease', 'Renal', true, false, NULL, 'severe'),
('N39.0', 'Urinary tract infection, site not specified', 'Diseases of the genitourinary system', 'Other disorders of urinary system', 'Renal', false, true, 3, 'moderate'),

-- Infections
('A41.9', 'Sepsis, unspecified organism', 'Certain infectious and parasitic diseases', 'Sepsis', 'Infectious', false, true, 7, 'severe'),
('A41.01', 'Sepsis due to Methicillin susceptible Staphylococcus aureus', 'Certain infectious and parasitic diseases', 'Sepsis', 'Infectious', false, true, 10, 'severe'),
('A41.02', 'Sepsis due to Methicillin resistant Staphylococcus aureus', 'Certain infectious and parasitic diseases', 'Sepsis', 'Infectious', false, true, 14, 'severe'),
('A41.50', 'Gram-negative sepsis, unspecified', 'Certain infectious and parasitic diseases', 'Sepsis', 'Infectious', false, true, 10, 'severe'),
('R65.20', 'Severe sepsis without septic shock', 'Symptoms, signs and abnormal clinical and laboratory findings', 'Systemic inflammatory response syndrome', 'Infectious', false, true, 10, 'severe'),
('R65.21', 'Severe sepsis with septic shock', 'Symptoms, signs and abnormal clinical and laboratory findings', 'Systemic inflammatory response syndrome', 'Infectious', false, true, 14, 'severe'),
('B34.9', 'Viral infection, unspecified', 'Certain infectious and parasitic diseases', 'Viral infection', 'Infectious', false, true, 3, 'mild'),
('U07.1', 'COVID-19', 'Codes for special purposes', 'Emergency use', 'Infectious', false, true, 7, 'moderate'),

-- GI
('K21.0', 'Gastro-esophageal reflux disease with esophagitis', 'Diseases of the digestive system', 'Diseases of esophagus', 'Gastrointestinal', true, false, NULL, 'mild'),
('K25.9', 'Gastric ulcer, unspecified as acute or chronic, without hemorrhage or perforation', 'Diseases of the digestive system', 'Gastric ulcer', 'Gastrointestinal', true, false, 3, 'moderate'),
('K26.9', 'Duodenal ulcer, unspecified as acute or chronic, without hemorrhage or perforation', 'Diseases of the digestive system', 'Duodenal ulcer', 'Gastrointestinal', true, false, 3, 'moderate'),
('K35.80', 'Unspecified acute appendicitis', 'Diseases of the digestive system', 'Appendicitis', 'Gastrointestinal', false, true, 3, 'moderate'),
('K56.60', 'Unspecified intestinal obstruction', 'Diseases of the digestive system', 'Intestinal obstruction', 'Gastrointestinal', false, true, 5, 'severe'),
('K70.30', 'Alcoholic cirrhosis of liver without ascites', 'Diseases of the digestive system', 'Alcoholic liver disease', 'Gastrointestinal', true, false, 5, 'severe'),
('K74.60', 'Unspecified cirrhosis of liver', 'Diseases of the digestive system', 'Fibrosis and cirrhosis of liver', 'Gastrointestinal', true, false, 5, 'severe'),
('K80.20', 'Calculus of gallbladder without cholecystitis without obstruction', 'Diseases of the digestive system', 'Cholelithiasis', 'Gastrointestinal', true, false, 2, 'moderate'),
('K85.9', 'Acute pancreatitis, unspecified', 'Diseases of the digestive system', 'Pancreatitis', 'Gastrointestinal', false, true, 5, 'severe'),
('K92.0', 'Hematemesis', 'Diseases of the digestive system', 'GI hemorrhage', 'Gastrointestinal', false, true, 3, 'severe'),
('K92.1', 'Melena', 'Diseases of the digestive system', 'GI hemorrhage', 'Gastrointestinal', false, true, 3, 'severe'),
('K92.2', 'Gastrointestinal hemorrhage, unspecified', 'Diseases of the digestive system', 'GI hemorrhage', 'Gastrointestinal', false, true, 3, 'severe'),

-- Musculoskeletal
('M54.5', 'Low back pain', 'Diseases of the musculoskeletal system and connective tissue', 'Dorsalgia', 'Musculoskeletal', true, false, NULL, 'mild'),
('M79.3', 'Panniculitis, unspecified', 'Diseases of the musculoskeletal system and connective tissue', 'Soft tissue disorders', 'Musculoskeletal', false, true, 3, 'moderate'),
('S72.001A', 'Fracture of unspecified part of neck of right femur, initial encounter for closed fracture', 'Injury, poisoning and certain other consequences of external causes', 'Fractures', 'Musculoskeletal', false, true, 7, 'severe'),
('S72.002A', 'Fracture of unspecified part of neck of left femur, initial encounter for closed fracture', 'Injury, poisoning and certain other consequences of external causes', 'Fractures', 'Musculoskeletal', false, true, 7, 'severe'),

-- Psychiatric
('F32.9', 'Major depressive disorder, single episode, unspecified', 'Mental and behavioral disorders', 'Depressive episode', 'Psychiatric', true, false, 5, 'moderate'),
('F33.9', 'Major depressive disorder, recurrent, unspecified', 'Mental and behavioral disorders', 'Recurrent depressive disorder', 'Psychiatric', true, false, 5, 'moderate'),
('F41.1', 'Generalized anxiety disorder', 'Mental and behavioral disorders', 'Anxiety disorders', 'Psychiatric', true, false, NULL, 'moderate'),
('F41.9', 'Anxiety disorder, unspecified', 'Mental and behavioral disorders', 'Anxiety disorders', 'Psychiatric', true, false, NULL, 'moderate'),

-- Postoperative
('Z96.1', 'Presence of intraocular lens', 'Factors influencing health status and contact with health services', 'Postprocedural states', 'Surgical', false, false, 1, 'mild'),
('Z95.1', 'Presence of aortocoronary bypass graft', 'Factors influencing health status and contact with health services', 'Postprocedural states', 'Surgical', false, false, 7, 'moderate'),
('Z95.5', 'Presence of coronary angioplasty implant and graft', 'Factors influencing health status and contact with health services', 'Postprocedural states', 'Surgical', false, false, 2, 'mild'),
('Z87.891', 'Personal history of nicotine dependence', 'Factors influencing health status and contact with health services', 'Personal history', 'Behavioral', false, false, NULL, 'mild'),
('Z86.73', 'Personal history of transient ischemic attack (TIA), and cerebral infarction without residual deficits', 'Factors influencing health status and contact with health services', 'Personal history', 'Cardiovascular', false, false, NULL, 'moderate');

-- =====================================================
-- SEED DATA: LOINC Parameters
-- =====================================================
INSERT INTO monitoring_loinc_parameters (loinc_code, display_name, short_name, unit, ucum_unit, category, min_normal, max_normal, critical_low, critical_high, panic_low, panic_high, monitoring_frequency_inpatient, monitoring_frequency_outpatient, decimal_precision) VALUES
-- Vital Signs
('8867-4', 'Heart Rate', 'HR', 'bpm', '/min', 'vitals', 60, 100, 40, 150, 30, 180, 'continuous', 'per-visit', 0),
('59408-5', 'Oxygen Saturation (SpO2)', 'SpO2', '%', '%', 'vitals', 95, 100, 88, NULL, 85, NULL, 'continuous', 'per-visit', 0),
('9279-1', 'Respiratory Rate', 'RR', '/min', '/min', 'vitals', 12, 20, 8, 30, 6, 40, 'continuous', 'per-visit', 0),
('8310-5', 'Body Temperature', 'Temp', '°C', 'Cel', 'vitals', 36.1, 37.2, 35.0, 39.0, 34.0, 41.0, '4-hourly', 'per-visit', 1),
('8480-6', 'Systolic Blood Pressure', 'SBP', 'mmHg', 'mm[Hg]', 'vitals', 90, 120, 70, 180, 60, 200, 'hourly', 'per-visit', 0),
('8462-4', 'Diastolic Blood Pressure', 'DBP', 'mmHg', 'mm[Hg]', 'vitals', 60, 80, 40, 110, 30, 120, 'hourly', 'per-visit', 0),
('8478-0', 'Mean Arterial Pressure', 'MAP', 'mmHg', 'mm[Hg]', 'vitals', 70, 100, 60, 110, 50, 130, 'hourly', 'per-visit', 0),
('8884-9', 'Heart Rate Variability', 'HRV', 'ms', 'ms', 'vitals', 40, 90, NULL, NULL, NULL, NULL, 'continuous', 'per-visit', 0),

-- Metabolic Panel
('14749-6', 'Blood Glucose', 'Glucose', 'mg/dL', 'mg/dL', 'metabolic', 70, 100, 50, 400, 40, 500, '4-hourly', 'per-visit', 0),
('4548-4', 'Hemoglobin A1c', 'HbA1c', '%', '%', 'metabolic', 4.0, 5.7, NULL, 14.0, NULL, NULL, 'weekly', 'quarterly', 1),
('2160-0', 'Creatinine', 'Cr', 'mg/dL', 'mg/dL', 'metabolic', 0.7, 1.3, 0.4, 10.0, NULL, 15.0, 'daily', 'per-visit', 2),
('3094-0', 'Blood Urea Nitrogen', 'BUN', 'mg/dL', 'mg/dL', 'metabolic', 7, 20, 5, 100, NULL, 150, 'daily', 'per-visit', 0),
('33914-3', 'Estimated GFR', 'eGFR', 'mL/min/1.73m²', 'mL/min/{1.73_m2}', 'metabolic', 90, 120, 15, NULL, 10, NULL, 'daily', 'per-visit', 0),

-- Electrolytes
('2951-2', 'Sodium', 'Na', 'mEq/L', 'meq/L', 'electrolytes', 136, 145, 120, 160, 115, 165, 'daily', 'per-visit', 0),
('2823-3', 'Potassium', 'K', 'mEq/L', 'meq/L', 'electrolytes', 3.5, 5.0, 2.5, 6.5, 2.0, 7.0, 'daily', 'per-visit', 1),
('17861-6', 'Calcium', 'Ca', 'mg/dL', 'mg/dL', 'electrolytes', 8.5, 10.5, 6.0, 13.0, 5.0, 14.0, 'daily', 'per-visit', 1),
('2601-3', 'Magnesium', 'Mg', 'mg/dL', 'mg/dL', 'electrolytes', 1.7, 2.2, 1.0, 3.5, 0.8, 4.0, 'daily', 'per-visit', 1),
('2075-0', 'Chloride', 'Cl', 'mEq/L', 'meq/L', 'electrolytes', 98, 106, 80, 120, 70, 130, 'daily', 'per-visit', 0),
('1963-8', 'Bicarbonate', 'HCO3', 'mEq/L', 'meq/L', 'electrolytes', 22, 28, 10, 40, 8, 45, 'daily', 'per-visit', 0),
('2777-1', 'Phosphorus', 'Phos', 'mg/dL', 'mg/dL', 'electrolytes', 2.5, 4.5, 1.0, 9.0, 0.5, 10.0, 'daily', 'per-visit', 1),

-- Hematology
('718-7', 'Hemoglobin', 'Hgb', 'g/dL', 'g/dL', 'hematology', 12.0, 17.5, 7.0, 20.0, 5.0, 22.0, 'daily', 'per-visit', 1),
('4544-3', 'Hematocrit', 'Hct', '%', '%', 'hematology', 36, 50, 20, 60, 15, 65, 'daily', 'per-visit', 1),
('6690-2', 'White Blood Cell Count', 'WBC', 'K/uL', '10*3/uL', 'hematology', 4.5, 11.0, 2.0, 30.0, 1.0, 50.0, 'daily', 'per-visit', 1),
('777-3', 'Platelet Count', 'PLT', 'K/uL', '10*3/uL', 'hematology', 150, 400, 50, 1000, 20, NULL, 'daily', 'per-visit', 0),
('6301-6', 'INR', 'INR', 'ratio', '{INR}', 'hematology', 0.9, 1.1, NULL, 5.0, NULL, 8.0, 'daily', 'per-visit', 1),
('3173-2', 'aPTT', 'aPTT', 'seconds', 's', 'hematology', 25, 35, NULL, 100, NULL, 150, 'daily', 'per-visit', 1),

-- Liver Function
('1742-6', 'ALT (SGPT)', 'ALT', 'U/L', 'U/L', 'liver', 7, 56, NULL, 1000, NULL, 2000, 'daily', 'per-visit', 0),
('1920-8', 'AST (SGOT)', 'AST', 'U/L', 'U/L', 'liver', 10, 40, NULL, 1000, NULL, 2000, 'daily', 'per-visit', 0),
('1975-2', 'Bilirubin Total', 'T.Bili', 'mg/dL', 'mg/dL', 'liver', 0.1, 1.2, NULL, 15.0, NULL, 25.0, 'daily', 'per-visit', 1),
('1968-7', 'Bilirubin Direct', 'D.Bili', 'mg/dL', 'mg/dL', 'liver', 0.0, 0.3, NULL, 10.0, NULL, 15.0, 'daily', 'per-visit', 1),
('6768-6', 'Alkaline Phosphatase', 'ALP', 'U/L', 'U/L', 'liver', 44, 147, NULL, 1000, NULL, NULL, 'daily', 'per-visit', 0),
('1751-7', 'Albumin', 'Alb', 'g/dL', 'g/dL', 'liver', 3.5, 5.0, 1.5, NULL, 1.0, NULL, 'daily', 'per-visit', 1),
('2885-2', 'Total Protein', 'TP', 'g/dL', 'g/dL', 'liver', 6.0, 8.3, 4.0, 12.0, NULL, NULL, 'daily', 'per-visit', 1),

-- Lipid Panel
('2093-3', 'Total Cholesterol', 'T.Chol', 'mg/dL', 'mg/dL', 'lipids', 125, 200, NULL, 300, NULL, NULL, 'weekly', 'annually', 0),
('2571-8', 'Triglycerides', 'TG', 'mg/dL', 'mg/dL', 'lipids', 0, 150, NULL, 500, NULL, 1000, 'weekly', 'annually', 0),
('2085-9', 'HDL Cholesterol', 'HDL', 'mg/dL', 'mg/dL', 'lipids', 40, 60, NULL, NULL, NULL, NULL, 'weekly', 'annually', 0),
('2089-1', 'LDL Cholesterol (Calculated)', 'LDL', 'mg/dL', 'mg/dL', 'lipids', 0, 100, NULL, 190, NULL, NULL, 'weekly', 'annually', 0),

-- Cardiac Markers
('10839-9', 'Troponin I', 'TnI', 'ng/mL', 'ng/mL', 'cardiac', 0, 0.04, NULL, 0.4, NULL, 2.0, '6-hourly', 'per-visit', 3),
('6598-7', 'Troponin T', 'TnT', 'ng/mL', 'ng/mL', 'cardiac', 0, 0.01, NULL, 0.1, NULL, 1.0, '6-hourly', 'per-visit', 3),
('30522-7', 'BNP', 'BNP', 'pg/mL', 'pg/mL', 'cardiac', 0, 100, NULL, 500, NULL, 1000, 'daily', 'per-visit', 0),
('33762-6', 'NT-proBNP', 'NT-proBNP', 'pg/mL', 'pg/mL', 'cardiac', 0, 125, NULL, 900, NULL, 5000, 'daily', 'per-visit', 0),
('2157-6', 'CK-MB', 'CK-MB', 'ng/mL', 'ng/mL', 'cardiac', 0, 5.0, NULL, 25.0, NULL, NULL, '6-hourly', 'per-visit', 1),

-- Arterial Blood Gas
('2744-1', 'pH (Arterial)', 'pH', 'pH', '[pH]', 'abg', 7.35, 7.45, 7.20, 7.55, 7.10, 7.60, '4-hourly', 'per-visit', 2),
('2019-8', 'pCO2 (Arterial)', 'pCO2', 'mmHg', 'mm[Hg]', 'abg', 35, 45, 20, 70, 15, 80, '4-hourly', 'per-visit', 0),
('2703-7', 'pO2 (Arterial)', 'pO2', 'mmHg', 'mm[Hg]', 'abg', 80, 100, 40, NULL, 30, NULL, '4-hourly', 'per-visit', 0),
('1960-4', 'Base Excess', 'BE', 'mEq/L', 'meq/L', 'abg', -2, 2, -10, 10, -15, 15, '4-hourly', 'per-visit', 1),

-- Thyroid
('3016-3', 'TSH', 'TSH', 'mIU/L', 'mIU/L', 'thyroid', 0.4, 4.0, 0.01, 100, NULL, NULL, 'weekly', 'annually', 2),
('3024-7', 'Free T4', 'FT4', 'ng/dL', 'ng/dL', 'thyroid', 0.8, 1.8, 0.2, 7.0, NULL, NULL, 'weekly', 'annually', 1),
('3053-6', 'Free T3', 'FT3', 'pg/mL', 'pg/mL', 'thyroid', 2.3, 4.2, 0.5, 10.0, NULL, NULL, 'weekly', 'annually', 1),

-- Inflammatory Markers
('1988-5', 'C-Reactive Protein', 'CRP', 'mg/L', 'mg/L', 'inflammatory', 0, 3.0, NULL, 200, NULL, NULL, 'daily', 'per-visit', 1),
('4537-7', 'Procalcitonin', 'PCT', 'ng/mL', 'ng/mL', 'inflammatory', 0, 0.05, NULL, 10.0, NULL, 100, 'daily', 'per-visit', 2),
('30341-2', 'ESR', 'ESR', 'mm/hr', 'mm/h', 'inflammatory', 0, 20, NULL, 100, NULL, NULL, 'daily', 'per-visit', 0),
('26881-3', 'D-Dimer', 'D-Dimer', 'ng/mL', 'ng/mL', 'inflammatory', 0, 500, NULL, 5000, NULL, NULL, 'daily', 'per-visit', 0);

-- =====================================================
-- SEED DATA: Standard Devices
-- =====================================================
INSERT INTO monitoring_standard_devices (manufacturer, model, device_type, device_category, supported_parameters, connectivity_options, is_portable, is_wearable, fda_clearance, typical_accuracy) VALUES
-- Patient Monitors
('Philips', 'IntelliVue MX800', 'Multi-parameter Monitor', 'vital_monitor', '["HR", "SpO2", "NIBP", "IBP", "Temp", "EtCO2", "ECG"]', '["HL7", "FHIR", "Ethernet", "WiFi"]', false, false, 'Class II', '±2% SpO2, ±3 bpm HR'),
('GE Healthcare', 'CARESCAPE B650', 'Multi-parameter Monitor', 'vital_monitor', '["HR", "SpO2", "NIBP", "IBP", "Temp", "EtCO2", "ECG", "CO"]', '["HL7", "FHIR", "Ethernet"]', false, false, 'Class II', '±2% SpO2, ±3 bpm HR'),
('Mindray', 'BeneVision N22', 'Multi-parameter Monitor', 'vital_monitor', '["HR", "SpO2", "NIBP", "IBP", "Temp", "EtCO2"]', '["HL7", "FHIR", "Ethernet", "WiFi"]', false, false, 'Class II', '±2% SpO2, ±3 bpm HR'),
('Drager', 'Infinity Delta XL', 'Multi-parameter Monitor', 'vital_monitor', '["HR", "SpO2", "NIBP", "IBP", "Temp", "EtCO2", "ECG"]', '["HL7", "FHIR", "Ethernet"]', false, false, 'Class II', '±2% SpO2, ±3 bpm HR'),
('Nihon Kohden', 'Life Scope VS', 'Multi-parameter Monitor', 'vital_monitor', '["HR", "SpO2", "NIBP", "Temp", "ECG"]', '["HL7", "FHIR", "Ethernet", "WiFi"]', false, false, 'Class II', '±2% SpO2, ±3 bpm HR'),

-- Pulse Oximeters
('Masimo', 'Radical-7', 'Pulse Oximeter', 'pulse_ox', '["SpO2", "HR", "PI", "PVI", "SpHb", "SpCO"]', '["Bluetooth", "USB", "FHIR"]', true, false, 'Class II', '±2% SpO2'),
('Nonin', 'Onyx Vantage 9590', 'Pulse Oximeter', 'pulse_ox', '["SpO2", "HR"]', '["Bluetooth"]', true, false, 'Class II', '±2% SpO2'),
('Zoll', 'Masimo MightySat', 'Pulse Oximeter', 'pulse_ox', '["SpO2", "HR", "PI", "PVI", "RRp"]', '["Bluetooth", "USB"]', true, false, 'Class II', '±2% SpO2'),

-- Blood Pressure Monitors
('Omron', 'HEM-7156', 'Blood Pressure Monitor', 'bp_monitor', '["SBP", "DBP", "HR"]', '["Bluetooth", "NFC"]', true, false, 'Class II', '±3 mmHg'),
('Welch Allyn', 'Connex ProBP 3400', 'Blood Pressure Monitor', 'bp_monitor', '["SBP", "DBP", "HR", "MAP"]', '["WiFi", "Ethernet", "FHIR"]', true, false, 'Class II', '±3 mmHg'),
('GE Healthcare', 'CARESCAPE V100', 'Vital Signs Monitor', 'vital_monitor', '["SBP", "DBP", "HR", "SpO2", "Temp"]', '["WiFi", "Ethernet", "FHIR"]', true, false, 'Class II', '±3 mmHg BP, ±2% SpO2'),

-- Glucose Meters
('Roche', 'Accu-Chek Inform II', 'Glucose Meter', 'glucose_meter', '["Glucose"]', '["Bluetooth", "USB", "POCT1-A"]', true, false, 'Class II', '±10 mg/dL (<100), ±10% (≥100)'),
('Abbott', 'FreeStyle Precision Pro', 'Glucose Meter', 'glucose_meter', '["Glucose", "Ketones"]', '["Bluetooth", "USB"]', true, false, 'Class II', '±10 mg/dL (<100), ±10% (≥100)'),
('Dexcom', 'G7', 'Continuous Glucose Monitor', 'cgm', '["Glucose"]', '["Bluetooth", "FHIR"]', true, true, 'Class II', '±9% MARD'),
('Abbott', 'FreeStyle Libre 3', 'Continuous Glucose Monitor', 'cgm', '["Glucose"]', '["Bluetooth", "NFC"]', true, true, 'Class II', '±9.2% MARD'),

-- Thermometers
('Braun', 'ThermoScan PRO 6000', 'Thermometer', 'thermometer', '["Temp"]', '["Bluetooth"]', true, false, 'Class II', '±0.2°C'),
('Welch Allyn', 'SureTemp Plus 692', 'Thermometer', 'thermometer', '["Temp"]', '["Serial"]', true, false, 'Class II', '±0.1°C'),
('Exergen', 'TemporalScanner TAT-5000', 'Thermometer', 'thermometer', '["Temp"]', '["USB", "Bluetooth"]', true, false, 'Class II', '±0.1°C'),

-- ECG
('GE Healthcare', 'MAC 2000', '12-Lead ECG', 'ecg', '["ECG"]', '["Ethernet", "WiFi", "FHIR"]', true, false, 'Class II', 'AHA/IEC compliant'),
('Philips', 'PageWriter TC70', '12-Lead ECG', 'ecg', '["ECG"]', '["Ethernet", "WiFi", "FHIR"]', true, false, 'Class II', 'AHA/IEC compliant'),
('AliveCor', 'KardiaMobile 6L', '6-Lead ECG', 'ecg', '["ECG"]', '["Bluetooth"]', true, true, 'Class II', 'FDA cleared for AFib detection'),
('Apple', 'Apple Watch Series 9', 'Smartwatch ECG', 'ecg', '["ECG", "HR", "SpO2"]', '["Bluetooth", "WiFi"]', true, true, 'Class II', 'FDA cleared for AFib detection'),

-- Scales
('Seca', 'seca 877', 'Digital Scale', 'scale', '["Weight"]', '["Bluetooth", "USB"]', true, false, 'Class I', '±100g'),
('Health o meter', 'Professional 500KL', 'Digital Scale', 'scale', '["Weight", "Height", "BMI"]', '["USB", "RS232"]', false, false, 'Class I', '±100g'),

-- Infusion Pumps
('BD', 'Alaris System', 'Infusion Pump', 'infusion_pump', '["Flow Rate", "Volume Infused", "VTBI"]', '["Ethernet", "HL7", "FHIR"]', false, false, 'Class II', '±5% flow accuracy'),
('Baxter', 'Sigma Spectrum', 'Infusion Pump', 'infusion_pump', '["Flow Rate", "Volume Infused", "VTBI"]', '["Ethernet", "WiFi", "HL7"]', false, false, 'Class II', '±5% flow accuracy'),
('ICU Medical', 'Plum 360', 'Infusion Pump', 'infusion_pump', '["Flow Rate", "Volume Infused", "VTBI"]', '["Ethernet", "WiFi", "HL7", "FHIR"]', false, false, 'Class II', '±5% flow accuracy'),

-- Ventilators
('Medtronic', 'Puritan Bennett 980', 'Ventilator', 'ventilator', '["RR", "TV", "PEEP", "FiO2", "PIP", "MAP"]', '["Ethernet", "HL7"]', false, false, 'Class II', 'Per ISO 80601-2-12'),
('Hamilton Medical', 'Hamilton-C6', 'Ventilator', 'ventilator', '["RR", "TV", "PEEP", "FiO2", "PIP", "MAP", "EtCO2"]', '["Ethernet", "HL7", "FHIR"]', false, false, 'Class II', 'Per ISO 80601-2-12'),
('Drager', 'Evita V800', 'Ventilator', 'ventilator', '["RR", "TV", "PEEP", "FiO2", "PIP", "MAP"]', '["Ethernet", "HL7"]', false, false, 'Class II', 'Per ISO 80601-2-12'),

-- Wearables for Outpatient
('Withings', 'ScanWatch 2', 'Smartwatch', 'wearable', '["HR", "SpO2", "ECG", "Temp"]', '["Bluetooth", "WiFi"]', true, true, 'Class II', '±2% SpO2, FDA cleared ECG'),
('Fitbit', 'Sense 2', 'Smartwatch', 'wearable', '["HR", "SpO2", "Stress"]', '["Bluetooth", "WiFi"]', true, true, 'Class II (wellness)', '±2% SpO2'),
('Garmin', 'Venu 3', 'Smartwatch', 'wearable', '["HR", "SpO2", "Stress", "Sleep"]', '["Bluetooth", "WiFi"]', true, true, 'Class II (wellness)', '±2% SpO2'),
('Biobeat', 'BB-613WP', 'Wearable Monitor', 'wearable', '["HR", "SpO2", "BP", "Temp", "RR"]', '["Bluetooth", "WiFi", "FHIR"]', true, true, 'Class II', 'FDA cleared for continuous BP');
