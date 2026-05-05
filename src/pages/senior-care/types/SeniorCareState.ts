export type ViewMode = 'patient' | 'clinician' | 'admin';

export type SeniorCarePanel = 
  // AcuVital One Scan & Analysis
  | 'overview'
  | 'scan'
  | 'signal-quality'
  | 'vitals'
  | 'metabolic'
  | 'pipeline'
  // Senior Care panels
  | 'senior-view'
  | 'health-history'
  | 'senior-consent'
  | 'family-view'
  // Care Management panels
  | 'caregiver-view'
  | 'twinsphere'
  | 'nurse-view'
  | 'admin-panel'
  | 'calibration'
  | 'alerts'
  | 'video-consults'
  // Respiratory Dynamics - Patient
  | 'resp-capture'
  | 'resp-sessions'
  | 'resp-results'
  // Respiratory Dynamics - Caregiver
  | 'resp-cough-intel'
  | 'resp-indices'
  | 'resp-longitudinal'
  | 'resp-sharing'
  | 'resp-physician-review'
  // Respiratory Dynamics - Super User
  | 'resp-ml-training'
  | 'resp-governance'
  // Super User panels
  | 'ml-training'
  | 'auto-train'
  | 'synthetic-data'
  | 'llm-insights'
  // Camera Management
  | 'camera-management'
  // AI Nudging & Behavioral panels
  | 'nudging-hub'
  | 'nudging-specialized'
  | 'nudging-gracelink'
  | 'nudging-compliance'
  | 'nudging-history'
  | 'nudging-fogg'
  | 'nudging-rewards'
  // Caregiver Admin panels
  | 'caregiver-consent-manager'
  | 'caregiver-pending-consents'
  | 'caregiver-audit-log'
  | 'caregiver-consent-center'
  // Caregiver Management panels
  | 'caregiver-enrollment'
  | 'caregiver-bulk-upload'
  | 'caregiver-enrolled-list'
  | 'caregiver-active-list'
  | 'caregiver-family-approvals'
  | 'caregiver-care-team'
  | 'caregiver-messaging'
  // Embedded modules
  | 'acuvital-one'
  | 'physiotrace'
  | 'neurocognitive';
