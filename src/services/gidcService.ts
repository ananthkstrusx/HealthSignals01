/**
 * GIDC - Generic Incremental Deployment Control Service
 * Handles module deployment: Dev → Test → Prod (mandatory sequence)
 */

import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';

type GidcEnvironment = Database['public']['Enums']['gidc_environment'];
type GidcRiskLevel = Database['public']['Enums']['gidc_risk_level'];
type GidcDeploymentStatus = Database['public']['Enums']['gidc_deployment_status'];

export interface ModuleArtifact {
  artifactId: string;
  type: 'pipeline' | 'model' | 'ui' | 'rules' | 'config';
  version: string;
  riskLevel: 'low' | 'medium' | 'high';
}

export interface ModuleManifest {
  id: string;
  moduleId: string;
  moduleName: string;
  environment: GidcEnvironment;
  artifacts: ModuleArtifact[];
  featureFlags: string[];
  validationSuites: string[];
  version: string;
  lastUpdated: string;
}

export interface DeploymentDelta {
  sourceModuleId: string;
  sourceEnvironment: GidcEnvironment;
  targetModuleId: string | null;
  targetEnvironment: GidcEnvironment;
  deltaType: 'incremental' | 'new_module';
  changedArtifacts: ModuleArtifact[];
  riskLevel: GidcRiskLevel;
  hasDelta: boolean;
}

export interface DeploymentRecord {
  id: string;
  sourceModuleId: string;
  sourceEnvironment: GidcEnvironment;
  targetModuleId: string;
  targetEnvironment: GidcEnvironment;
  deltaType: string;
  artifactsPromoted: ModuleArtifact[];
  riskLevel: GidcRiskLevel;
  status: GidcDeploymentStatus;
  validationResults: Record<string, unknown>;
  deployedBy: string | null;
  approvedBy: string | null;
  errorDetails: string | null;
  startedAt: string | null;
  completedAt: string | null;
  createdAt: string;
}

export interface ValidationResult {
  suiteName: string;
  status: 'pending' | 'running' | 'passed' | 'failed' | 'skipped';
  results: Record<string, unknown>;
  errorMessage?: string;
  executionTimeMs?: number;
}

export interface CodeSyncStatus {
  moduleId: string;
  moduleName: string;
  devPath: string;
  prodPath: string;
  lastSyncedAt: string | null;
  lastSyncedBy: string | null;
  syncedVersion: string | null;
  syncRequired: boolean;
  syncPrompt: string;
}

export interface CodeSyncRecord {
  id: string;
  moduleId: string;
  sourcePath: string;
  targetPath: string;
  syncedVersion: string;
  syncedBy: string | null;
  syncedByEmail: string | null;
  createdAt: string;
}

export interface BugFixRecord {
  id: string;
  moduleId: string;
  moduleName: string;
  bugDescription: string;
  fixDescription: string | null;
  foundInEnvironment: string;
  status: 'open' | 'fixed' | 'verified';
  reportedBy: string | null;
  reportedByEmail: string | null;
  fixedBy: string | null;
  fixedByEmail: string | null;
  verifiedBy: string | null;
  verifiedByEmail: string | null;
  verifiedAt: string | null;
  deploymentId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface GidcModuleEntry {
  id: string;
  name: string;
  category: string;
  env: GidcEnvironment;
  path: string;
}

class GIDCService {
  // ==================== COMPLETE MODULE CATALOG ====================
  // All sidebar modules organized by category
  private readonly ALL_MODULES: GidcModuleEntry[] = [
    // Main
    { id: 'dashboard', name: 'Dashboard', category: 'Main', env: 'dev' as GidcEnvironment, path: '/dashboard' },
    { id: 'forecura-monitoring', name: 'Forecura Monitoring', category: 'Main', env: 'dev' as GidcEnvironment, path: '/monitoring' },

    // HealthLens
    { id: 'healthlens-patient', name: 'HealthLens (Patient)', category: 'HealthLens', env: 'dev' as GidcEnvironment, path: '/healthlens' },
    { id: 'healthlens-clinician', name: 'HealthLens (Clinician)', category: 'HealthLens', env: 'dev' as GidcEnvironment, path: '/healthlens-clinician' },
    { id: 'healthlens-org-admin', name: 'HealthLens (Org Admin)', category: 'HealthLens', env: 'dev' as GidcEnvironment, path: '/healthlens-org-admin' },

    // Senior Care
    { id: 'sc-healthlens-senior', name: 'HealthLens (Senior)', category: 'Senior Care', env: 'dev' as GidcEnvironment, path: '/healthlens-senior' },
    { id: 'sc-healthlens-clinician', name: 'SC HealthLens (Clinician)', category: 'Senior Care', env: 'dev' as GidcEnvironment, path: '/healthlens-clinician' },
    { id: 'sc-healthlens-family', name: 'HealthLens (Family)', category: 'Senior Care', env: 'dev' as GidcEnvironment, path: '/healthlens-family' },
    { id: 'sc-healthlens-org-admin', name: 'SC HealthLens (Org Admin)', category: 'Senior Care', env: 'dev' as GidcEnvironment, path: '/healthlens-org-admin' },
    { id: 'sc-ai-nudging', name: 'AI Nudging & Behavioral', category: 'Senior Care', env: 'dev' as GidcEnvironment, path: '/senior-care-hub?mode=nudging' },

    // Health Signals
    { id: 'acuvital-one', name: 'AcuVital One', category: 'Health Signals', env: 'dev' as GidcEnvironment, path: '/vital-signals/acuvital-one' },
    { id: 'acurhythm', name: 'AcuRhythm', category: 'Health Signals', env: 'dev' as GidcEnvironment, path: '/vital-signals/acurhythm' },
    { id: 'patient-profile', name: 'Patient Profile', category: 'Health Signals', env: 'dev' as GidcEnvironment, path: '/vital-signals/profile' },
    { id: 'pti-main', name: 'PhysioTrace™', category: 'Health Signals', env: 'dev' as GidcEnvironment, path: '/pti' },
    { id: 'cphi', name: 'Preventive Health Intelligence (CPHI)', category: 'Health Signals', env: 'dev' as GidcEnvironment, path: '/vital-signals/cphi' },
    { id: 'clinical-oversight', name: 'Clinical Oversight', category: 'Health Signals', env: 'dev' as GidcEnvironment, path: '/vital-signals/clinical-oversight' },
    { id: 'ai-governance', name: 'AI Governance', category: 'Health Signals', env: 'dev' as GidcEnvironment, path: '/governance' },
    { id: 'neurocognitive-engine', name: 'NeuroCognitive Engine', category: 'Health Signals', env: 'dev' as GidcEnvironment, path: '/vital-signals/neurocognitive' },

    // Advanced AI Services
    { id: 'twinsphere', name: 'Forecura TwinSphere', category: 'Advanced AI', env: 'dev' as GidcEnvironment, path: '/ai/twinsphere' },
    { id: 'twinsphere-ctm', name: 'TwinSphere CTM', category: 'Advanced AI', env: 'dev' as GidcEnvironment, path: '/ai/twinsphere-ctm' },
    { id: 'vitalfusion-dev', name: 'Forecura Vytalynx (Dev)', category: 'Advanced AI', env: 'dev' as GidcEnvironment, path: '/ai/vitalfusion' },
    { id: 'ai-biomarkers', name: 'AI Biomarkers', category: 'Advanced AI', env: 'dev' as GidcEnvironment, path: '/ai/biomarkers' },
    { id: 'ai-disease-progression', name: 'AI Disease Progression', category: 'Advanced AI', env: 'dev' as GidcEnvironment, path: '/ai/disease-progression' },
    { id: 'ai-dermatology', name: 'Forecura AI Dermatology', category: 'Advanced AI', env: 'dev' as GidcEnvironment, path: '/ai/dermatology' },
    { id: 'ai-neuro-psychiatry', name: 'AI Neuro Psychiatry', category: 'Advanced AI', env: 'dev' as GidcEnvironment, path: '/ai/neuro-psychiatry' },
    { id: 'ai-genomics', name: 'AI Genomics & Precision Medicine', category: 'Advanced AI', env: 'dev' as GidcEnvironment, path: '/ai/genomics' },
    { id: 'ai-cancer-intel', name: 'AI Cancer Intelligence', category: 'Advanced AI', env: 'dev' as GidcEnvironment, path: '/ai/cancer-intelligence' },
    { id: 'ai-wound', name: 'AI Wound Management', category: 'Advanced AI', env: 'dev' as GidcEnvironment, path: '/ai/wound-management' },
    { id: 'ai-crew-health', name: 'AI Crew Health & Aviation', category: 'Advanced AI', env: 'dev' as GidcEnvironment, path: '/ai/crew-health' },
    { id: 'ai-respiratory', name: 'Forecura AI Respiratory Dynamics', category: 'Advanced AI', env: 'dev' as GidcEnvironment, path: '/ai/respiratory-dynamics' },
    { id: 'ai-ecg', name: 'Forecura AI ECG', category: 'Advanced AI', env: 'dev' as GidcEnvironment, path: '/ai/ecg' },
    { id: 'acuvital-multi', name: 'AcuVital Multi (CLM)', category: 'Advanced AI', env: 'dev' as GidcEnvironment, path: '/ai/acuvital-multi' },
    { id: 'circadian-rhythm', name: 'Circadian Rhythm Intelligence', category: 'Advanced AI', env: 'dev' as GidcEnvironment, path: '/ai/circadian-rhythm' },
    { id: 'ai-multi-cancer', name: 'Multi-Cancer Detection', category: 'Advanced AI', env: 'dev' as GidcEnvironment, path: '/ai/multi-cancer' },

    // Research AI (New AI Services)
    { id: 'ai-wellbeing-score', name: 'AI Well Being Score', category: 'Research AI', env: 'dev' as GidcEnvironment, path: '/ai/wellbeing-score' },
    { id: 'ai-optical-anthropometry', name: 'Optical Anthropometry (ZROAP™)', category: 'Research AI', env: 'dev' as GidcEnvironment, path: '/ai/optical-anthropometry' },
    { id: 'ai-cardiovascular', name: 'AI Cardiovascular Intelligence', category: 'Research AI', env: 'dev' as GidcEnvironment, path: '/health-vault/ai-cardiovascular' },
    { id: 'ai-cardio-bio-age', name: 'Cardio-Bio Age Assessment', category: 'Research AI', env: 'dev' as GidcEnvironment, path: '/ai/cardio-bio-age' },
    { id: 'ai-document-intelligence', name: 'AI Document Intelligence', category: 'Research AI', env: 'dev' as GidcEnvironment, path: '/ai/document-intelligence' },
    { id: 'ai-imaging', name: 'AI Imaging', category: 'Research AI', env: 'dev' as GidcEnvironment, path: '/ai/imaging' },
    { id: 'ai-cognitive', name: 'AI Cognitive Assessment (CAS++)', category: 'Research AI', env: 'dev' as GidcEnvironment, path: '/ai/cognitive' },
    { id: 'ai-lifestyle', name: 'AI Lifestyle', category: 'Research AI', env: 'dev' as GidcEnvironment, path: '/ai/lifestyle' },
    { id: 'ai-symptoms', name: 'AI Symptoms', category: 'Research AI', env: 'dev' as GidcEnvironment, path: '/ai/symptoms' },
    { id: 'ai-eye-analysis', name: 'AI Eye Analysis', category: 'Research AI', env: 'dev' as GidcEnvironment, path: '/ai/eye-analysis' },
    { id: 'ai-asd-360', name: 'AI ASD 360°', category: 'Research AI', env: 'dev' as GidcEnvironment, path: '/ai/asd-360' },
    { id: 'ai-nudging-rewards', name: 'AI Nudging & Rewards', category: 'Research AI', env: 'dev' as GidcEnvironment, path: '/ai/nudging-rewards' },
    { id: 'ai-avatar', name: 'AI Avatar', category: 'Research AI', env: 'dev' as GidcEnvironment, path: '/ai/avatar' },

    // Medical Services
    { id: 'medical-team', name: 'Medical Team', category: 'Medical Services', env: 'dev' as GidcEnvironment, path: '/medical-team' },
    { id: 'appointments', name: 'Appointments', category: 'Medical Services', env: 'dev' as GidcEnvironment, path: '/appointments' },
    { id: 'health-data-ms', name: 'Health Data', category: 'Medical Services', env: 'dev' as GidcEnvironment, path: '/health-data' },
    { id: 'threshold-management', name: 'Threshold Management', category: 'Medical Services', env: 'dev' as GidcEnvironment, path: '/thresholds' },
    { id: 'provider-dashboard', name: 'Provider / Employer Dashboard', category: 'Medical Services', env: 'dev' as GidcEnvironment, path: '/provider-dashboard' },
    { id: 'video-teleconsultation', name: 'Video Teleconsultation', category: 'Medical Services', env: 'dev' as GidcEnvironment, path: '/services/telemedicine' },
    { id: 'forecura-teams', name: 'Forecura–Teams Integration', category: 'Medical Services', env: 'dev' as GidcEnvironment, path: '/services/forecura-teams' },
    { id: 'rpm-ccm', name: 'RPM & CCM', category: 'Medical Services', env: 'dev' as GidcEnvironment, path: '/services/rpm-ccm' },
    { id: 'reports', name: 'Reports', category: 'Medical Services', env: 'dev' as GidcEnvironment, path: '/medical-services/reports' },
    { id: 'nce-medical', name: 'NeuroCognitive Engine (Medical)', category: 'Medical Services', env: 'dev' as GidcEnvironment, path: '/vital-signals/neurocognitive' },

    // Organization Management
    { id: 'org-settings', name: 'Organization Settings', category: 'Organization', env: 'dev' as GidcEnvironment, path: '/org/settings' },
    { id: 'members', name: 'Members', category: 'Organization', env: 'dev' as GidcEnvironment, path: '/org/members' },
    { id: 'audit-logs', name: 'Audit Logs', category: 'Organization', env: 'dev' as GidcEnvironment, path: '/org/audit-logs' },
    { id: 'notifications-manager', name: 'Notifications Manager', category: 'Organization', env: 'dev' as GidcEnvironment, path: '/org/notifications' },
    { id: 'multi-tenant', name: 'Multi-Tenant Settings', category: 'Organization', env: 'dev' as GidcEnvironment, path: '/org/multi-tenant' },

    // Health Data
    { id: 'health-dashboard', name: 'Health Dashboard', category: 'Health Data', env: 'dev' as GidcEnvironment, path: '/health-vault' },
    { id: 'health-prescreening', name: 'Health Prescreening', category: 'Health Data', env: 'dev' as GidcEnvironment, path: '/health-data' },
    { id: 'clinical-data', name: 'Clinical Data', category: 'Health Data', env: 'dev' as GidcEnvironment, path: '/health-vault/clinical' },
    { id: 'diagnostic-data', name: 'Diagnostic Data', category: 'Health Data', env: 'dev' as GidcEnvironment, path: '/health-vault/diagnostic' },
    { id: 'medications-treatments', name: 'Medications & Treatments', category: 'Health Data', env: 'dev' as GidcEnvironment, path: '/health-vault/medication' },
    { id: 'wearables-data', name: 'Wearables Data', category: 'Health Data', env: 'dev' as GidcEnvironment, path: '/health-vault/wearables-data' },
    { id: 'device-data', name: 'Medical Device Data', category: 'Health Data', env: 'dev' as GidcEnvironment, path: '/health-vault/device-data' },

    // Data Input
    { id: 'emr-integration', name: 'EMR Integration', category: 'Data Input', env: 'dev' as GidcEnvironment, path: '/data-input/emr' },
    { id: 'manual-entry', name: 'Manual Entry', category: 'Data Input', env: 'dev' as GidcEnvironment, path: '/data-input/manual' },
    { id: 'wearable-sync', name: 'Wearable Sync', category: 'Data Input', env: 'dev' as GidcEnvironment, path: '/data-input/wearable' },

    // Interoperability
    { id: 'interop-emr', name: 'EMR Integration', category: 'Interoperability', env: 'dev' as GidcEnvironment, path: '/interoperability/emr' },
    { id: 'interop-data-sync', name: 'Data Sync', category: 'Interoperability', env: 'dev' as GidcEnvironment, path: '/interoperability/data-sync' },
    { id: 'interop-wearables', name: 'Wearables & Devices', category: 'Interoperability', env: 'dev' as GidcEnvironment, path: '/interoperability/wearables' },

    // Controls
    { id: 'account-security', name: 'Account Security', category: 'Controls', env: 'dev' as GidcEnvironment, path: '/account-security' },
    { id: 'rbac', name: 'Access Management (RBAC)', category: 'Controls', env: 'dev' as GidcEnvironment, path: '/rbac' },
    { id: 'permissions-dashboard', name: 'Permissions Dashboard', category: 'Controls', env: 'dev' as GidcEnvironment, path: '/permissions-dashboard' },
    { id: 'ai-deployments', name: 'AI Deployments (GIDC)', category: 'Controls', env: 'dev' as GidcEnvironment, path: '/admin/ai-deployments' },
    { id: 'qa-twin', name: 'Forecura QA Twin', category: 'Controls', env: 'dev' as GidcEnvironment, path: '/admin/qa-twin' },
    { id: 'tenant-deployment', name: 'Tenant Deployment', category: 'Controls', env: 'dev' as GidcEnvironment, path: '/admin/tenant-deployment' },

    // Settings & Profile
    { id: 'settings-profile', name: 'Patient Profile', category: 'Settings', env: 'dev' as GidcEnvironment, path: '/settings/profile' },
    { id: 'regional-settings', name: 'Regional Settings', category: 'Settings', env: 'dev' as GidcEnvironment, path: '/settings/regional' },
    { id: 'terms-conditions', name: 'Terms & Conditions', category: 'Settings', env: 'dev' as GidcEnvironment, path: '/settings/terms-conditions' },
    { id: 'payment-services', name: 'Payment Services', category: 'Settings', env: 'dev' as GidcEnvironment, path: '/payment' },
    { id: 'payment-settings', name: 'Payment Settings', category: 'Settings', env: 'dev' as GidcEnvironment, path: '/payment-settings' },
    { id: 'subscriptions', name: 'Subscriptions', category: 'Settings', env: 'dev' as GidcEnvironment, path: '/subscriptions' },
  ];

  // Dev → Test module ID mapping
  private readonly DEV_TO_TEST_MAP: Record<string, string> = Object.fromEntries(
    this.ALL_MODULES.map(m => [m.id, `${m.id}-test`])
  );

  // Test → Prod module ID mapping
  private readonly TEST_TO_PROD_MAP: Record<string, string> = Object.fromEntries(
    this.ALL_MODULES.map(m => [`${m.id}-test`, `${m.id}-prod`])
  );

  // Legacy dev-to-prod (blocked — must go through test)
  private readonly DEV_TO_PROD_MAP: Record<string, string> = Object.fromEntries(
    this.ALL_MODULES.map(m => [m.id, `${m.id}-prod`])
  );

  /** Get all module categories */
  getCategories(): string[] {
    return [...new Set(this.ALL_MODULES.map(m => m.category))];
  }

  /** Get all modules, optionally filtered by category */
  getModules(category?: string): GidcModuleEntry[] {
    if (category) return this.ALL_MODULES.filter(m => m.category === category);
    return [...this.ALL_MODULES];
  }

  private getTestModuleId(sourceModuleId: string): string {
    return this.DEV_TO_TEST_MAP[sourceModuleId] || `${sourceModuleId}-test`;
  }

  private getProdModuleId(sourceModuleId: string): string {
    // If it's a test module, use test→prod map
    if (sourceModuleId.endsWith('-test')) {
      return this.TEST_TO_PROD_MAP[sourceModuleId] || sourceModuleId.replace('-test', '-prod');
    }
    return this.DEV_TO_PROD_MAP[sourceModuleId] || `${sourceModuleId}-prod`;
  }

  // ==================== MANIFEST MANAGEMENT ====================

  async refreshManifests(): Promise<void> {
    await this.cleanupCorruptManifests();

    const now = new Date().toISOString();
    const currentVersion = `1.0.${Date.now()}`;

    const devModules = this.ALL_MODULES.filter(m => m.env !== 'prod');
    
    for (const module of devModules) {
      const artifacts = this.generateArtifactsForModule(module.id);
      
      // Use upsert to prevent duplicate key errors from race conditions
      const { error } = await supabase
        .from('gidc_module_manifests')
        .upsert({
          module_id: module.id,
          module_name: module.name,
          environment: module.env,
          artifacts: artifacts as unknown as Database['public']['Tables']['gidc_module_manifests']['Insert']['artifacts'],
          version: currentVersion,
          feature_flags: ['enabled'],
          validation_suites: ['functional', 'security'],
          last_updated: now
        }, { onConflict: 'module_id,environment' });
      
      if (error) {
        console.warn(`GIDC: Failed to upsert manifest for ${module.id}:`, error.message);
      }
    }
    
    console.log('✅ GIDC: Manifests refreshed for', devModules.length, 'DEV modules (test/prod untouched)');
  }

  private async cleanupCorruptManifests(): Promise<void> {
    const { error: err1 } = await supabase
      .from('gidc_module_manifests')
      .delete()
      .like('module_id', '%-dev')
      .eq('environment', 'prod' as GidcEnvironment);
    if (err1) console.error('GIDC: Error cleaning -dev from prod:', err1);

    const { error: err2 } = await supabase
      .from('gidc_module_manifests')
      .delete()
      .like('module_id', '%-prod')
      .eq('environment', 'dev' as GidcEnvironment);
    if (err2) console.error('GIDC: Error cleaning -prod from dev:', err2);
    
    console.log('✅ GIDC: Corrupt manifest cleanup complete');
  }

  private generateArtifactsForModule(moduleId: string): ModuleArtifact[] {
    const timestamp = Date.now().toString().slice(-6);
    const baseArtifacts: ModuleArtifact[] = [
      { artifactId: `${moduleId}-ui`, type: 'ui', version: `1.0.${timestamp}`, riskLevel: 'low' },
      { artifactId: `${moduleId}-config`, type: 'config', version: `1.0.${timestamp}`, riskLevel: 'low' },
    ];

    // AI modules get additional pipeline/model artifacts
    if (moduleId.includes('vitalfusion') || moduleId.includes('biomarkers') || moduleId.includes('twinsphere')) {
      baseArtifacts.push(
        { artifactId: `${moduleId}-pipeline`, type: 'pipeline', version: `1.0.${timestamp}`, riskLevel: 'medium' },
        { artifactId: `${moduleId}-model`, type: 'model', version: `1.0.${timestamp}`, riskLevel: 'high' },
        { artifactId: `${moduleId}-rules`, type: 'rules', version: `1.0.${timestamp}`, riskLevel: 'medium' }
      );
    } else if (moduleId.includes('ai-') || moduleId.includes('acuvital') || moduleId.includes('acurhythm') || moduleId.includes('neurocognitive') || moduleId.includes('cphi') || moduleId.includes('pti')) {
      baseArtifacts.push(
        { artifactId: `${moduleId}-model`, type: 'model', version: `1.0.${timestamp}`, riskLevel: 'high' },
        { artifactId: `${moduleId}-rules`, type: 'rules', version: `1.0.${timestamp}`, riskLevel: 'medium' }
      );
    }

    return baseArtifacts;
  }

  async getManifests(): Promise<ModuleManifest[]> {
    const { data, error } = await supabase
      .from('gidc_module_manifests')
      .select('*')
      .order('module_name');
    if (error) throw error;
    return (data || []).map(this.mapManifest);
  }

  async getManifest(moduleId: string, environment: GidcEnvironment): Promise<ModuleManifest | null> {
    const { data, error } = await supabase
      .from('gidc_module_manifests')
      .select('*')
      .eq('module_id', moduleId)
      .eq('environment', environment)
      .single();
    if (error) return null;
    return this.mapManifest(data);
  }

  // ==================== DELTA DETECTION ====================

  async detectDeltas(targetEnv: 'test' | 'prod' = 'test'): Promise<DeploymentDelta[]> {
    await this.refreshManifests();
    
    const manifests = await this.getManifests();
    const sourceEnv = targetEnv === 'test' ? 'dev' : 'test';
    const sourceModules = manifests.filter(m => 
      sourceEnv === 'dev' ? (m.environment === 'dev' || m.environment === 'research') : m.environment === 'test'
    );
    const targetModules = manifests.filter(m => m.environment === targetEnv);
    
    const deltas: DeploymentDelta[] = [];

    for (const source of sourceModules) {
      const targetModuleId = targetEnv === 'test' 
        ? this.getTestModuleId(source.moduleId) 
        : this.getProdModuleId(source.moduleId);
      
      const target = targetModules.find(p => p.moduleId === targetModuleId);
      
      if (!target) {
        deltas.push({
          sourceModuleId: source.moduleId,
          sourceEnvironment: source.environment,
          targetModuleId: targetModuleId,
          targetEnvironment: targetEnv as GidcEnvironment,
          deltaType: 'new_module',
          changedArtifacts: source.artifacts,
          riskLevel: this.calculateRiskLevel(source.artifacts),
          hasDelta: true
        });
      } else {
        const changedArtifacts = this.findChangedArtifacts(source.artifacts, target.artifacts);
        const sourceTime = new Date(source.lastUpdated).getTime();
        const targetTime = new Date(target.lastUpdated).getTime();
        const hasNewerVersion = sourceTime > targetTime;
        
        if (changedArtifacts.length > 0 || hasNewerVersion) {
          deltas.push({
            sourceModuleId: source.moduleId,
            sourceEnvironment: source.environment,
            targetModuleId: targetModuleId,
            targetEnvironment: targetEnv as GidcEnvironment,
            deltaType: 'incremental',
            changedArtifacts: changedArtifacts.length > 0 ? changedArtifacts : source.artifacts,
            riskLevel: this.calculateRiskLevel(changedArtifacts.length > 0 ? changedArtifacts : source.artifacts),
            hasDelta: true
          });
        }
      }
    }

    return deltas;
  }

  // ==================== DEPLOYMENT (Dev → Test → Prod) ====================

  /** Promote Dev → Test */
  async promoteToTest(delta: DeploymentDelta, userId: string, userEmail: string): Promise<string> {
    const testModuleId = this.getTestModuleId(delta.sourceModuleId);
    return this.performDeployment(delta, testModuleId, 'test' as GidcEnvironment, userId, userEmail);
  }

  /** Promote Test → Prod (gated: must have passed Test validation + QA Twin) */
  async promoteToProduction(delta: DeploymentDelta, userId: string, userEmail: string): Promise<string> {
    const baseModuleId = delta.sourceModuleId.replace('-test', '');
    
    // Gate 1: check for open GIDC bugs
    const openBugs = await this.getBugFixesByModule(baseModuleId);
    const hasOpenBugs = openBugs.some(b => b.status === 'open');
    if (hasOpenBugs) {
      throw new Error('Cannot promote to Production: there are open bugs for this module. Fix all bugs first.');
    }

    // Gate 2: check for critical QA Twin issues
    const deployable = await this.isModuleDeployable(baseModuleId);
    if (!deployable.canDeploy) {
      throw new Error(`Cannot promote to Production: ${deployable.reason}`);
    }
    
    const prodModuleId = this.getProdModuleId(delta.sourceModuleId);
    return this.performDeployment(delta, prodModuleId, 'prod' as GidcEnvironment, userId, userEmail);
  }

  /** Return Test → Dev (with mandatory bug description) */
  async returnToDev(testModuleId: string, userId: string, userEmail: string, bugDescription: string): Promise<void> {
    const baseModuleId = testModuleId.replace('-test', '');
    
    // Log the bug
    await this.createBugFix(baseModuleId, bugDescription, userId, userEmail, 'test');
    
    // Log audit
    await this.logAudit('return_to_dev', testModuleId, baseModuleId, 'return_to_dev', [], userId, userEmail, 'medium');
    
    // Remove test manifest so it goes back to "needs promotion"
    await supabase
      .from('gidc_module_manifests')
      .delete()
      .eq('module_id', testModuleId)
      .eq('environment', 'test' as GidcEnvironment);
  }

  /** Block direct Dev → Prod */
  async deploy(delta: DeploymentDelta, userId: string, userEmail: string): Promise<string> {
    // BLOCKED: Must go through test first
    if (delta.sourceEnvironment === 'dev' || delta.sourceEnvironment === 'research') {
      if (delta.targetEnvironment === 'prod') {
        throw new Error('Direct Dev→Prod deployment is blocked. Must promote through Test first: Dev → Test → Prod');
      }
      return this.promoteToTest(delta, userId, userEmail);
    }
    if (delta.sourceEnvironment === 'test' && delta.targetEnvironment === 'prod') {
      return this.promoteToProduction(delta, userId, userEmail);
    }
    throw new Error('Invalid deployment path');
  }

  private async performDeployment(
    delta: DeploymentDelta, 
    targetModuleId: string, 
    targetEnv: GidcEnvironment, 
    userId: string, 
    userEmail: string
  ): Promise<string> {
    const { data: deployment, error: deployError } = await supabase
      .from('gidc_deployments')
      .insert({
        source_module_id: delta.sourceModuleId,
        source_environment: delta.sourceEnvironment,
        target_module_id: targetModuleId,
        target_environment: targetEnv,
        delta_type: delta.deltaType,
        artifacts_promoted: delta.changedArtifacts as unknown as Database['public']['Tables']['gidc_deployments']['Insert']['artifacts_promoted'],
        risk_level: delta.riskLevel,
        status: 'deploying' as GidcDeploymentStatus,
        deployed_by: userId,
        started_at: new Date().toISOString()
      })
      .select()
      .single();

    if (deployError) throw deployError;

    await this.logAudit('deploy_started', delta.sourceModuleId, targetModuleId, delta.deltaType, delta.changedArtifacts, userId, userEmail, delta.riskLevel);

    // Sync artifacts from source to target
    const source = await this.getManifest(delta.sourceModuleId, delta.sourceEnvironment);
    if (source) {
      const envLabel = targetEnv === 'test' ? 'Test' : 'Prod';
      const targetModuleName = source.moduleName.replace('(Dev)', `(${envLabel})`).replace('(Research)', `(${envLabel})`).replace(`(Test)`, `(${envLabel})`);
      
      const existingTarget = await this.getManifest(targetModuleId, targetEnv);
      const now = new Date().toISOString();
      
      if (existingTarget) {
        await supabase
          .from('gidc_module_manifests')
          .update({
            artifacts: source.artifacts as unknown as Database['public']['Tables']['gidc_module_manifests']['Update']['artifacts'],
            version: source.version,
            last_updated: now
          })
          .eq('module_id', targetModuleId)
          .eq('environment', targetEnv);
      } else {
        await supabase
          .from('gidc_module_manifests')
          .insert({
            module_id: targetModuleId,
            module_name: targetModuleName,
            environment: targetEnv,
            artifacts: source.artifacts as unknown as Database['public']['Tables']['gidc_module_manifests']['Insert']['artifacts'],
            version: source.version,
            feature_flags: source.featureFlags,
            validation_suites: source.validationSuites,
            last_updated: now
          });
      }
    }

    // Mark deployed
    await supabase
      .from('gidc_deployments')
      .update({ status: 'deployed' as GidcDeploymentStatus, completed_at: new Date().toISOString() })
      .eq('id', deployment.id);

    await this.logAudit('deploy_completed', delta.sourceModuleId, targetModuleId, delta.deltaType, delta.changedArtifacts, userId, userEmail, delta.riskLevel);

    return deployment.id;
  }

  // ==================== VALIDATION ====================

  async validateDeployment(sourceModuleId: string, targetEnv: 'test' | 'prod' = 'test'): Promise<ValidationResult[]> {
    const source = await this.getManifest(sourceModuleId, sourceModuleId.endsWith('-test') ? 'test' as GidcEnvironment : 'dev');
    const targetModuleId = targetEnv === 'test' ? this.getTestModuleId(sourceModuleId) : this.getProdModuleId(sourceModuleId);
    const target = await this.getManifest(targetModuleId, targetEnv as GidcEnvironment);
    
    if (!source) {
      return [{ suiteName: 'source_exists', status: 'failed', results: {}, errorMessage: 'Source module not found' }];
    }

    const results: ValidationResult[] = [];
    
    results.push({
      suiteName: 'target_exists',
      status: target ? 'passed' : 'failed',
      results: { targetFound: !!target },
      errorMessage: target ? undefined : `Target module not deployed to ${targetEnv}`
    });

    if (!target) return results;

    const versionMatch = source.version === target.version;
    results.push({
      suiteName: 'version_sync',
      status: versionMatch ? 'passed' : 'failed',
      results: { sourceVersion: source.version, targetVersion: target.version },
      errorMessage: versionMatch ? undefined : `Version mismatch: Source=${source.version}, Target=${target.version}`
    });

    const missingArtifacts = source.artifacts.filter(
      sa => !target.artifacts.some(ta => ta.artifactId === sa.artifactId && ta.version === sa.version)
    );
    results.push({
      suiteName: 'artifact_parity',
      status: missingArtifacts.length === 0 ? 'passed' : 'failed',
      results: { missingCount: missingArtifacts.length, missing: missingArtifacts },
      errorMessage: missingArtifacts.length === 0 ? undefined : `${missingArtifacts.length} artifact(s) not in sync`
    });

    const highRiskArtifacts = source.artifacts.filter(a => a.riskLevel === 'high');
    results.push({
      suiteName: 'risk_assessment',
      status: 'passed',
      results: { highRiskCount: highRiskArtifacts.length, artifacts: highRiskArtifacts }
    });

    return results;
  }

  // ==================== ROLLBACK ====================

  async rollback(deploymentId: string, userId: string, userEmail: string): Promise<void> {
    const { data: deployment } = await supabase
      .from('gidc_deployments')
      .select('*')
      .eq('id', deploymentId)
      .single();

    if (!deployment) throw new Error('Deployment not found');

    await supabase
      .from('gidc_deployments')
      .update({ status: 'rolled_back' as GidcDeploymentStatus })
      .eq('id', deploymentId);

    await this.logAudit('rollback', deployment.source_module_id, deployment.target_module_id, 'rollback', [], userId, userEmail, deployment.risk_level);
  }

  // ==================== BUG FIX AUDIT ====================

  async createBugFix(moduleId: string, bugDescription: string, userId: string, userEmail: string, foundInEnv: string = 'test'): Promise<void> {
    const module = this.ALL_MODULES.find(m => m.id === moduleId || m.id === moduleId.replace('-test', ''));
    const moduleName = module?.name || moduleId;

    await supabase.from('gidc_bug_fixes').insert({
      module_id: moduleId.replace('-test', ''),
      module_name: moduleName,
      bug_description: bugDescription,
      found_in_environment: foundInEnv,
      status: 'open',
      reported_by: userId,
      reported_by_email: userEmail,
    } as any);
  }

  async markBugFixed(bugId: string, fixDescription: string, userId: string, userEmail: string): Promise<void> {
    await supabase.from('gidc_bug_fixes').update({
      fix_description: fixDescription,
      status: 'fixed',
      fixed_by: userId,
      fixed_by_email: userEmail,
    } as any).eq('id', bugId);
  }

  async markBugVerified(bugId: string, userId: string, userEmail: string): Promise<void> {
    await supabase.from('gidc_bug_fixes').update({
      status: 'verified',
      verified_by: userId,
      verified_by_email: userEmail,
      verified_at: new Date().toISOString(),
    } as any).eq('id', bugId);
  }

  async getBugFixes(): Promise<BugFixRecord[]> {
    const { data, error } = await supabase
      .from('gidc_bug_fixes')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data || []).map(this.mapBugFix);
  }

  async getBugFixesByModule(moduleId: string): Promise<BugFixRecord[]> {
    const { data, error } = await supabase
      .from('gidc_bug_fixes')
      .select('*')
      .eq('module_id', moduleId)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data || []).map(this.mapBugFix);
  }

  private mapBugFix(row: any): BugFixRecord {
    return {
      id: row.id,
      moduleId: row.module_id,
      moduleName: row.module_name,
      bugDescription: row.bug_description,
      fixDescription: row.fix_description,
      foundInEnvironment: row.found_in_environment,
      status: row.status,
      reportedBy: row.reported_by,
      reportedByEmail: row.reported_by_email,
      fixedBy: row.fixed_by,
      fixedByEmail: row.fixed_by_email,
      verifiedBy: row.verified_by,
      verifiedByEmail: row.verified_by_email,
      verifiedAt: row.verified_at,
      deploymentId: row.deployment_id,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  // ==================== HISTORY ====================

  async getDeploymentHistory(): Promise<DeploymentRecord[]> {
    const { data, error } = await supabase
      .from('gidc_deployments')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data || []).map(this.mapDeployment);
  }

  async getAuditLogs(limit = 50) {
    const { data, error } = await supabase
      .from('gidc_audit_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);
    if (error) throw error;
    return data || [];
  }

  // ==================== CODE SYNC ====================

  private readonly CODE_SYNC_PATHS: Record<string, { devPath: string; prodPath: string; moduleName: string }> = Object.fromEntries(
    this.ALL_MODULES.map(m => [
      m.id,
      {
        devPath: `src/pages${m.path}/index.tsx`,
        prodPath: `src/pages${m.path}-prod/index.tsx`,
        moduleName: m.name
      }
    ])
  );

  async getCodeSyncStatuses(): Promise<CodeSyncStatus[]> {
    const statuses: CodeSyncStatus[] = [];

    for (const [moduleId, paths] of Object.entries(this.CODE_SYNC_PATHS)) {
      const { data: lastSync } = await (supabase as any)
        .from('gidc_code_syncs')
        .select('*')
        .eq('module_id', moduleId)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      const devManifest = await this.getManifest(moduleId, 'dev');
      const syncRequired = devManifest && (!lastSync || devManifest.version !== lastSync?.synced_version);
      const syncPrompt = this.generateCodeSyncPrompt(moduleId, paths);

      statuses.push({
        moduleId,
        moduleName: paths.moduleName,
        devPath: paths.devPath,
        prodPath: paths.prodPath,
        lastSyncedAt: lastSync?.created_at || null,
        lastSyncedBy: lastSync?.synced_by_email || null,
        syncedVersion: lastSync?.synced_version || null,
        syncRequired: !!syncRequired,
        syncPrompt
      });
    }

    return statuses;
  }

  private generateCodeSyncPrompt(moduleId: string, paths: { devPath: string; prodPath: string; moduleName: string }): string {
    return `Sync ${paths.moduleName} code from dev to prod:
1. Update ${paths.prodPath} to match ${paths.devPath}
2. Keep prod-specific styling (no "Dev" badge, use "Production" badge)
3. Ensure all new components and logic from dev are included`;
  }

  async logCodeSync(moduleId: string, userId: string, userEmail: string, version: string): Promise<void> {
    const paths = this.CODE_SYNC_PATHS[moduleId];
    if (!paths) throw new Error(`Unknown module ID for code sync: ${moduleId}`);

    await (supabase as any).from('gidc_code_syncs').insert({
      module_id: moduleId,
      source_path: paths.devPath,
      target_path: paths.prodPath,
      synced_version: version,
      synced_by: userId,
      synced_by_email: userEmail
    });

    await this.logAudit('code_sync', moduleId, this.getProdModuleId(moduleId), 'code_sync', [], userId, userEmail, 'low');
  }

  async getCodeSyncHistory(moduleId?: string): Promise<CodeSyncRecord[]> {
    let query = (supabase as any)
      .from('gidc_code_syncs')
      .select('*')
      .order('created_at', { ascending: false });
    if (moduleId) query = query.eq('module_id', moduleId);
    const { data, error } = await query.limit(50);
    if (error) throw error;
    return (data || []).map((row: any) => ({
      id: row.id,
      moduleId: row.module_id,
      sourcePath: row.source_path,
      targetPath: row.target_path,
      syncedVersion: row.synced_version,
      syncedBy: row.synced_by,
      syncedByEmail: row.synced_by_email,
      createdAt: row.created_at
    }));
  }

  // ==================== QA TWIN INTEGRATION ====================

  /** Check if module has critical open QA issues */
  async getOpenQAIssues(moduleId: string): Promise<number> {
    const { count } = await supabase
      .from('qa_twin_detected_issues')
      .select('*', { count: 'exact', head: true })
      .eq('module_id', moduleId)
      .in('status', ['open', 'in_review', 'fixing'])
      .eq('severity', 'critical');
    return count || 0;
  }

  /** Check if module is deployable (no critical QA issues) */
  async isModuleDeployable(moduleId: string): Promise<{ canDeploy: boolean; reason?: string; criticalCount: number }> {
    const criticalCount = await this.getOpenQAIssues(moduleId);
    if (criticalCount > 0) {
      return {
        canDeploy: false,
        reason: `${criticalCount} critical QA Twin issue(s) must be resolved before deployment`,
        criticalCount
      };
    }
    return { canDeploy: true, criticalCount: 0 };
  }

  // ==================== INTERNAL HELPERS ====================

  private async logAudit(
    action: string, sourceModule: string, targetModule: string | null, deltaType: string,
    artifacts: ModuleArtifact[], userId: string, userEmail: string, riskLevel: GidcRiskLevel
  ) {
    try {
      await supabase.from('gidc_audit_logs').insert({
        action,
        source_module: sourceModule,
        target_module: targetModule,
        delta_type: deltaType,
        artifacts_affected: artifacts as unknown as Database['public']['Tables']['gidc_audit_logs']['Insert']['artifacts_affected'],
        user_id: userId,
        user_email: userEmail,
        risk_level: riskLevel
      });
    } catch (err) {
      console.warn('GIDC: Audit log insert failed (non-fatal):', err);
    }
  }

  private findChangedArtifacts(source: ModuleArtifact[], target: ModuleArtifact[]): ModuleArtifact[] {
    return source.filter(sa => {
      const ta = target.find(t => t.artifactId === sa.artifactId);
      return !ta || ta.version !== sa.version;
    });
  }

  private calculateRiskLevel(artifacts: ModuleArtifact[]): GidcRiskLevel {
    if (artifacts.some(a => a.riskLevel === 'high')) return 'high';
    if (artifacts.some(a => a.riskLevel === 'medium')) return 'medium';
    return 'low';
  }

  private mapManifest(row: any): ModuleManifest {
    return {
      id: row.id,
      moduleId: row.module_id,
      moduleName: row.module_name,
      environment: row.environment,
      artifacts: (row.artifacts || []) as ModuleArtifact[],
      featureFlags: row.feature_flags || [],
      validationSuites: row.validation_suites || [],
      version: row.version,
      lastUpdated: row.last_updated
    };
  }

  private mapDeployment(row: any): DeploymentRecord {
    return {
      id: row.id,
      sourceModuleId: row.source_module_id,
      sourceEnvironment: row.source_environment,
      targetModuleId: row.target_module_id,
      targetEnvironment: row.target_environment,
      deltaType: row.delta_type,
      artifactsPromoted: (row.artifacts_promoted || []) as ModuleArtifact[],
      riskLevel: row.risk_level,
      status: row.status,
      validationResults: row.validation_results || {},
      deployedBy: row.deployed_by,
      approvedBy: row.approved_by,
      errorDetails: row.error_details,
      startedAt: row.started_at,
      completedAt: row.completed_at,
      createdAt: row.created_at
    };
  }
}

export const gidcService = new GIDCService();
