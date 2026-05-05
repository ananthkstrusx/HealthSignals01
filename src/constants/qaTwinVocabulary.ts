/**
 * QA Twin™ Domain Vocabulary Lock
 * 
 * QA Twin™ must only accept known vocabulary.
 * If an unknown term is detected, prompt the user with closest valid options.
 * Do NOT proceed silently with unknown terms.
 */

// Module category type
export type ModuleCategory = 
  | 'Main' | 'HealthLens' | 'Senior Care' | 'Health Signals' 
  | 'Advanced AI' | 'Research AI' | 'Medical Services' 
  | 'Organization' | 'Health Data' | 'Data Input' 
  | 'Interoperability' | 'Controls' | 'Settings';

export interface QAModuleEntry {
  id: string;
  name: string;
  category: ModuleCategory;
}

// Complete module catalog aligned with GIDC
export const ALL_QA_MODULES: QAModuleEntry[] = [
  // Main
  { id: 'dashboard', name: 'Dashboard', category: 'Main' },
  { id: 'forecura-monitoring', name: 'Forecura Monitoring', category: 'Main' },

  // HealthLens
  { id: 'healthlens-patient', name: 'HealthLens (Patient)', category: 'HealthLens' },
  { id: 'healthlens-clinician', name: 'HealthLens (Clinician)', category: 'HealthLens' },
  { id: 'healthlens-org-admin', name: 'HealthLens (Org Admin)', category: 'HealthLens' },

  // Senior Care
  { id: 'sc-healthlens-senior', name: 'HealthLens (Senior)', category: 'Senior Care' },
  { id: 'sc-healthlens-clinician', name: 'SC HealthLens (Clinician)', category: 'Senior Care' },
  { id: 'sc-healthlens-family', name: 'HealthLens (Family)', category: 'Senior Care' },
  { id: 'sc-healthlens-org-admin', name: 'SC HealthLens (Org Admin)', category: 'Senior Care' },
  { id: 'sc-ai-nudging', name: 'AI Nudging & Behavioral', category: 'Senior Care' },

  // Health Signals
  { id: 'acuvital-one', name: 'AcuVital One', category: 'Health Signals' },
  { id: 'acurhythm', name: 'AcuRhythm', category: 'Health Signals' },
  { id: 'patient-profile', name: 'Patient Profile', category: 'Health Signals' },
  { id: 'pti-main', name: 'PhysioTrace™', category: 'Health Signals' },
  { id: 'cphi', name: 'Preventive Health Intelligence (CPHI)', category: 'Health Signals' },
  { id: 'clinical-oversight', name: 'Clinical Oversight', category: 'Health Signals' },
  { id: 'ai-governance', name: 'AI Governance', category: 'Health Signals' },
  { id: 'neurocognitive-engine', name: 'NeuroCognitive Engine', category: 'Health Signals' },

  // Advanced AI
  { id: 'twinsphere', name: 'Forecura TwinSphere', category: 'Advanced AI' },
  { id: 'twinsphere-ctm', name: 'TwinSphere CTM', category: 'Advanced AI' },
  { id: 'vitalfusion-dev', name: 'Forecura Vytalynx (Dev)', category: 'Advanced AI' },
  { id: 'ai-biomarkers', name: 'AI Biomarkers', category: 'Advanced AI' },
  { id: 'ai-disease-progression', name: 'AI Disease Progression', category: 'Advanced AI' },
  { id: 'ai-dermatology', name: 'Forecura AI Dermatology', category: 'Advanced AI' },
  { id: 'ai-neuro-psychiatry', name: 'AI Neuro Psychiatry', category: 'Advanced AI' },
  { id: 'ai-genomics', name: 'AI Genomics & Precision Medicine', category: 'Advanced AI' },
  { id: 'ai-cancer-intel', name: 'AI Cancer Intelligence', category: 'Advanced AI' },
  { id: 'ai-wound', name: 'AI Wound Management', category: 'Advanced AI' },
  { id: 'ai-crew-health', name: 'AI Crew Health & Aviation', category: 'Advanced AI' },
  { id: 'ai-respiratory', name: 'Forecura AI Respiratory Dynamics', category: 'Advanced AI' },
  { id: 'ai-ecg', name: 'Forecura AI ECG', category: 'Advanced AI' },
  { id: 'acuvital-multi', name: 'AcuVital Multi (CLM)', category: 'Advanced AI' },
  { id: 'circadian-rhythm', name: 'Circadian Rhythm Intelligence', category: 'Advanced AI' },
  { id: 'ai-multi-cancer', name: 'Multi-Cancer Detection', category: 'Advanced AI' },

  // Research AI
  { id: 'ai-wellbeing-score', name: 'AI Well Being Score', category: 'Research AI' },
  { id: 'ai-optical-anthropometry', name: 'Optical Anthropometry (ZROAP™)', category: 'Research AI' },
  { id: 'ai-cardiovascular', name: 'AI Cardiovascular Intelligence', category: 'Research AI' },
  { id: 'ai-cardio-bio-age', name: 'Cardio-Bio Age Assessment', category: 'Research AI' },
  { id: 'ai-document-intelligence', name: 'AI Document Intelligence', category: 'Research AI' },
  { id: 'ai-imaging', name: 'AI Imaging', category: 'Research AI' },
  { id: 'ai-cognitive', name: 'AI Cognitive Assessment (CAS++)', category: 'Research AI' },
  { id: 'ai-lifestyle', name: 'AI Lifestyle', category: 'Research AI' },
  { id: 'ai-symptoms', name: 'AI Symptoms', category: 'Research AI' },
  { id: 'ai-eye-analysis', name: 'AI Eye Analysis', category: 'Research AI' },
  { id: 'ai-asd-360', name: 'AI ASD 360°', category: 'Research AI' },
  { id: 'ai-nudging-rewards', name: 'AI Nudging & Rewards', category: 'Research AI' },
  { id: 'ai-avatar', name: 'AI Avatar', category: 'Research AI' },

  // Medical Services
  { id: 'medical-team', name: 'Medical Team', category: 'Medical Services' },
  { id: 'appointments', name: 'Appointments', category: 'Medical Services' },
  { id: 'health-data-ms', name: 'Health Data', category: 'Medical Services' },
  { id: 'threshold-management', name: 'Threshold Management', category: 'Medical Services' },
  { id: 'provider-dashboard', name: 'Provider / Employer Dashboard', category: 'Medical Services' },
  { id: 'video-teleconsultation', name: 'Video Teleconsultation', category: 'Medical Services' },
  { id: 'forecura-teams', name: 'Forecura–Teams Integration', category: 'Medical Services' },
  { id: 'rpm-ccm', name: 'RPM & CCM', category: 'Medical Services' },
  { id: 'reports', name: 'Reports', category: 'Medical Services' },
  { id: 'nce-medical', name: 'NeuroCognitive Engine (Medical)', category: 'Medical Services' },

  // Organization
  { id: 'org-settings', name: 'Organization Settings', category: 'Organization' },
  { id: 'members', name: 'Members', category: 'Organization' },
  { id: 'audit-logs', name: 'Audit Logs', category: 'Organization' },
  { id: 'notifications-manager', name: 'Notifications Manager', category: 'Organization' },
  { id: 'multi-tenant', name: 'Multi-Tenant Settings', category: 'Organization' },

  // Health Data
  { id: 'health-dashboard', name: 'Health Dashboard', category: 'Health Data' },
  { id: 'health-prescreening', name: 'Health Prescreening', category: 'Health Data' },
  { id: 'clinical-data', name: 'Clinical Data', category: 'Health Data' },
  { id: 'diagnostic-data', name: 'Diagnostic Data', category: 'Health Data' },
  { id: 'medications-treatments', name: 'Medications & Treatments', category: 'Health Data' },
  { id: 'wearables-data', name: 'Wearables Data', category: 'Health Data' },
  { id: 'device-data', name: 'Medical Device Data', category: 'Health Data' },

  // Data Input
  { id: 'emr-integration', name: 'EMR Integration', category: 'Data Input' },
  { id: 'manual-entry', name: 'Manual Entry', category: 'Data Input' },
  { id: 'wearable-sync', name: 'Wearable Sync', category: 'Data Input' },

  // Interoperability
  { id: 'interop-emr', name: 'EMR Integration', category: 'Interoperability' },
  { id: 'interop-data-sync', name: 'Data Sync', category: 'Interoperability' },
  { id: 'interop-wearables', name: 'Wearables & Devices', category: 'Interoperability' },

  // Controls
  { id: 'account-security', name: 'Account Security', category: 'Controls' },
  { id: 'rbac', name: 'Access Management (RBAC)', category: 'Controls' },
  { id: 'permissions-dashboard', name: 'Permissions Dashboard', category: 'Controls' },
  { id: 'ai-deployments', name: 'AI Deployments (GIDC)', category: 'Controls' },
  { id: 'qa-twin', name: 'Forecura QA Twin', category: 'Controls' },
  { id: 'tenant-deployment', name: 'Tenant Deployment', category: 'Controls' },

  // Settings
  { id: 'settings-profile', name: 'Patient Profile', category: 'Settings' },
  { id: 'regional-settings', name: 'Regional Settings', category: 'Settings' },
  { id: 'terms-conditions', name: 'Terms & Conditions', category: 'Settings' },
  { id: 'payment-services', name: 'Payment Services', category: 'Settings' },
  { id: 'payment-settings', name: 'Payment Settings', category: 'Settings' },
  { id: 'subscriptions', name: 'Subscriptions', category: 'Settings' },
];

// Derived constants
export const KNOWN_MODULES = ALL_QA_MODULES.map(m => m.name) as unknown as readonly string[];

export type KnownModule = string;

// Module ID mapping
export const MODULE_ID_MAP: Record<string, string> = Object.fromEntries(
  ALL_QA_MODULES.map(m => [m.name, m.id])
);

// Reverse lookup
export const MODULE_NAME_MAP: Record<string, string> = Object.fromEntries(
  ALL_QA_MODULES.map(m => [m.id, m.name])
);

// Get modules grouped by category
export function getModulesByCategory(): Record<ModuleCategory, QAModuleEntry[]> {
  const grouped: Record<string, QAModuleEntry[]> = {};
  for (const mod of ALL_QA_MODULES) {
    if (!grouped[mod.category]) grouped[mod.category] = [];
    grouped[mod.category].push(mod);
  }
  return grouped as Record<ModuleCategory, QAModuleEntry[]>;
}

// Known parameters (biomarkers, vitals, etc.)
export const KNOWN_PARAMETERS = [
  'HR', 'RR', 'HRV', 'SpO2', 'Blood Pressure', 'Systolic BP', 'Diastolic BP',
  'Confidence Score', 'Hemoglobin', 'Glucose', 'Blood Glucose', 'HbA1c',
  'Cholesterol', 'Total Cholesterol', 'HDL', 'LDL', 'Triglycerides',
  'Bilirubin', 'Creatinine', 'Albumin', 'ECG Signal', 'QRS Duration',
  'PR Interval', 'QT Interval', 'Melanin Index', 'Fitzpatrick Type',
  'STPI Score', 'Risk Score', 'CAS++ Score', 'SLCQ Score', 'HSSI Score'
] as const;

export type KnownParameter = typeof KNOWN_PARAMETERS[number];

// Known actions that can be tested
export const KNOWN_ACTIONS = [
  'Alert', 'Suppress', 'Escalate', 'Block Deployment', 'Trigger Notification',
  'Log Audit', 'Grant Access', 'Deny Access', 'Validate Input', 'Generate Report',
  'Save Reading', 'Calculate Score', 'Run Inference', 'Update Model', 'Refresh Data'
] as const;

export type KnownAction = typeof KNOWN_ACTIONS[number];

// Known severities
export const KNOWN_SEVERITIES = ['Low', 'Medium', 'High', 'Critical'] as const;
export type KnownSeverity = typeof KNOWN_SEVERITIES[number];

// Known environments
export const KNOWN_ENVIRONMENTS = ['DEV', 'Test', 'Staging', 'Production'] as const;
export type KnownEnvironment = typeof KNOWN_ENVIRONMENTS[number];

// Comprehensive keyword mappings for NLP slot-filling (all 80+ modules)
export const MODULE_KEYWORDS: Record<string, string[]> = {
  'Dashboard': ['dashboard', 'home', 'main page', 'overview'],
  'Forecura Monitoring': ['monitoring', 'bedside', 'device', 'real-time', 'continuous'],
  'HealthLens (Patient)': ['healthlens', 'patient lens', 'patient view', 'patient health'],
  'HealthLens (Clinician)': ['clinician lens', 'clinician view', 'doctor view'],
  'HealthLens (Org Admin)': ['org admin lens', 'admin health', 'organization health'],
  'HealthLens (Senior)': ['senior lens', 'senior view', 'elderly health'],
  'SC HealthLens (Clinician)': ['senior clinician', 'sc clinician'],
  'HealthLens (Family)': ['family lens', 'family view', 'caregiver view'],
  'SC HealthLens (Org Admin)': ['sc org admin', 'senior org admin'],
  'AI Nudging & Behavioral': ['nudging', 'behavioral', 'nudge', 'behavior change'],
  'AcuVital One': ['acuvital', 'acuvital one', 'spectrasense', 'vitals', 'rppg', 'biomarker scan', 'face scan'],
  'AcuRhythm': ['acurhythm', 'rhythm', 'cardiac rhythm'],
  'Patient Profile': ['patient profile', 'profile', 'patient info'],
  'PhysioTrace™': ['physiotrace', 'pti', 'physiological trace'],
  'Preventive Health Intelligence (CPHI)': ['cphi', 'preventive health', 'preventive intelligence'],
  'Clinical Oversight': ['clinical oversight', 'oversight', 'clinical review'],
  'AI Governance': ['ai governance', 'governance', 'model governance'],
  'NeuroCognitive Engine': ['neurocognitive', 'nce', 'brain engine', 'cognitive engine'],
  'Forecura TwinSphere': ['twinsphere', 'twin sphere', 'digital twin', 'physiology model'],
  'TwinSphere CTM': ['ctm', 'clinical twin', 'twin ctm'],
  'Forecura Vytalynx (Dev)': ['vytalynx', 'vitalfusion', 'vital fusion'],
  'AI Biomarkers': ['biomarkers', 'biomarker', 'hemoglobin', 'glucose', 'cholesterol', 'blood test'],
  'AI Disease Progression': ['disease progression', 'disease forecast', 'prognosis'],
  'Forecura AI Dermatology': ['dermatology', 'skin', 'derma', 'rash', 'lesion', 'mole'],
  'AI Neuro Psychiatry': ['neuro psychiatry', 'psychiatry', 'mental health ai'],
  'AI Genomics & Precision Medicine': ['genomics', 'genetic', 'dna', 'gene', 'genome', 'precision medicine'],
  'AI Cancer Intelligence': ['cancer', 'oncology', 'tumor', 'malignant', 'carcinoma'],
  'AI Wound Management': ['wound', 'wound care', 'wound management'],
  'AI Crew Health & Aviation': ['crew health', 'aviation', 'pilot health', 'crew'],
  'Forecura AI Respiratory Dynamics': ['respiratory', 'breathing', 'lung', 'respiration', 'frde', 'breath'],
  'Forecura AI ECG': ['ecg', 'ekg', 'electrocardiogram', 'heart rhythm', 'cardiac', 'arrhythmia'],
  'AcuVital Multi (CLM)': ['acuvital multi', 'clm', 'multi vital'],
  'Circadian Rhythm Intelligence': ['circadian', 'circadian rhythm', 'sleep cycle', 'chronobiology'],
  'Multi-Cancer Detection': ['multi cancer', 'multi-cancer', 'cancer detection'],
  'AI Well Being Score': ['wellbeing', 'well being', 'wellbeing score'],
  'Optical Anthropometry (ZROAP™)': ['anthropometry', 'zroap', 'body measurement', 'optical'],
  'AI Cardiovascular Intelligence': ['cardiovascular', 'heart intelligence', 'cardio ai'],
  'Cardio-Bio Age Assessment': ['bio age', 'cardio bio age', 'biological age'],
  'AI Document Intelligence': ['document intelligence', 'document ai', 'ocr'],
  'AI Imaging': ['imaging', 'medical imaging', 'radiology ai'],
  'AI Cognitive Assessment (CAS++)': ['cognitive', 'mental', 'brain', 'memory', 'cognition', 'cas++'],
  'AI Lifestyle': ['lifestyle', 'lifestyle ai', 'habits'],
  'AI Symptoms': ['symptoms', 'symptom checker', 'symptom ai'],
  'AI Eye Analysis': ['eye analysis', 'ophthalmology', 'eye', 'retina', 'vision'],
  'AI ASD 360°': ['asd', 'autism', 'asd 360'],
  'AI Nudging & Rewards': ['nudging rewards', 'rewards', 'gamification'],
  'AI Avatar': ['avatar', 'ai avatar', 'digital avatar'],
  'Medical Team': ['medical team', 'care team', 'doctors', 'physicians'],
  'Appointments': ['appointment', 'scheduling', 'booking'],
  'Health Data': ['health data', 'medical records', 'health records'],
  'Threshold Management': ['threshold', 'alert threshold', 'limits'],
  'Provider / Employer Dashboard': ['provider dashboard', 'employer dashboard', 'provider'],
  'Video Teleconsultation': ['teleconsultation', 'telemedicine', 'video call', 'telehealth'],
  'Forecura–Teams Integration': ['teams', 'microsoft teams', 'forecura teams'],
  'RPM & CCM': ['rpm', 'ccm', 'remote patient monitoring', 'chronic care'],
  'Reports': ['reports', 'reporting', 'analytics'],
  'NeuroCognitive Engine (Medical)': ['nce medical', 'neurocognitive medical'],
  'Organization Settings': ['org settings', 'organization settings'],
  'Members': ['members', 'staff', 'users', 'team members'],
  'Audit Logs': ['audit logs', 'audit trail', 'activity log'],
  'Notifications Manager': ['notifications', 'notification manager', 'alerts manager'],
  'Multi-Tenant Settings': ['multi-tenant', 'tenant', 'tenancy'],
  'Health Dashboard': ['health dashboard', 'health vault', 'health overview'],
  'Health Prescreening': ['prescreening', 'pre-screening', 'health screening'],
  'Clinical Data': ['clinical data', 'clinical records'],
  'Diagnostic Data': ['diagnostic data', 'diagnostics', 'lab results'],
  'Medications & Treatments': ['medications', 'treatments', 'prescriptions', 'drugs'],
  'Wearables Data': ['wearables', 'wearable data', 'fitbit', 'apple watch'],
  'Medical Device Data': ['device data', 'medical device', 'iot health'],
  'EMR Integration': ['emr', 'ehr', 'electronic medical record', 'epic', 'fhir'],
  'Manual Entry': ['manual entry', 'data entry', 'manual input'],
  'Wearable Sync': ['wearable sync', 'device sync', 'sync wearable'],
  'Data Sync': ['data sync', 'synchronization', 'data exchange'],
  'Wearables & Devices': ['wearables devices', 'connected devices'],
  'Account Security': ['account security', 'login security', 'mfa', '2fa'],
  'Access Management (RBAC)': ['acl', 'access control', 'permission', 'role', 'rbac', 'authorization'],
  'Permissions Dashboard': ['permissions', 'permissions dashboard', 'access dashboard'],
  'AI Deployments (GIDC)': ['gidc', 'ai deployments', 'deployment control'],
  'Forecura QA Twin': ['qa twin', 'qa', 'testing', 'quality assurance'],
  'Tenant Deployment': ['tenant deployment', 'org deployment', 'tenant deploy'],
  'Patient Profile (Settings)': ['my profile', 'user profile', 'profile settings'],
  'Regional Settings': ['regional', 'locale', 'language', 'timezone'],
  'Terms & Conditions': ['terms', 'conditions', 'legal', 'tos'],
  'Payment Services': ['payment', 'billing', 'pay'],
  'Payment Settings': ['payment settings', 'billing settings'],
  'Subscriptions': ['subscription', 'plan', 'pricing'],
};

export const PARAMETER_KEYWORDS: Record<string, string[]> = {
  'HR': ['heart rate', 'pulse', 'bpm', 'heartbeat'],
  'RR': ['respiratory rate', 'breathing rate', 'breaths per minute'],
  'HRV': ['heart rate variability', 'hrv', 'rmssd', 'sdnn'],
  'SpO2': ['oxygen', 'spo2', 'saturation', 'o2'],
  'Confidence Score': ['confidence', 'accuracy', 'certainty', 'reliability'],
  'Blood Glucose': ['glucose', 'blood sugar', 'glycemia'],
  'Hemoglobin': ['hemoglobin', 'hb', 'hgb', 'blood count'],
  'Cholesterol': ['cholesterol', 'lipid', 'fat']
};

export const ACTION_KEYWORDS: Record<string, string[]> = {
  'Alert': ['alert', 'warn', 'notify', 'flag'],
  'Suppress': ['suppress', 'hide', 'mute', 'silence', 'block alert'],
  'Escalate': ['escalate', 'urgent', 'priority', 'critical alert'],
  'Block Deployment': ['block', 'prevent', 'stop deployment', 'halt release'],
  'Deny Access': ['deny', 'reject', 'forbid', 'block access'],
  'Grant Access': ['grant', 'allow', 'permit', 'authorize']
};

export const SEVERITY_KEYWORDS: Record<string, string[]> = {
  'Low': ['low', 'minor', 'cosmetic', 'trivial'],
  'Medium': ['medium', 'moderate', 'standard', 'normal'],
  'High': ['high', 'important', 'significant', 'serious'],
  'Critical': ['critical', 'severe', 'emergency', 'life-threatening', 'urgent']
};

// AI test suggestions by category
export const AI_TEST_SUGGESTIONS: Record<ModuleCategory, string[]> = {
  'Main': [
    'Test dashboard data loading and rendering for all widget types',
    'Verify real-time monitoring data refresh and alert display',
  ],
  'HealthLens': [
    'Verify patient health summary loads correctly with all vital categories',
    'Test role-based data visibility: patient vs clinician vs org admin',
  ],
  'Senior Care': [
    'Test senior-specific alert thresholds and caregiver notifications',
    'Verify AI nudging behavioral recommendations accuracy and consent',
  ],
  'Health Signals': [
    'Test AcuVital One confidence threshold enforcement at 0.85 minimum',
    'Verify PhysioTrace drift detection flags when signal quality drops below SQI threshold',
    'Test CPHI preventive health score calculation accuracy against clinical baselines',
  ],
  'Advanced AI': [
    'Test AI model confidence score must exceed 0.85 for clinical display',
    'Verify drift detection triggers alert when feature distribution shifts > 2σ',
    'Test input validation rejects malformed or adversarial inputs',
    'Verify model output suppression when confidence below threshold',
  ],
  'Research AI': [
    'Test research AI outputs display "Estimation Only" disclaimer',
    'Verify AI model does not produce diagnostic language in outputs',
    'Test wellbeing score calculation with edge-case inputs',
  ],
  'Medical Services': [
    'Test appointment scheduling RBAC for patient vs physician roles',
    'Verify teleconsultation session audit trail creation',
    'Test threshold management saves and applies new alert limits correctly',
  ],
  'Organization': [
    'Test organization settings save and propagate to all members',
    'Verify audit log captures all admin actions with correct timestamps',
    'Test multi-tenant isolation: org A cannot see org B data',
  ],
  'Health Data': [
    'Test health dashboard data aggregation across all vital categories',
    'Verify clinical data export complies with HIPAA de-identification rules',
    'Test medication interaction alerts trigger correctly',
  ],
  'Data Input': [
    'Test EMR integration FHIR data mapping accuracy',
    'Verify manual entry validation rejects out-of-range vital values',
    'Test wearable sync handles intermittent connectivity gracefully',
  ],
  'Interoperability': [
    'Test EMR data sync round-trip integrity',
    'Verify wearable device pairing and data ingestion flow',
  ],
  'Controls': [
    'Test RBAC enforcement: unauthorized role cannot access admin routes',
    'Verify GIDC blocks direct Dev→Prod deployment path',
    'Test QA Twin rejects incomplete Test Intent Cards',
    'Verify account lockout after 5 failed login attempts',
  ],
  'Settings': [
    'Test regional settings locale change updates all date/time formats',
    'Verify payment integration processes test transaction correctly',
    'Test subscription plan change takes effect immediately',
  ],
};

// Validation functions
export function isKnownModule(term: string): boolean {
  const normalized = term.toLowerCase().trim();
  return ALL_QA_MODULES.some(m => m.name.toLowerCase() === normalized) ||
         Object.values(MODULE_KEYWORDS).some(keywords => 
           keywords.some(k => normalized.includes(k))
         );
}

export function isKnownParameter(term: string): boolean {
  const normalized = term.toLowerCase().trim();
  return KNOWN_PARAMETERS.some(p => p.toLowerCase() === normalized) ||
         Object.values(PARAMETER_KEYWORDS).some(keywords => 
           keywords.some(k => normalized.includes(k))
         );
}

export function isKnownAction(term: string): boolean {
  const normalized = term.toLowerCase().trim();
  return KNOWN_ACTIONS.some(a => a.toLowerCase() === normalized) ||
         Object.values(ACTION_KEYWORDS).some(keywords => 
           keywords.some(k => normalized.includes(k))
         );
}

export function isKnownSeverity(term: string): boolean {
  const normalized = term.toLowerCase().trim();
  return KNOWN_SEVERITIES.some(s => s.toLowerCase() === normalized) ||
         Object.values(SEVERITY_KEYWORDS).some(keywords => 
           keywords.some(k => normalized.includes(k))
         );
}

export function isKnownEnvironment(term: string): boolean {
  const normalized = term.toLowerCase().trim();
  return KNOWN_ENVIRONMENTS.some(e => e.toLowerCase() === normalized);
}

// Find closest matches using simple string similarity
export function findClosestMatches(term: string, vocabulary: readonly string[], maxResults: number = 3): string[] {
  const normalized = term.toLowerCase().trim();
  
  const scored = vocabulary.map(item => {
    const itemLower = item.toLowerCase();
    let score = 0;
    if (itemLower === normalized) score += 100;
    if (itemLower.startsWith(normalized)) score += 50;
    if (itemLower.includes(normalized)) score += 30;
    const commonChars = normalized.split('').filter(c => itemLower.includes(c)).length;
    score += commonChars * 2;
    const lengthDiff = Math.abs(item.length - term.length);
    score -= lengthDiff;
    return { item, score };
  });
  
  return scored
    .filter(s => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, maxResults)
    .map(s => s.item);
}

// Resolve term to canonical vocabulary
export function resolveToKnownModule(term: string): string | null {
  const normalized = term.toLowerCase().trim();
  
  const directMatch = ALL_QA_MODULES.find(m => m.name.toLowerCase() === normalized);
  if (directMatch) return directMatch.name;
  
  for (const [module, keywords] of Object.entries(MODULE_KEYWORDS)) {
    if (keywords.some(k => normalized.includes(k))) {
      return module;
    }
  }
  
  return null;
}

export function resolveToKnownParameter(term: string): string | null {
  const normalized = term.toLowerCase().trim();
  const directMatch = KNOWN_PARAMETERS.find(p => p.toLowerCase() === normalized);
  if (directMatch) return directMatch;
  for (const [param, keywords] of Object.entries(PARAMETER_KEYWORDS)) {
    if (keywords.some(k => normalized.includes(k))) return param;
  }
  return null;
}

export function resolveToKnownAction(term: string): string | null {
  const normalized = term.toLowerCase().trim();
  const directMatch = KNOWN_ACTIONS.find(a => a.toLowerCase() === normalized);
  if (directMatch) return directMatch;
  for (const [action, keywords] of Object.entries(ACTION_KEYWORDS)) {
    if (keywords.some(k => normalized.includes(k))) return action;
  }
  return null;
}

export function resolveToKnownSeverity(term: string): string | null {
  const normalized = term.toLowerCase().trim();
  const directMatch = KNOWN_SEVERITIES.find(s => s.toLowerCase() === normalized);
  if (directMatch) return directMatch;
  for (const [severity, keywords] of Object.entries(SEVERITY_KEYWORDS)) {
    if (keywords.some(k => normalized.includes(k))) return severity;
  }
  return null;
}

// Combined domain vocabulary for UI components
export const DOMAIN_VOCABULARY = {
  modules: ALL_QA_MODULES.map(m => ({ id: m.id, name: m.name, category: m.category })),
  parameters: KNOWN_PARAMETERS,
  actions: KNOWN_ACTIONS,
  severities: KNOWN_SEVERITIES,
  environments: KNOWN_ENVIRONMENTS
};
