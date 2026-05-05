/**
 * AcuVital RBAC Permissions Matrix
 * 
 * Defines what each role can do within AcuVital One.
 * Core principle: No role can view patient vitals without patient-granted consent.
 */

export type AcuVitalRole = 'patient' | 'senior' | 'physician' | 'nurse' | 'org_admin' | 'super_user';

export type PermissionValue = boolean | 'consent_required' | 'consent_required_configurable';

export interface RolePermissions {
  // Self data access
  view_own_data: boolean;
  
  // Consent management
  grant_consent: boolean;
  revoke_consent: boolean;
  request_consent: boolean;
  
  // Other patient data access
  view_others_data: PermissionValue;
  annotate_data: PermissionValue;
  export_data: PermissionValue;
  
  // Audit access
  view_own_audit_trail: boolean;
  view_patient_audit_trail: PermissionValue;
  view_org_audit_metadata: boolean;
  
  // Admin capabilities
  manage_users: boolean;
  manage_integrations: boolean;
  configure_org_settings: boolean;
  review_emergency_access: boolean;
  
  // Emergency access
  can_request_emergency: boolean;
  
  // AI features
  view_ai_insights: PermissionValue;
  opt_in_ai_training: boolean;
}

/**
 * Permission matrix for AcuVital One
 * HIPAA/PDPA compliant role definitions
 */
export const ACUVITAL_PERMISSIONS: Record<AcuVitalRole, RolePermissions> = {
  patient: {
    view_own_data: true,
    grant_consent: true,
    revoke_consent: true,
    request_consent: false,
    view_others_data: false,
    annotate_data: false,
    export_data: true, // Own data only
    view_own_audit_trail: true,
    view_patient_audit_trail: false,
    view_org_audit_metadata: false,
    manage_users: false,
    manage_integrations: false,
    configure_org_settings: false,
    review_emergency_access: false,
    can_request_emergency: false,
    view_ai_insights: true, // Own insights
    opt_in_ai_training: true,
  },
  
  senior: {
    // Same as patient - seniors are patients
    view_own_data: true,
    grant_consent: true,
    revoke_consent: true,
    request_consent: false,
    view_others_data: false,
    annotate_data: false,
    export_data: true,
    view_own_audit_trail: true,
    view_patient_audit_trail: false,
    view_org_audit_metadata: false,
    manage_users: false,
    manage_integrations: false,
    configure_org_settings: false,
    review_emergency_access: false,
    can_request_emergency: false,
    view_ai_insights: true,
    opt_in_ai_training: true,
  },
  
  physician: {
    view_own_data: false,
    grant_consent: false,
    revoke_consent: false,
    request_consent: true,
    view_others_data: 'consent_required',
    annotate_data: 'consent_required',
    export_data: 'consent_required',
    view_own_audit_trail: true,
    view_patient_audit_trail: 'consent_required',
    view_org_audit_metadata: false,
    manage_users: false,
    manage_integrations: false,
    configure_org_settings: false,
    review_emergency_access: false,
    can_request_emergency: true,
    view_ai_insights: 'consent_required',
    opt_in_ai_training: false,
  },
  
  nurse: {
    view_own_data: false,
    grant_consent: false,
    revoke_consent: false,
    request_consent: true,
    view_others_data: 'consent_required',
    annotate_data: 'consent_required_configurable', // Can be disabled by org
    export_data: false, // Nurses cannot export
    view_own_audit_trail: true,
    view_patient_audit_trail: false,
    view_org_audit_metadata: false,
    manage_users: false,
    manage_integrations: false,
    configure_org_settings: false,
    review_emergency_access: false,
    can_request_emergency: true,
    view_ai_insights: 'consent_required',
    opt_in_ai_training: false,
  },
  
  org_admin: {
    view_own_data: false,
    grant_consent: false,
    revoke_consent: false,
    request_consent: false,
    view_others_data: false, // NEVER - zero PHI access
    annotate_data: false,
    export_data: false,
    view_own_audit_trail: true,
    view_patient_audit_trail: false,
    view_org_audit_metadata: true, // Metadata only, no PHI
    manage_users: true,
    manage_integrations: true,
    configure_org_settings: true,
    review_emergency_access: true,
    can_request_emergency: false,
    view_ai_insights: false,
    opt_in_ai_training: false,
  },
  
  super_user: {
    view_own_data: true,
    grant_consent: true,
    revoke_consent: true,
    request_consent: true,
    view_others_data: 'consent_required', // Still requires consent!
    annotate_data: 'consent_required',
    export_data: 'consent_required',
    view_own_audit_trail: true,
    view_patient_audit_trail: true,
    view_org_audit_metadata: true,
    manage_users: true,
    manage_integrations: true,
    configure_org_settings: true,
    review_emergency_access: true,
    can_request_emergency: true,
    view_ai_insights: 'consent_required',
    opt_in_ai_training: true,
  },
};

/**
 * Check if a role has a specific permission
 */
export function hasPermission(
  role: AcuVitalRole,
  permission: keyof RolePermissions
): PermissionValue {
  return ACUVITAL_PERMISSIONS[role]?.[permission] ?? false;
}

/**
 * Check if permission requires consent
 */
export function requiresConsent(permissionValue: PermissionValue): boolean {
  return permissionValue === 'consent_required' || permissionValue === 'consent_required_configurable';
}

/**
 * Determine primary role from user's roles array
 * Priority: physician > nurse > org_admin > patient > senior
 */
export function determinePrimaryRole(roles: string[]): AcuVitalRole {
  if (roles.includes('super_user')) return 'super_user';
  if (roles.includes('physician')) return 'physician';
  if (roles.includes('nurse')) return 'nurse';
  if (roles.includes('org_admin')) return 'org_admin';
  if (roles.includes('patient')) return 'patient';
  if (roles.includes('senior')) return 'senior';
  return 'patient'; // Default to patient
}

/**
 * Get display name for role
 */
export function getRoleDisplayName(role: AcuVitalRole): string {
  const names: Record<AcuVitalRole, string> = {
    patient: 'Patient',
    senior: 'Senior',
    physician: 'Physician',
    nurse: 'Nurse',
    org_admin: 'Organization Admin',
    super_user: 'Super User',
  };
  return names[role] || role;
}

/**
 * Vital categories that can be consented
 */
export const VITAL_CATEGORIES = [
  { id: 'vitals', label: 'Core Vitals', description: 'Heart rate, SpO₂, blood pressure, respiration' },
  { id: 'metabolic', label: 'Metabolic', description: 'Glucose, HbA1c, cholesterol, hemoglobin' },
  { id: 'electrolytes', label: 'Electrolytes', description: 'Sodium, potassium, calcium, magnesium' },
  { id: 'renal', label: 'Renal', description: 'Creatinine, BUN, eGFR' },
  { id: 'neuro', label: 'Neuro & Circadian', description: 'Stress index, cognitive markers' },
  { id: 'respiratory', label: 'Respiratory', description: 'Respiratory rate, oxygen metrics' },
] as const;

export type VitalCategory = typeof VITAL_CATEGORIES[number]['id'];
