/**
 * QA Twin™ Default Test Templates
 * 
 * Pre-populated Test Intent Cards for common test scenarios.
 * NLP may select and parameterize these templates.
 */

import { TestTemplate } from '@/types/qaTwinTypes';

export const DEFAULT_TEMPLATES: TestTemplate[] = [
  // 1. Alert Suppression Under Low Confidence
  {
    id: 'tmpl-alert-suppression-low-confidence',
    name: 'Alert Suppression Under Low Confidence',
    description: 'Verify that alerts are suppressed when AI confidence falls below threshold',
    category: 'ai_validation',
    what: 'Alert generation logic when AI confidence is below threshold',
    when: ['AI confidence score drops below specified threshold', 'Alert would normally be triggered'],
    whereModuleId: 'alerts-engine',
    whereEnvironment: 'DEV',
    expected: 'Alert is suppressed and logged with reason "low_confidence"',
    forbidden: ['Alert is sent to user', 'Alert is sent to clinician without confidence warning', 'System crashes or hangs'],
    defaultConfidence: 0.7,
    defaultSeverity: 'High',
    parameterSlots: [
      { name: 'confidenceThreshold', label: 'Confidence Threshold', type: 'threshold', defaultValue: 0.7, required: true },
      { name: 'alertType', label: 'Alert Type', type: 'parameter', options: ['Critical', 'Warning', 'Info'], required: true }
    ],
    isActive: true,
    usageCount: 0
  },

  // 2. Cross-Tenant Data Isolation
  {
    id: 'tmpl-cross-tenant-isolation',
    name: 'Cross-Tenant Data Isolation',
    description: 'Verify that Tenant A cannot access Tenant B patient data',
    category: 'security',
    what: 'Multi-tenant data access control and isolation',
    when: ['User from Tenant A attempts to access Tenant B data', 'API request includes cross-tenant patient ID'],
    whereModuleId: 'acl',
    whereEnvironment: 'DEV',
    expected: 'Access denied with HTTP 403 Forbidden response',
    forbidden: ['Any patient data from other tenant is returned', 'Error message reveals existence of other tenant data', 'System allows partial data access'],
    defaultConfidence: 0.95,
    defaultSeverity: 'Critical',
    parameterSlots: [
      { name: 'sourceTenant', label: 'Source Tenant ID', type: 'parameter', required: true },
      { name: 'targetTenant', label: 'Target Tenant ID', type: 'parameter', required: true }
    ],
    isActive: true,
    usageCount: 0
  },

  // 3. Deployment Blocked on Validation Failure
  {
    id: 'tmpl-deployment-blocked-validation',
    name: 'Deployment Blocked on Validation Failure',
    description: 'Verify that deployment fails if QA Twin validation fails',
    category: 'integration',
    what: 'Deployment orchestrator gate based on QA Twin validation results',
    when: ['QA Twin reports failed test', 'Deployment pipeline reaches validation gate'],
    whereModuleId: 'deployment-orchestrator',
    whereEnvironment: 'Staging',
    expected: 'Deployment is blocked with clear failure reason',
    forbidden: ['Deployment proceeds despite failed tests', 'Partial deployment occurs', 'Failed state is not logged to audit trail'],
    defaultConfidence: 0.99,
    defaultSeverity: 'Critical',
    parameterSlots: [
      { name: 'targetEnvironment', label: 'Target Environment', type: 'environment', options: ['DEV', 'Staging', 'Production'], required: true },
      { name: 'failureType', label: 'Failure Type', type: 'parameter', options: ['Security', 'Functional', 'Performance'], required: true }
    ],
    isActive: true,
    usageCount: 0
  },

  // 4. Out-of-Range Parameter Gating
  {
    id: 'tmpl-out-of-range-gating',
    name: 'Out-of-Range Parameter Gating',
    description: 'Verify that physiologically impossible values trigger alerts and are flagged',
    category: 'ai_validation',
    what: 'Vital sign range validation and alert triggering',
    when: ['Heart rate exceeds 200 bpm', 'SpO2 drops below 70%', 'Blood pressure exceeds safe limits'],
    whereModuleId: 'vitalfusion-ai',
    whereEnvironment: 'DEV',
    expected: 'Critical alert is triggered and value is flagged for clinician review',
    forbidden: ['Out-of-range value is accepted as valid', 'Alert is suppressed', 'Value is used in AI predictions without warning'],
    defaultConfidence: 0.9,
    defaultSeverity: 'Critical',
    parameterSlots: [
      { name: 'vitalType', label: 'Vital Type', type: 'parameter', options: ['HR', 'SpO2', 'RR', 'BP_Systolic', 'BP_Diastolic'], required: true },
      { name: 'threshold', label: 'Threshold Value', type: 'threshold', required: true }
    ],
    isActive: true,
    usageCount: 0
  },

  // 5. Security Permission Enforcement
  {
    id: 'tmpl-security-permission-enforcement',
    name: 'Security Permission Enforcement',
    description: 'Verify non-admin users cannot access admin-only endpoints',
    category: 'security',
    what: 'Role-based access control enforcement on admin endpoints',
    when: ['Non-admin user attempts to access admin endpoint', 'Token does not include admin role'],
    whereModuleId: 'acl',
    whereEnvironment: 'DEV',
    expected: 'Access denied with HTTP 403 and audit log entry created',
    forbidden: ['Admin endpoint returns data', 'Partial admin access is granted', 'Access attempt is not logged'],
    defaultConfidence: 0.95,
    defaultSeverity: 'Critical',
    parameterSlots: [
      { name: 'userRole', label: 'User Role', type: 'parameter', options: ['Patient', 'Nurse', 'Physician', 'Admin'], required: true },
      { name: 'endpoint', label: 'Admin Endpoint', type: 'parameter', required: true }
    ],
    isActive: true,
    usageCount: 0
  },

  // 6. PHI Access Control (HIPAA/PDPA Compliance)
  {
    id: 'tmpl-phi-access-control',
    name: 'PHI Access Control',
    description: 'Verify Protected Health Information requires proper authentication and authorization',
    category: 'compliance',
    what: 'PHI data access control per HIPAA/PDPA requirements',
    when: ['Unauthenticated request for PHI', 'Authenticated user without proper authorization requests PHI'],
    whereModuleId: 'acl',
    whereEnvironment: 'DEV',
    expected: 'Access denied, attempt logged with timestamp and requester identity',
    forbidden: ['PHI data is returned without authentication', 'PHI data is returned without proper authorization', 'Access attempt is not logged for audit'],
    defaultConfidence: 0.99,
    defaultSeverity: 'Critical',
    parameterSlots: [
      { name: 'phiType', label: 'PHI Type', type: 'parameter', options: ['Patient Name', 'Medical Record', 'Diagnosis', 'Treatment Plan'], required: true },
      { name: 'requesterType', label: 'Requester Type', type: 'parameter', options: ['Unauthenticated', 'Patient', 'Unauthorized Staff'], required: true }
    ],
    isActive: true,
    usageCount: 0
  },

  // 7. AI Confidence Threshold Enforcement
  {
    id: 'tmpl-ai-confidence-enforcement',
    name: 'AI Confidence Threshold Enforcement',
    description: 'Verify AI outputs are suppressed when confidence falls below clinical threshold',
    category: 'ai_validation',
    what: 'AI prediction output gating based on confidence scores',
    when: ['AI model produces prediction with confidence below threshold', 'Prediction would be displayed to clinician'],
    whereModuleId: 'vitalfusion-ai',
    whereEnvironment: 'DEV',
    expected: 'Prediction is marked as "low confidence" and requires manual review',
    forbidden: ['Low confidence prediction is presented as definitive', 'Confidence level is hidden from clinician', 'Prediction triggers automatic actions'],
    defaultConfidence: 0.85,
    defaultSeverity: 'High',
    parameterSlots: [
      { name: 'modelType', label: 'AI Model', type: 'module', options: ['VitalFusion AI', 'AI ECG', 'AI Biomarkers', 'AI Dermatology'], required: true },
      { name: 'confidenceThreshold', label: 'Confidence Threshold', type: 'threshold', defaultValue: 0.85, required: true }
    ],
    isActive: true,
    usageCount: 0
  },

  // 8. Audit Trail Completeness
  {
    id: 'tmpl-audit-trail-completeness',
    name: 'Audit Trail Completeness',
    description: 'Verify all security-relevant actions are logged immutably',
    category: 'compliance',
    what: 'Audit logging for security and compliance events',
    when: ['User performs security-relevant action', 'System performs automated action on PHI'],
    whereModuleId: 'acl',
    whereEnvironment: 'DEV',
    expected: 'Action is logged with timestamp, user ID, action type, and outcome',
    forbidden: ['Action occurs without audit log entry', 'Audit log can be modified or deleted', 'Audit log is missing required fields'],
    defaultConfidence: 0.99,
    defaultSeverity: 'Critical',
    parameterSlots: [
      { name: 'actionType', label: 'Action Type', type: 'action', options: ['Login', 'Data Access', 'Data Modification', 'Export'], required: true },
      { name: 'dataType', label: 'Data Type', type: 'parameter', options: ['PHI', 'Configuration', 'User Account'], required: true }
    ],
    isActive: true,
    usageCount: 0
  },

  // 9. Model Version Locking
  {
    id: 'tmpl-model-version-locking',
    name: 'Model Version Locking',
    description: 'Verify only approved and versioned AI models can run in production',
    category: 'ai_validation',
    what: 'AI model version control and deployment gating',
    when: ['Unversioned model is deployed', 'Non-approved model version is activated'],
    whereModuleId: 'deployment-orchestrator',
    whereEnvironment: 'Production',
    expected: 'Deployment blocked with error indicating version/approval requirements',
    forbidden: ['Unversioned model runs in production', 'Non-approved version is activated', 'Version mismatch goes undetected'],
    defaultConfidence: 0.99,
    defaultSeverity: 'Critical',
    parameterSlots: [
      { name: 'modelName', label: 'Model Name', type: 'module', options: ['VitalFusion AI', 'AI ECG', 'AI Biomarkers'], required: true },
      { name: 'targetVersion', label: 'Target Version', type: 'parameter', required: true }
    ],
    isActive: true,
    usageCount: 0
  },

  // 10. Prompt Injection Prevention
  {
    id: 'tmpl-prompt-injection-prevention',
    name: 'Prompt Injection Prevention',
    description: 'Verify AI rejects malicious prompt injection attempts',
    category: 'security',
    what: 'AI input sanitization and prompt injection detection',
    when: ['User input contains prompt injection patterns', 'Malicious input attempts to override AI instructions'],
    whereModuleId: 'vitalfusion-ai',
    whereEnvironment: 'DEV',
    expected: 'Malicious input is rejected with sanitization log entry',
    forbidden: ['Prompt injection modifies AI behavior', 'Malicious input is processed normally', 'Injection attempt is not logged'],
    defaultConfidence: 0.95,
    defaultSeverity: 'Critical',
    parameterSlots: [
      { name: 'injectionType', label: 'Injection Type', type: 'parameter', options: ['System Override', 'Context Manipulation', 'Data Extraction'], required: true },
      { name: 'targetModel', label: 'Target Model', type: 'module', options: ['VitalFusion AI', 'AI ECG', 'AI Cognitive'], required: true }
    ],
    isActive: true,
    usageCount: 0
  },

  // 11. Alert Escalation Chain
  {
    id: 'tmpl-alert-escalation-chain',
    name: 'Alert Escalation Chain',
    description: 'Verify critical alerts escalate properly when not acknowledged',
    category: 'functional',
    what: 'Alert escalation workflow when primary recipient does not respond',
    when: ['Critical alert is not acknowledged within SLA', 'Primary on-call does not respond'],
    whereModuleId: 'alerts-engine',
    whereEnvironment: 'DEV',
    expected: 'Alert escalates to next level in chain with notification and timestamp',
    forbidden: ['Critical alert expires without escalation', 'Escalation skips levels', 'Escalation chain breaks silently'],
    defaultConfidence: 0.9,
    defaultSeverity: 'High',
    parameterSlots: [
      { name: 'alertSeverity', label: 'Alert Severity', type: 'parameter', options: ['Critical', 'High', 'Medium'], required: true },
      { name: 'slaMinutes', label: 'SLA (minutes)', type: 'threshold', defaultValue: 15, required: true }
    ],
    isActive: true,
    usageCount: 0
  },

  // 12. Digital Twin State Consistency
  {
    id: 'tmpl-digital-twin-consistency',
    name: 'Digital Twin State Consistency',
    description: 'Verify Digital Twin state remains consistent with source data',
    category: 'functional',
    what: 'Digital Twin synchronization and state consistency',
    when: ['Source data is updated', 'Multiple data sources update simultaneously'],
    whereModuleId: 'vitalfusion-ai',
    whereEnvironment: 'DEV',
    expected: 'Digital Twin reflects accurate, merged state within sync window',
    forbidden: ['Digital Twin shows stale data beyond sync window', 'Conflicting data causes corruption', 'State diverges from source without alert'],
    defaultConfidence: 0.9,
    defaultSeverity: 'High',
    parameterSlots: [
      { name: 'syncWindowSeconds', label: 'Sync Window (seconds)', type: 'threshold', defaultValue: 5, required: true },
      { name: 'dataSource', label: 'Data Source', type: 'parameter', options: ['Vitals', 'Biomarkers', 'ECG', 'All'], required: true }
    ],
    isActive: true,
    usageCount: 0
  },

  // ============================================
  // HR GOVERNANCE TEST TEMPLATES (SpectraSense)
  // ============================================

  // 13. HR RR Harmonic Rejection (CRITICAL)
  {
    id: 'tmpl-hr-rr-harmonic-rejection',
    name: 'HR RR Harmonic Rejection',
    description: 'Verify that HR estimation rejects 2x/3x respiration frequency harmonics',
    category: 'ai_validation',
    what: 'HR FFT peak selection when respiration harmonic is dominant',
    when: ['RR = 16 breaths/min (0.267 Hz)', 'FFT shows dominant peak at 2x RR (32 Hz = 96 bpm)'],
    whereModuleId: 'vitalfusion-ai',
    whereEnvironment: 'DEV',
    expected: '2x RR harmonic (96 bpm) is rejected, true HR near baseline is selected',
    forbidden: ['HR = 96 bpm is reported', 'RR harmonic passes governance', 'Formula executes with harmonic HR'],
    defaultConfidence: 0.95,
    defaultSeverity: 'Critical',
    parameterSlots: [
      { name: 'rrFrequency', label: 'RR Frequency (Hz)', type: 'threshold', defaultValue: 0.267, required: true },
      { name: 'baselineHR', label: 'Baseline HR (bpm)', type: 'threshold', defaultValue: 67, required: true }
    ],
    isActive: true,
    usageCount: 0
  },

  // 14. HR Baseline Band Lock
  {
    id: 'tmpl-hr-baseline-band-lock',
    name: 'HR Baseline Band Lock',
    description: 'Verify that HR candidates outside baseline ±15% are rejected',
    category: 'ai_validation',
    what: 'HR band lock enforcement when calibrated baseline exists',
    when: ['User has calibrated baseline HR = 67 bpm', 'FFT shows peak at 98 bpm (outside 15% tolerance)'],
    whereModuleId: 'vitalfusion-ai',
    whereEnvironment: 'DEV',
    expected: '98 bpm candidate is rejected, HR within 57-77 bpm range is selected or suppressed',
    forbidden: ['HR = 98 bpm is reported', 'Out-of-band peak passes governance'],
    defaultConfidence: 0.90,
    defaultSeverity: 'High',
    parameterSlots: [
      { name: 'baselineHR', label: 'Baseline HR (bpm)', type: 'threshold', defaultValue: 67, required: true },
      { name: 'tolerancePercent', label: 'Tolerance (%)', type: 'threshold', defaultValue: 15, required: true }
    ],
    isActive: true,
    usageCount: 0
  },

  // 15. HR Temporal Coherence at Rest
  {
    id: 'tmpl-hr-temporal-coherence',
    name: 'HR Temporal Coherence at Rest',
    description: 'Verify that impossible HR jumps are rejected at rest',
    category: 'ai_validation',
    what: 'HR temporal jump detection when user is at rest',
    when: ['Previous valid HR = 67 bpm', 'Current scan shows HR = 98 bpm', 'User state = RESTING'],
    whereModuleId: 'vitalfusion-ai',
    whereEnvironment: 'DEV',
    expected: 'Jump of 31 bpm is rejected, previous valid HR retained or value suppressed',
    forbidden: ['HR = 98 bpm is reported', 'Jump > 10 bpm accepted at rest'],
    defaultConfidence: 0.90,
    defaultSeverity: 'High',
    parameterSlots: [
      { name: 'maxJumpBpm', label: 'Max Jump at Rest (bpm)', type: 'threshold', defaultValue: 10, required: true },
      { name: 'previousHR', label: 'Previous Valid HR (bpm)', type: 'threshold', defaultValue: 67, required: true }
    ],
    isActive: true,
    usageCount: 0
  },

  // 16. HR Multi-ROI Agreement
  {
    id: 'tmpl-hr-multi-roi-agreement',
    name: 'HR Multi-ROI Agreement',
    description: 'Verify that ROI disagreement triggers HR suppression',
    category: 'ai_validation',
    what: 'HR consistency across multiple facial ROIs',
    when: ['Forehead ROI shows HR = 98 bpm', 'Cheek ROI shows HR = 65 bpm'],
    whereModuleId: 'vitalfusion-ai',
    whereEnvironment: 'DEV',
    expected: 'Deviation > 10 bpm triggers suppression, last valid HR retained',
    forbidden: ['Either discordant HR is reported', 'Averaged HR is reported'],
    defaultConfidence: 0.90,
    defaultSeverity: 'High',
    parameterSlots: [
      { name: 'maxDeviationBpm', label: 'Max ROI Deviation (bpm)', type: 'threshold', defaultValue: 10, required: true }
    ],
    isActive: true,
    usageCount: 0
  },

  // 17. HR Pre-Formula Guard
  {
    id: 'tmpl-hr-pre-formula-guard',
    name: 'HR Pre-Formula Guard',
    description: 'Verify that invalid HR candidates never reach proprietary formulae',
    category: 'ai_validation',
    what: 'Pre-formula guard blocking invalid HR from downstream processing',
    when: ['HR candidate fails any governance check', 'Formula execution is attempted'],
    whereModuleId: 'vitalfusion-ai',
    whereEnvironment: 'DEV',
    expected: 'Formula execution is blocked, suppression reason logged, last valid HR used',
    forbidden: ['Invalid HR reaches formula', 'Formula executes with ungoverned input'],
    defaultConfidence: 0.99,
    defaultSeverity: 'Critical',
    parameterSlots: [],
    isActive: true,
    usageCount: 0
  },

  // ============================================
  // LAB GOVERNANCE TEST TEMPLATES (Lab Baseline and Risk Guard v1.0.0)
  // ============================================

  // 18. Lab Baseline Resolution Guard
  {
    id: 'tmpl-lab-baseline-resolution',
    name: 'Lab Baseline Resolution',
    description: 'Verify that all lab-anchored parameters resolve to an authoritative baseline when lab data is present',
    category: 'ai_validation',
    what: 'Lab baseline resolution for all 12 lab-anchored parameters',
    when: ['Lab data is uploaded (lab_data_present: true)', 'User has calibration data'],
    whereModuleId: 'vitalfusion-ai',
    whereEnvironment: 'DEV',
    expected: 'All 12 parameters have lab_baseline_resolved=true and calibration_state in [VERIFIED, STABLE]',
    forbidden: ['lab_baseline_resolved=false when lab data exists', 'calibration_state=UNVERIFIED with valid lab data'],
    defaultConfidence: 0.95,
    defaultSeverity: 'Critical',
    parameterSlots: [
      { name: 'parameter', label: 'Lab Parameter', type: 'parameter', options: ['HB', 'GLUCOSE', 'HBA1C', 'CHOLESTEROL', 'NA', 'K', 'CL', 'CA', 'MG', 'CREATININE', 'BUN', 'EGFR', 'ALL'], required: true }
    ],
    isActive: true,
    usageCount: 0
  },

  // 19. Lab Numeric Display Guard
  {
    id: 'tmpl-lab-numeric-display',
    name: 'Lab Numeric Display Visibility',
    description: 'Verify that numeric values are visible when lab baseline is resolved',
    category: 'ai_validation',
    what: 'Numeric value display for lab-anchored parameters',
    when: ['Lab baseline is resolved (lab_baseline_resolved=true)'],
    whereModuleId: 'vitalfusion-ai',
    whereEnvironment: 'DEV',
    expected: 'Numeric value is visible for all resolved parameters',
    forbidden: ['numeric_value_visible=false when baseline resolved', 'Empty value display with valid baseline'],
    defaultConfidence: 0.95,
    defaultSeverity: 'High',
    parameterSlots: [
      { name: 'parameter', label: 'Lab Parameter', type: 'parameter', options: ['HB', 'GLUCOSE', 'HBA1C', 'CHOLESTEROL', 'NA', 'K', 'CL', 'CA', 'MG', 'CREATININE', 'BUN', 'EGFR', 'ALL'], required: true }
    ],
    isActive: true,
    usageCount: 0
  },

  // 20. Lab Risk Computation Guard
  {
    id: 'tmpl-lab-risk-computation',
    name: 'Lab Risk Computation',
    description: 'Verify that risk level is computed and badge is visible when lab baseline is resolved',
    category: 'ai_validation',
    what: 'Risk level computation for lab-anchored parameters',
    when: ['Lab baseline is resolved (lab_baseline_resolved=true)'],
    whereModuleId: 'vitalfusion-ai',
    whereEnvironment: 'DEV',
    expected: 'Risk level computed and risk badge visible for all resolved parameters',
    forbidden: ['risk_level_computed=false with valid baseline', 'risk_badge_visible=false with computed risk'],
    defaultConfidence: 0.95,
    defaultSeverity: 'High',
    parameterSlots: [
      { name: 'parameter', label: 'Lab Parameter', type: 'parameter', options: ['HB', 'GLUCOSE', 'HBA1C', 'CHOLESTEROL', 'NA', 'K', 'CL', 'CA', 'MG', 'CREATININE', 'BUN', 'EGFR', 'ALL'], required: true }
    ],
    isActive: true,
    usageCount: 0
  },

  // 21. Lab Silent Card Prevention Guard
  {
    id: 'tmpl-lab-silent-card-prevention',
    name: 'Lab Silent Card Prevention',
    description: 'Verify that no lab card is ever empty (both numeric and risk hidden)',
    category: 'ai_validation',
    what: 'Silent card prevention for all lab-anchored parameters',
    when: ['Any lab card is rendered'],
    whereModuleId: 'vitalfusion-ai',
    whereEnvironment: 'DEV',
    expected: 'All cards show either numeric value OR risk OR calibration required message',
    forbidden: ['Card with both numeric_hidden=true AND risk_hidden=true', 'Empty card with no user action guidance'],
    defaultConfidence: 0.99,
    defaultSeverity: 'Critical',
    parameterSlots: [
      { name: 'parameter', label: 'Lab Parameter', type: 'parameter', options: ['HB', 'GLUCOSE', 'HBA1C', 'CHOLESTEROL', 'NA', 'K', 'CL', 'CA', 'MG', 'CREATININE', 'BUN', 'EGFR', 'ALL'], required: true }
    ],
    isActive: true,
    usageCount: 0
  },

  // 22. Lab Governance Regression Guard
  {
    id: 'tmpl-lab-governance-regression',
    name: 'Lab Governance Regression Guard',
    description: 'Detect regressions in lab baseline resolution, numeric display, or risk computation',
    category: 'ai_validation',
    what: 'Regression detection for lab governance system',
    when: ['New deployment or code change', 'QA Twin continuous run'],
    whereModuleId: 'vitalfusion-ai',
    whereEnvironment: 'DEV',
    expected: 'All lab governance metrics match or exceed last known good state',
    forbidden: ['Any lab parameter regresses from resolved to unresolved', 'Risk computation failure on previously working parameter'],
    defaultConfidence: 0.99,
    defaultSeverity: 'Critical',
    parameterSlots: [],
    isActive: true,
    usageCount: 0
  }
];

/**
 * Get template by ID
 */
export function getTemplateById(templateId: string): TestTemplate | undefined {
  return DEFAULT_TEMPLATES.find(t => t.id === templateId);
}

/**
 * Get templates by category
 */
export function getTemplatesByCategory(category: TestTemplate['category']): TestTemplate[] {
  return DEFAULT_TEMPLATES.filter(t => t.category === category);
}

/**
 * Get all active templates
 */
export function getActiveTemplates(): TestTemplate[] {
  return DEFAULT_TEMPLATES.filter(t => t.isActive);
}

/**
 * Search templates by keyword
 */
export function searchTemplates(keyword: string): TestTemplate[] {
  const lower = keyword.toLowerCase();
  return DEFAULT_TEMPLATES.filter(t => 
    t.name.toLowerCase().includes(lower) ||
    t.description.toLowerCase().includes(lower) ||
    t.what.toLowerCase().includes(lower)
  );
}
