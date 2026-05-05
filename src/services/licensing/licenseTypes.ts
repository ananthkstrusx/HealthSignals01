/**
 * License Types and Interfaces for Forecura Dual Licensing System
 * Supports both offline (air-gapped) and online (runtime) deployments
 */

export type LicenseType = 'offline_perpetual' | 'offline_term' | 'runtime_subscription';
export type DeploymentMode = 'offline' | 'online' | 'hybrid';
export type SecurityProfile = 'standard' | 'hipaa' | 'pdpa_malaysia' | 'air_gapped';
export type LicenseEventType = 
  | 'license_validated' | 'license_expired' | 'license_renewed' | 'license_activated'
  | 'key_created' | 'key_revoked' | 'key_rotated' | 'key_rate_limited'
  | 'offline_sync' | 'compliance_check' | 'hardware_mismatch' | 'clock_drift_detected'
  | 'grace_period_entered' | 'grace_period_expired' | 'module_access_denied';

export interface OfflineLicense {
  version: string;
  licenseId: string;
  organizationId: string;
  organizationName: string;
  licenseType: LicenseType;
  deploymentMode: DeploymentMode;
  securityProfile: SecurityProfile;
  enabledModules: string[];
  maxUsers: number;
  maxConcurrentScans: number;
  hardwareBindings: string[];
  issuedAt: string;
  validFrom: string;
  validUntil: string;
  gracePeriodDays: number;
  issuer: string;
  checksum: string;
  signature: string; // Ed25519 signature of the license payload
}

export interface RuntimeKey {
  keyId: string;
  keyPrefix: string;
  keyName?: string;
  organizationId: string;
  environment: 'production' | 'staging' | 'development';
  permissions: string[];
  rateLimitPerMinute: number;
  dailyQuota: number;
  monthlyQuota: number;
  expiresAt: string | null;
  createdAt: string;
}

export interface LicenseValidationResult {
  valid: boolean;
  mode: DeploymentMode;
  licenseType: LicenseType;
  organizationId: string;
  organizationName?: string;
  enabledModules: string[];
  restrictions: {
    maxUsers: number;
    maxConcurrentScans: number;
  };
  securityProfile: SecurityProfile;
  expiresAt: string;
  daysRemaining: number;
  inGracePeriod: boolean;
  gracePeriodDaysRemaining?: number;
  quotaStatus?: {
    dailyUsed: number;
    dailyLimit: number;
    monthlyUsed: number;
    monthlyLimit: number;
  };
  errors: string[];
  warnings: string[];
}

export interface LicenseAuditEvent {
  eventType: LicenseEventType;
  organizationId?: string;
  licenseId?: string;
  runtimeKeyId?: string;
  userId?: string;
  details: Record<string, unknown>;
  deviceFingerprint?: string;
  severity: 'info' | 'warning' | 'error' | 'critical';
}

export interface DeploymentConfig {
  mode: DeploymentMode;
  securityProfile: SecurityProfile;
  offlineCapabilities: {
    localFusionEngine: boolean;
    localLLM: boolean;
    localStorage: boolean;
    syncWhenOnline: boolean;
  };
  licenseInfo: {
    type: LicenseType;
    validUntil: string;
    enabledModules: string[];
  };
  organizationId?: string;
  organizationName?: string;
}

// Module identifiers for licensing
export const FORECURA_MODULES = {
  VITALFUSION_CORE: 'vitalfusion-core',
  VITALFUSION_PROD: 'vitalfusion-prod',
  BIOMARKER_SCAN: 'biomarker-scan',
  MULTI_SCAN: 'multi-scan',
  ECG_ANALYSIS: 'ecg-analysis',
  DERMATOLOGY: 'dermatology-analysis',
  CANCER_INTELLIGENCE: 'cancer-intelligence',
  COGNITIVE_ASSESSMENT: 'cognitive-assessment',
  SENIOR_CARE: 'senior-care',
  DOCUMENT_INTELLIGENCE: 'document-intelligence',
  AGENTIC_AI: 'agentic-ai',
  ENT_ANALYSIS: 'ent-analysis',
  CARDIO_BIO_AGE: 'cardio-bio-age',
  REPORTS: 'agentic-reports',
} as const;

export type ForecuraModule = typeof FORECURA_MODULES[keyof typeof FORECURA_MODULES];

// Default license for development/testing
export const DEFAULT_DEV_LICENSE: Partial<LicenseValidationResult> = {
  valid: true,
  mode: 'online',
  licenseType: 'runtime_subscription',
  enabledModules: Object.values(FORECURA_MODULES),
  restrictions: {
    maxUsers: 100,
    maxConcurrentScans: 10,
  },
  securityProfile: 'standard',
  daysRemaining: 365,
  inGracePeriod: false,
  errors: [],
  warnings: [],
};
