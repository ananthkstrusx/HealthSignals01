-- Migration: Fix RLS policies to use secure functions instead of checking profiles.role
-- This prevents infinite recursion, authorization bypass, and data inconsistency

-- ============================================================================
-- AI NUDGES
-- ============================================================================
DROP POLICY IF EXISTS "Admins can manage all nudges" ON ai_nudges;
CREATE POLICY "Admins can manage all nudges" ON ai_nudges
FOR ALL USING (
  has_role(auth.uid(), 'super_user') OR has_role(auth.uid(), 'org_admin')
);

-- ============================================================================
-- AI SERVICE PERMISSIONS
-- ============================================================================
DROP POLICY IF EXISTS "Admin can read AI service permissions" ON ai_service_permissions;
CREATE POLICY "Admin can read AI service permissions" ON ai_service_permissions
FOR SELECT USING (
  has_role(auth.uid(), 'super_user') OR has_role(auth.uid(), 'org_admin')
);

DROP POLICY IF EXISTS "Super users and org admins can manage AI service permissions" ON ai_service_permissions;
CREATE POLICY "Super users and org admins can manage AI service permissions" ON ai_service_permissions
FOR ALL USING (
  has_role(auth.uid(), 'super_user') OR has_role(auth.uid(), 'org_admin')
);

-- ============================================================================
-- AI SERVICE TAB PERMISSIONS
-- ============================================================================
DROP POLICY IF EXISTS "Super users and org admins can manage AI service tab permission" ON ai_service_tab_permissions;
CREATE POLICY "Super users and org admins can manage AI service tab permission" ON ai_service_tab_permissions
FOR ALL USING (
  has_role(auth.uid(), 'super_user') OR has_role(auth.uid(), 'org_admin')
);

-- ============================================================================
-- AI WELLBEING CORRELATION COEFFICIENTS
-- ============================================================================
DROP POLICY IF EXISTS "Authorized access only for correlation coefficients" ON ai_wellbeing_correlation_coefficients;
CREATE POLICY "Authorized access only for correlation coefficients" ON ai_wellbeing_correlation_coefficients
FOR ALL USING (
  (auth.jwt() ->> 'email') = ANY (ARRAY['asubramanian@trustr.ai', 'asubramanian@forecura.ai']) 
  OR has_role(auth.uid(), 'super_user')
)
WITH CHECK (
  (auth.jwt() ->> 'email') = ANY (ARRAY['asubramanian@trustr.ai', 'asubramanian@forecura.ai']) 
  OR has_role(auth.uid(), 'super_user')
);

-- ============================================================================
-- AIBVM COMPREHENSIVE BIOMARKERS
-- ============================================================================
DROP POLICY IF EXISTS "Secure AIBVM biomarkers delete" ON aibvm_comprehensive_biomarkers;
CREATE POLICY "Secure AIBVM biomarkers delete" ON aibvm_comprehensive_biomarkers
FOR DELETE USING (
  (has_role(auth.uid(), 'super_user') OR has_role(auth.uid(), 'org_admin'))
  AND (
    has_role(auth.uid(), 'super_user')
    OR (
      SELECT organization_id FROM profiles WHERE id = auth.uid()
    ) = aibvm_comprehensive_biomarkers.organization_id
  )
);

DROP POLICY IF EXISTS "Secure AIBVM biomarkers select" ON aibvm_comprehensive_biomarkers;
CREATE POLICY "Secure AIBVM biomarkers select" ON aibvm_comprehensive_biomarkers
FOR SELECT USING (
  auth.uid() = created_by
  OR organization_id IN (
    SELECT organization_id FROM profiles WHERE id = auth.uid()
  )
  OR has_role(auth.uid(), 'super_user')
  OR has_role(auth.uid(), 'org_admin')
);

-- ============================================================================
-- APPLICATION PAGES
-- ============================================================================
DROP POLICY IF EXISTS "Super users and org admins can manage application pages" ON application_pages;
CREATE POLICY "Super users and org admins can manage application pages" ON application_pages
FOR ALL USING (
  has_role(auth.uid(), 'super_user') OR has_role(auth.uid(), 'org_admin')
);

-- ============================================================================
-- APPOINTMENT ANALYTICS
-- ============================================================================
DROP POLICY IF EXISTS "Admins can view appointment analytics" ON appointment_analytics;
CREATE POLICY "Admins can view appointment analytics" ON appointment_analytics
FOR SELECT USING (
  has_role(auth.uid(), 'super_user') OR has_role(auth.uid(), 'org_admin')
);

-- ============================================================================
-- BIOMARKER ML TRAINING SESSIONS
-- ============================================================================
DROP POLICY IF EXISTS "Super users can manage ML training sessions" ON biomarker_ml_training_sessions;
CREATE POLICY "Super users can manage ML training sessions" ON biomarker_ml_training_sessions
FOR ALL USING (
  has_role(auth.uid(), 'super_user')
);

-- ============================================================================
-- COMPLIANCE METRICS
-- ============================================================================
DROP POLICY IF EXISTS "Admins can manage metrics" ON compliance_metrics;
CREATE POLICY "Admins can manage metrics" ON compliance_metrics
FOR ALL USING (
  has_role(auth.uid(), 'super_user') OR has_role(auth.uid(), 'org_admin')
);

-- ============================================================================
-- CONSULTATION PAYMENTS
-- ============================================================================
DROP POLICY IF EXISTS "Admins can manage all payments" ON consultation_payments;
CREATE POLICY "Admins can manage all payments" ON consultation_payments
FOR ALL USING (
  has_role(auth.uid(), 'super_user') OR has_role(auth.uid(), 'org_admin')
);

-- ============================================================================
-- COUNTRY CURRENCY DEFAULTS
-- ============================================================================
DROP POLICY IF EXISTS "Admin can manage currency defaults" ON country_currency_defaults;
CREATE POLICY "Admin can manage currency defaults" ON country_currency_defaults
FOR ALL USING (
  has_role(auth.uid(), 'super_user') OR has_role(auth.uid(), 'org_admin')
)
WITH CHECK (
  has_role(auth.uid(), 'super_user') OR has_role(auth.uid(), 'org_admin')
);

-- ============================================================================
-- ECG BIOMARKER PREDICTIONS
-- ============================================================================
DROP POLICY IF EXISTS "Admins can view all ECG biomarker predictions" ON ecg_biomarker_predictions;
CREATE POLICY "Admins can view all ECG biomarker predictions" ON ecg_biomarker_predictions
FOR SELECT USING (
  has_role(auth.uid(), 'super_user') OR has_role(auth.uid(), 'org_admin')
);

-- ============================================================================
-- ECG DATA PROVENANCE
-- ============================================================================
DROP POLICY IF EXISTS "Super users can manage data provenance" ON ecg_data_provenance;
CREATE POLICY "Super users can manage data provenance" ON ecg_data_provenance
FOR ALL USING (
  has_role(auth.uid(), 'super_user')
);

-- ============================================================================
-- ECG DATA SOURCES
-- ============================================================================
DROP POLICY IF EXISTS "Super users can manage data sources" ON ecg_data_sources;
CREATE POLICY "Super users can manage data sources" ON ecg_data_sources
FOR ALL USING (
  has_role(auth.uid(), 'super_user')
);

-- ============================================================================
-- ECG DOMAIN GAP AUDITS
-- ============================================================================
DROP POLICY IF EXISTS "Super users can manage domain gap audits" ON ecg_domain_gap_audits;
CREATE POLICY "Super users can manage domain gap audits" ON ecg_domain_gap_audits
FOR ALL USING (
  has_role(auth.uid(), 'super_user')
);

-- ============================================================================
-- ECG TRAINING STRATEGIES
-- ============================================================================
DROP POLICY IF EXISTS "Super users can manage training strategies" ON ecg_training_strategies;
CREATE POLICY "Super users can manage training strategies" ON ecg_training_strategies
FOR ALL USING (
  has_role(auth.uid(), 'super_user')
);

-- ============================================================================
-- ECG VALIDATION METRICS
-- ============================================================================
DROP POLICY IF EXISTS "Super users can manage validation metrics" ON ecg_validation_metrics;
CREATE POLICY "Super users can manage validation metrics" ON ecg_validation_metrics
FOR ALL USING (
  has_role(auth.uid(), 'super_user')
);

-- ============================================================================
-- EDUCATIONAL CONTENTS
-- ============================================================================
DROP POLICY IF EXISTS "Admin can manage educational content" ON educational_contents;
CREATE POLICY "Admin can manage educational content" ON educational_contents
FOR ALL USING (
  has_role(auth.uid(), 'super_user') OR has_role(auth.uid(), 'org_admin')
);

-- ============================================================================
-- FORECURA MULTIMODAL QUESTIONS
-- ============================================================================
DROP POLICY IF EXISTS "Only admins can manage questions" ON forecura_multimodal_questions;
CREATE POLICY "Only admins can manage questions" ON forecura_multimodal_questions
FOR ALL USING (
  has_role(auth.uid(), 'super_user') OR has_role(auth.uid(), 'org_admin')
);

-- ============================================================================
-- JIRA WEBHOOK EVENTS
-- ============================================================================
DROP POLICY IF EXISTS "Admins can view webhook events" ON jira_webhook_events;
CREATE POLICY "Admins can view webhook events" ON jira_webhook_events
FOR SELECT USING (
  has_role(auth.uid(), 'super_user') OR has_role(auth.uid(), 'org_admin')
);

-- ============================================================================
-- MEDICAL TEAM ORGANIZATION USERS
-- ============================================================================
DROP POLICY IF EXISTS "Org admins can manage medical team users" ON medical_team_organization_users;
CREATE POLICY "Org admins can manage medical team users" ON medical_team_organization_users
FOR ALL USING (
  has_role(auth.uid(), 'org_admin') OR has_role(auth.uid(), 'super_user')
);

-- ============================================================================
-- MEDICAL TEAM PATIENT ASSIGNMENTS
-- ============================================================================
DROP POLICY IF EXISTS "Org admins can manage patient assignments" ON medical_team_patient_assignments;
CREATE POLICY "Org admins can manage patient assignments" ON medical_team_patient_assignments
FOR ALL USING (
  has_role(auth.uid(), 'org_admin') OR has_role(auth.uid(), 'super_user')
);

-- ============================================================================
-- MEDICAL TEAMS
-- ============================================================================
DROP POLICY IF EXISTS "Admins can manage medical teams" ON medical_teams;
CREATE POLICY "Admins can manage medical teams" ON medical_teams
FOR ALL USING (
  has_role(auth.uid(), 'super_user') OR has_role(auth.uid(), 'org_admin')
);

DROP POLICY IF EXISTS "Org admins can manage medical teams" ON medical_teams;
CREATE POLICY "Org admins can manage medical teams" ON medical_teams
FOR ALL USING (
  has_role(auth.uid(), 'org_admin') OR has_role(auth.uid(), 'super_user')
);

-- ============================================================================
-- MEDICAL THRESHOLDS
-- ============================================================================
DROP POLICY IF EXISTS "Healthcare providers can manage thresholds" ON medical_thresholds;
CREATE POLICY "Healthcare providers can manage thresholds" ON medical_thresholds
FOR ALL USING (
  has_role(auth.uid(), 'physician') 
  OR has_role(auth.uid(), 'nurse')
  OR has_role(auth.uid(), 'medical_provider')
  OR has_role(auth.uid(), 'super_user')
);

DROP POLICY IF EXISTS "Physicians and nurses can create thresholds" ON medical_thresholds;
CREATE POLICY "Physicians and nurses can create thresholds" ON medical_thresholds
FOR INSERT WITH CHECK (
  has_role(auth.uid(), 'physician') 
  OR has_role(auth.uid(), 'nurse')
  OR has_role(auth.uid(), 'medical_provider')
  OR has_role(auth.uid(), 'super_user')
);

DROP POLICY IF EXISTS "Physicians and nurses can view all thresholds" ON medical_thresholds;
CREATE POLICY "Physicians and nurses can view all thresholds" ON medical_thresholds
FOR SELECT USING (
  has_role(auth.uid(), 'physician') 
  OR has_role(auth.uid(), 'nurse')
  OR has_role(auth.uid(), 'medical_provider')
  OR has_role(auth.uid(), 'super_user')
);

DROP POLICY IF EXISTS "Physicians can approve thresholds" ON medical_thresholds;
CREATE POLICY "Physicians can approve thresholds" ON medical_thresholds
FOR UPDATE USING (
  has_role(auth.uid(), 'physician') OR has_role(auth.uid(), 'super_user')
);

-- ============================================================================
-- NEUROPSYCH SPEECH ANALYSIS
-- ============================================================================
DROP POLICY IF EXISTS "Medical team can view all speech analysis" ON neuropsych_speech_analysis;
CREATE POLICY "Medical team can view all speech analysis" ON neuropsych_speech_analysis
FOR SELECT USING (
  has_role(auth.uid(), 'physician')
  OR has_role(auth.uid(), 'nurse')
  OR has_role(auth.uid(), 'medical_provider')
  OR has_role(auth.uid(), 'super_user')
  OR has_role(auth.uid(), 'org_admin')
);

-- ============================================================================
-- NEUROPSYCHIATRIC ASSESSMENTS
-- ============================================================================
DROP POLICY IF EXISTS "Medical team can insert assessments for patients" ON neuropsychiatric_assessments;
CREATE POLICY "Medical team can insert assessments for patients" ON neuropsychiatric_assessments
FOR INSERT WITH CHECK (
  has_role(auth.uid(), 'physician')
  OR has_role(auth.uid(), 'nurse')
  OR has_role(auth.uid(), 'medical_provider')
  OR has_role(auth.uid(), 'super_user')
);

DROP POLICY IF EXISTS "Medical team can update all assessments" ON neuropsychiatric_assessments;
CREATE POLICY "Medical team can update all assessments" ON neuropsychiatric_assessments
FOR UPDATE USING (
  has_role(auth.uid(), 'physician')
  OR has_role(auth.uid(), 'nurse')
  OR has_role(auth.uid(), 'medical_provider')
  OR has_role(auth.uid(), 'super_user')
);

DROP POLICY IF EXISTS "Medical team can view all neuropsychiatric assessments" ON neuropsychiatric_assessments;
CREATE POLICY "Medical team can view all neuropsychiatric assessments" ON neuropsychiatric_assessments
FOR SELECT USING (
  has_role(auth.uid(), 'physician')
  OR has_role(auth.uid(), 'nurse')
  OR has_role(auth.uid(), 'medical_provider')
  OR has_role(auth.uid(), 'super_user')
  OR has_role(auth.uid(), 'org_admin')
);

-- ============================================================================
-- NOTIFICATION LOGS
-- ============================================================================
DROP POLICY IF EXISTS "Admins can manage logs for their organization" ON notification_logs;
CREATE POLICY "Admins can manage logs for their organization" ON notification_logs
FOR ALL USING (
  has_role(auth.uid(), 'org_admin') OR has_role(auth.uid(), 'super_user')
);

-- ============================================================================
-- NOTIFICATION SETTINGS
-- ============================================================================
DROP POLICY IF EXISTS "Admins can manage settings for their organization" ON notification_settings;
CREATE POLICY "Admins can manage settings for their organization" ON notification_settings
FOR ALL USING (
  has_role(auth.uid(), 'org_admin') OR has_role(auth.uid(), 'super_user')
);

-- ============================================================================
-- NOTIFICATION TEMPLATES
-- ============================================================================
DROP POLICY IF EXISTS "Admins can manage templates for their organization" ON notification_templates;
CREATE POLICY "Admins can manage templates for their organization" ON notification_templates
FOR ALL USING (
  has_role(auth.uid(), 'org_admin') OR has_role(auth.uid(), 'super_user')
);

-- ============================================================================
-- ORGANIZATION ACCESS PERMISSIONS
-- ============================================================================
DROP POLICY IF EXISTS "Admins can manage organization access permissions" ON organization_access_permissions;
CREATE POLICY "Admins can manage organization access permissions" ON organization_access_permissions
FOR ALL USING (
  has_role(auth.uid(), 'super_user') OR has_role(auth.uid(), 'org_admin')
);

DROP POLICY IF EXISTS "Users can view organization access permissions" ON organization_access_permissions;
CREATE POLICY "Users can view organization access permissions" ON organization_access_permissions
FOR SELECT USING (
  auth.uid() = user_id 
  OR has_role(auth.uid(), 'super_user') 
  OR has_role(auth.uid(), 'org_admin')
);

-- ============================================================================
-- ORGANIZATION MANAGEMENT SETTINGS
-- ============================================================================
DROP POLICY IF EXISTS "Admins can insert organization management settings" ON organization_management_settings;
CREATE POLICY "Admins can insert organization management settings" ON organization_management_settings
FOR INSERT WITH CHECK (
  has_role(auth.uid(), 'super_user') OR has_role(auth.uid(), 'org_admin')
);

DROP POLICY IF EXISTS "Admins can update organization management settings" ON organization_management_settings;
CREATE POLICY "Admins can update organization management settings" ON organization_management_settings
FOR UPDATE USING (
  has_role(auth.uid(), 'super_user') OR has_role(auth.uid(), 'org_admin')
);

DROP POLICY IF EXISTS "Users can view their organization management settings" ON organization_management_settings;
CREATE POLICY "Users can view their organization management settings" ON organization_management_settings
FOR SELECT USING (
  organization_id IN (
    SELECT organization_id FROM profiles WHERE id = auth.uid()
  )
  OR has_role(auth.uid(), 'super_user')
);

-- ============================================================================
-- PAYMENT INTEGRATIONS
-- ============================================================================
DROP POLICY IF EXISTS "Admin can manage payment integrations" ON payment_integrations;
CREATE POLICY "Admin can manage payment integrations" ON payment_integrations
FOR ALL USING (
  has_role(auth.uid(), 'super_user') OR has_role(auth.uid(), 'org_admin')
);

-- ============================================================================
-- PERMISSIONS
-- ============================================================================
DROP POLICY IF EXISTS "Super users can manage permissions" ON permissions;
CREATE POLICY "Super users can manage permissions" ON permissions
FOR ALL USING (
  has_role(auth.uid(), 'super_user')
);

-- ============================================================================
-- POPULATION HEALTH EVENTS
-- ============================================================================
DROP POLICY IF EXISTS "Organization members can manage events" ON population_health_events;
CREATE POLICY "Organization members can manage events" ON population_health_events
FOR ALL USING (
  organization_id IN (
    SELECT organization_id FROM profiles WHERE id = auth.uid()
  )
  OR has_role(auth.uid(), 'super_user')
  OR has_role(auth.uid(), 'org_admin')
);

-- ============================================================================
-- PYTORCH DERMATOLOGY MODELS
-- ============================================================================
DROP POLICY IF EXISTS "Admins can manage PyTorch dermatology models" ON pytorch_dermatology_models;
CREATE POLICY "Admins can manage PyTorch dermatology models" ON pytorch_dermatology_models
FOR ALL USING (
  has_role(auth.uid(), 'super_user') OR has_role(auth.uid(), 'org_admin')
);

-- ============================================================================
-- PYTORCH ECG MODELS
-- ============================================================================
DROP POLICY IF EXISTS "Admins can manage PyTorch ECG models" ON pytorch_ecg_models;
CREATE POLICY "Admins can manage PyTorch ECG models" ON pytorch_ecg_models
FOR ALL USING (
  has_role(auth.uid(), 'super_user') OR has_role(auth.uid(), 'org_admin')
);

-- ============================================================================
-- REAL WORLD VALIDATION DATA
-- ============================================================================
DROP POLICY IF EXISTS "Super users can manage validation data" ON real_world_validation_data;
CREATE POLICY "Super users can manage validation data" ON real_world_validation_data
FOR ALL USING (
  has_role(auth.uid(), 'super_user')
);

-- ============================================================================
-- REGIONAL PRICING
-- ============================================================================
DROP POLICY IF EXISTS "Admin can manage regional pricing" ON regional_pricing;
CREATE POLICY "Admin can manage regional pricing" ON regional_pricing
FOR ALL USING (
  has_role(auth.uid(), 'super_user') OR has_role(auth.uid(), 'org_admin')
);

DROP POLICY IF EXISTS "Admin can read pricing data" ON regional_pricing;
CREATE POLICY "Admin can read pricing data" ON regional_pricing
FOR SELECT USING (
  has_role(auth.uid(), 'super_user') OR has_role(auth.uid(), 'org_admin')
);

-- ============================================================================
-- ROLE BASED CONSENT DEFAULTS
-- ============================================================================
DROP POLICY IF EXISTS "Super users and org admins can manage role defaults" ON role_based_consent_defaults;
CREATE POLICY "Super users and org admins can manage role defaults" ON role_based_consent_defaults
FOR ALL USING (
  has_role(auth.uid(), 'super_user') OR has_role(auth.uid(), 'org_admin')
);

-- ============================================================================
-- ROLE PAGE PERMISSIONS
-- ============================================================================
DROP POLICY IF EXISTS "Only admins can manage role page permissions" ON role_page_permissions;
CREATE POLICY "Only admins can manage role page permissions" ON role_page_permissions
FOR ALL USING (
  has_role(auth.uid(), 'super_user') OR has_role(auth.uid(), 'org_admin')
);

-- ============================================================================
-- ROLE TAB PERMISSIONS
-- ============================================================================
DROP POLICY IF EXISTS "Only admins can manage role tab permissions" ON role_tab_permissions;
CREATE POLICY "Only admins can manage role tab permissions" ON role_tab_permissions
FOR ALL USING (
  has_role(auth.uid(), 'super_user') OR has_role(auth.uid(), 'org_admin')
);

-- ============================================================================
-- SERVICE CATALOG
-- ============================================================================
DROP POLICY IF EXISTS "Admin can manage service catalog" ON service_catalog;
CREATE POLICY "Admin can manage service catalog" ON service_catalog
FOR ALL USING (
  has_role(auth.uid(), 'super_user') OR has_role(auth.uid(), 'org_admin')
);

DROP POLICY IF EXISTS "Admin can read service catalog" ON service_catalog;
CREATE POLICY "Admin can read service catalog" ON service_catalog
FOR SELECT USING (
  has_role(auth.uid(), 'super_user') OR has_role(auth.uid(), 'org_admin')
);

-- ============================================================================
-- SYNTHETIC COGNITIVE TRAINING DATA
-- ============================================================================
DROP POLICY IF EXISTS "Org admin and super user can delete synthetic cognitive data" ON synthetic_cognitive_training_data;
CREATE POLICY "Org admin and super user can delete synthetic cognitive data" ON synthetic_cognitive_training_data
FOR DELETE USING (
  has_role(auth.uid(), 'super_user') OR has_role(auth.uid(), 'org_admin')
);

DROP POLICY IF EXISTS "Org admin and super user can insert synthetic cognitive data" ON synthetic_cognitive_training_data;
CREATE POLICY "Org admin and super user can insert synthetic cognitive data" ON synthetic_cognitive_training_data
FOR INSERT WITH CHECK (
  has_role(auth.uid(), 'super_user') OR has_role(auth.uid(), 'org_admin')
);

DROP POLICY IF EXISTS "Org admin and super user can update synthetic cognitive data" ON synthetic_cognitive_training_data;
CREATE POLICY "Org admin and super user can update synthetic cognitive data" ON synthetic_cognitive_training_data
FOR UPDATE USING (
  has_role(auth.uid(), 'super_user') OR has_role(auth.uid(), 'org_admin')
);

-- ============================================================================
-- SYNTHETIC DERMATOLOGY TRAINING DATA
-- ============================================================================
DROP POLICY IF EXISTS "Org admin and super user can delete synthetic dermatology data" ON synthetic_dermatology_training_data;
CREATE POLICY "Org admin and super user can delete synthetic dermatology data" ON synthetic_dermatology_training_data
FOR DELETE USING (
  has_role(auth.uid(), 'super_user') OR has_role(auth.uid(), 'org_admin')
);

DROP POLICY IF EXISTS "Org admin and super user can insert synthetic dermatology data" ON synthetic_dermatology_training_data;
CREATE POLICY "Org admin and super user can insert synthetic dermatology data" ON synthetic_dermatology_training_data
FOR INSERT WITH CHECK (
  has_role(auth.uid(), 'super_user') OR has_role(auth.uid(), 'org_admin')
);

DROP POLICY IF EXISTS "Org admin and super user can update synthetic dermatology data" ON synthetic_dermatology_training_data;
CREATE POLICY "Org admin and super user can update synthetic dermatology data" ON synthetic_dermatology_training_data
FOR UPDATE USING (
  has_role(auth.uid(), 'super_user') OR has_role(auth.uid(), 'org_admin')
);

-- ============================================================================
-- SYNTHETIC LIFESTYLE TRAINING DATA
-- ============================================================================
DROP POLICY IF EXISTS "Org admin and super user can delete synthetic lifestyle data" ON synthetic_lifestyle_training_data;
CREATE POLICY "Org admin and super user can delete synthetic lifestyle data" ON synthetic_lifestyle_training_data
FOR DELETE USING (
  has_role(auth.uid(), 'super_user') OR has_role(auth.uid(), 'org_admin')
);

DROP POLICY IF EXISTS "Org admin and super user can insert synthetic lifestyle data" ON synthetic_lifestyle_training_data;
CREATE POLICY "Org admin and super user can insert synthetic lifestyle data" ON synthetic_lifestyle_training_data
FOR INSERT WITH CHECK (
  has_role(auth.uid(), 'super_user') OR has_role(auth.uid(), 'org_admin')
);

DROP POLICY IF EXISTS "Org admin and super user can update synthetic lifestyle data" ON synthetic_lifestyle_training_data;
CREATE POLICY "Org admin and super user can update synthetic lifestyle data" ON synthetic_lifestyle_training_data
FOR UPDATE USING (
  has_role(auth.uid(), 'super_user') OR has_role(auth.uid(), 'org_admin')
);

-- ============================================================================
-- SYNTHETIC SYMPTOM TRAINING DATA
-- ============================================================================
DROP POLICY IF EXISTS "Org admin and super user can delete synthetic symptom data" ON synthetic_symptom_training_data;
CREATE POLICY "Org admin and super user can delete synthetic symptom data" ON synthetic_symptom_training_data
FOR DELETE USING (
  has_role(auth.uid(), 'super_user') OR has_role(auth.uid(), 'org_admin')
);

DROP POLICY IF EXISTS "Org admin and super user can insert synthetic symptom data" ON synthetic_symptom_training_data;
CREATE POLICY "Org admin and super user can insert synthetic symptom data" ON synthetic_symptom_training_data
FOR INSERT WITH CHECK (
  has_role(auth.uid(), 'super_user') OR has_role(auth.uid(), 'org_admin')
);

DROP POLICY IF EXISTS "Org admin and super user can update synthetic symptom data" ON synthetic_symptom_training_data;
CREATE POLICY "Org admin and super user can update synthetic symptom data" ON synthetic_symptom_training_data
FOR UPDATE USING (
  has_role(auth.uid(), 'super_user') OR has_role(auth.uid(), 'org_admin')
);

-- ============================================================================
-- THRESHOLD ALERTS
-- ============================================================================
DROP POLICY IF EXISTS "Healthcare providers can manage alerts" ON threshold_alerts;
CREATE POLICY "Healthcare providers can manage alerts" ON threshold_alerts
FOR ALL USING (
  has_role(auth.uid(), 'physician')
  OR has_role(auth.uid(), 'nurse')
  OR has_role(auth.uid(), 'medical_provider')
  OR has_role(auth.uid(), 'super_user')
);

DROP POLICY IF EXISTS "Physicians and nurses can view all alerts" ON threshold_alerts;
CREATE POLICY "Physicians and nurses can view all alerts" ON threshold_alerts
FOR SELECT USING (
  has_role(auth.uid(), 'physician')
  OR has_role(auth.uid(), 'nurse')
  OR has_role(auth.uid(), 'medical_provider')
  OR has_role(auth.uid(), 'super_user')
);

-- ============================================================================
-- TRIAL PATIENT SETTINGS (FIXED: using user_id instead of patient_id)
-- ============================================================================
DROP POLICY IF EXISTS "Org admins can manage trial patient settings" ON trial_patient_settings;
CREATE POLICY "Org admins can manage trial patient settings" ON trial_patient_settings
FOR ALL USING (
  has_role(auth.uid(), 'org_admin') OR has_role(auth.uid(), 'super_user')
);

DROP POLICY IF EXISTS "Users can view trial patient settings" ON trial_patient_settings;
CREATE POLICY "Users can view trial patient settings" ON trial_patient_settings
FOR SELECT USING (
  auth.uid() = user_id
  OR has_role(auth.uid(), 'org_admin')
  OR has_role(auth.uid(), 'super_user')
);

-- ============================================================================
-- TRIAL USER PERMISSIONS
-- ============================================================================
DROP POLICY IF EXISTS "Org admins can manage trial user permissions" ON trial_user_permissions;
CREATE POLICY "Org admins can manage trial user permissions" ON trial_user_permissions
FOR ALL USING (
  has_role(auth.uid(), 'org_admin') OR has_role(auth.uid(), 'super_user')
);

DROP POLICY IF EXISTS "Super users can manage trial user permissions" ON trial_user_permissions;
CREATE POLICY "Super users can manage trial user permissions" ON trial_user_permissions
FOR ALL USING (
  has_role(auth.uid(), 'super_user')
);

DROP POLICY IF EXISTS "Users can view their own trial permissions" ON trial_user_permissions;
CREATE POLICY "Users can view their own trial permissions" ON trial_user_permissions
FOR SELECT USING (
  auth.uid() = user_id
  OR has_role(auth.uid(), 'org_admin')
  OR has_role(auth.uid(), 'super_user')
);