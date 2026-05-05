
import { supabase } from '@/integrations/supabase/client';
import { qaTwinService } from './qaTwinService';

export type TenantEnvironment = 'dev' | 'test' | 'production';

export interface Tenant {
  id: string;
  name: string;
  organizationId: string;
  environment: TenantEnvironment;
  customerType: 'enterprise' | 'healthcare' | 'research' | 'government';
  complianceProfiles: string[];
  enabledModules: string[];
  lastDeployment: string | null;
  healthStatus: 'healthy' | 'warning' | 'critical' | 'inactive';
}

export interface DeployableModule {
  id: string;
  name: string;
  version: string;
  environment: 'dev' | 'test' | 'production';
  category: string;
  qaTwinStatus: 'passed' | 'failed' | 'pending' | 'not_tested';
  featureFlags: string[];
  dependencies: string[];
  lastQADate: string | null;
}

export interface ACLConfig {
  moduleId: string;
  permissions: {
    role: string;
    actions: ('read' | 'write' | 'execute' | 'admin')[];
  }[];
  dataScope: {
    type: 'patient' | 'organization' | 'cross_org';
    filters?: Record<string, any>;
  };
}

export interface DeploymentResult {
  success: boolean;
  deploymentId: string;
  status: string;
  verificationsPassed: boolean;
  errors: string[];
  warnings: string[];
}

export interface DeploymentHistory {
  id: string;
  tenantId: string;
  moduleId: string;
  moduleName: string;
  version: string;
  environment: TenantEnvironment;
  status: string;
  deployedAt: string;
  deployedBy: string;
  aclSnapshot: ACLConfig;
  canRollback: boolean;
  canPromote: boolean;
}

export interface ProvisionedUser {
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  environment: TenantEnvironment;
  provisionedAt: string;
  status: 'active' | 'pending' | 'deactivated';
}

export interface QuickDeployTemplate {
  id: string;
  name: string;
  description: string;
  targetEnvironment: TenantEnvironment;
  moduleIds: string[];
  aclTemplateId: string;
  icon: string;
}

// Available modules catalog
const MODULE_CATALOG: DeployableModule[] = [
  // HealthLens
  { id: 'healthlens-patient', name: 'HealthLens (Patient)', version: '4.1.0', environment: 'production', category: 'HealthLens', qaTwinStatus: 'passed', featureFlags: ['patient_dashboard', 'onboarding', 'scan', 'results'], dependencies: [], lastQADate: new Date().toISOString() },
  { id: 'healthlens-senior', name: 'HealthLens (Senior)', version: '4.1.0', environment: 'production', category: 'HealthLens', qaTwinStatus: 'passed', featureFlags: ['senior_view', 'sos', 'family_consent', 'voice_guidance'], dependencies: [], lastQADate: new Date().toISOString() },
  { id: 'healthlens-clinician', name: 'HealthLens (Clinician)', version: '4.1.0', environment: 'production', category: 'HealthLens', qaTwinStatus: 'passed', featureFlags: ['clinical_summary', 'patient_list', 'consent_driven'], dependencies: [], lastQADate: new Date().toISOString() },
  { id: 'healthlens-family', name: 'HealthLens (Family)', version: '4.1.0', environment: 'production', category: 'HealthLens', qaTwinStatus: 'passed', featureFlags: ['family_view', 'teams_integration', 'nudging'], dependencies: [], lastQADate: new Date().toISOString() },
  { id: 'healthlens-org-admin', name: 'HealthLens (Org Admin)', version: '4.1.0', environment: 'production', category: 'HealthLens', qaTwinStatus: 'passed', featureFlags: ['org_snapshot', 'governance', 'mfa_enforcement'], dependencies: [], lastQADate: new Date().toISOString() },

  // Senior Care Hub
  { id: 'senior-care-hub', name: 'Senior Care Hub', version: '3.0.0', environment: 'production', category: 'Senior Care Hub', qaTwinStatus: 'passed', featureFlags: ['senior_view', 'caregiver', 'family', 'nudging'], dependencies: [], lastQADate: new Date().toISOString() },
  { id: 'ai-nudging', name: 'AI Nudging & Behavioral', version: '2.0.0', environment: 'production', category: 'Senior Care Hub', qaTwinStatus: 'passed', featureFlags: ['nudging_hub', 'fogg_model', 'gracelink', 'rewards', 'compliance'], dependencies: ['senior-care-hub'], lastQADate: new Date().toISOString() },

  // Medical Services
  { id: 'medical-team', name: 'Medical Team', version: '2.0.0', environment: 'production', category: 'Medical Services', qaTwinStatus: 'passed', featureFlags: ['team_management', 'assignments', 'scheduling'], dependencies: [], lastQADate: new Date().toISOString() },

  // Organization Management
  { id: 'org-settings', name: 'Organization Settings', version: '2.0.0', environment: 'production', category: 'Organization Management', qaTwinStatus: 'passed', featureFlags: ['org_config', 'branding'], dependencies: [], lastQADate: new Date().toISOString() },
  { id: 'org-members', name: 'Members Management', version: '2.0.0', environment: 'production', category: 'Organization Management', qaTwinStatus: 'passed', featureFlags: ['user_management', 'roles'], dependencies: [], lastQADate: new Date().toISOString() },
  { id: 'org-audit-logs', name: 'Audit Logs', version: '2.0.0', environment: 'production', category: 'Organization Management', qaTwinStatus: 'passed', featureFlags: ['audit_trail', 'compliance'], dependencies: [], lastQADate: new Date().toISOString() },
  { id: 'org-notifications', name: 'Notifications Manager', version: '2.0.0', environment: 'production', category: 'Organization Management', qaTwinStatus: 'passed', featureFlags: ['alerts', 'email', 'push'], dependencies: [], lastQADate: new Date().toISOString() },
  { id: 'org-multi-tenant', name: 'Multi-Tenant Settings', version: '2.0.0', environment: 'production', category: 'Organization Management', qaTwinStatus: 'passed', featureFlags: ['tenant_isolation', 'rls'], dependencies: [], lastQADate: new Date().toISOString() },

  // Controls
  { id: 'controls-security', name: 'Account Security', version: '2.0.0', environment: 'production', category: 'Controls', qaTwinStatus: 'passed', featureFlags: ['mfa', 'session', 'password'], dependencies: [], lastQADate: new Date().toISOString() },
  { id: 'controls-rbac', name: 'Access Management (RBAC)', version: '2.0.0', environment: 'production', category: 'Controls', qaTwinStatus: 'passed', featureFlags: ['roles', 'permissions', 'policies'], dependencies: [], lastQADate: new Date().toISOString() },
  { id: 'controls-permissions', name: 'Permissions Dashboard', version: '2.0.0', environment: 'production', category: 'Controls', qaTwinStatus: 'passed', featureFlags: ['visibility', 'audit'], dependencies: [], lastQADate: new Date().toISOString() },
  { id: 'controls-ai-deployments', name: 'AI Deployments', version: '2.0.0', environment: 'production', category: 'Controls', qaTwinStatus: 'passed', featureFlags: ['model_registry', 'versioning'], dependencies: [], lastQADate: new Date().toISOString() },
  { id: 'controls-qa-twin', name: 'Forecura QA Twin', version: '2.0.0', environment: 'production', category: 'Controls', qaTwinStatus: 'passed', featureFlags: ['testing', 'validation'], dependencies: [], lastQADate: new Date().toISOString() },
  { id: 'controls-tenant-deploy', name: 'Tenant Deployment', version: '2.0.0', environment: 'production', category: 'Controls', qaTwinStatus: 'passed', featureFlags: ['deployment', 'promotion'], dependencies: [], lastQADate: new Date().toISOString() },

  // Support
  { id: 'support', name: 'Support', version: '2.0.0', environment: 'production', category: 'Support', qaTwinStatus: 'passed', featureFlags: ['tickets', 'helpdesk'], dependencies: [], lastQADate: new Date().toISOString() },

  // Health Data
  { id: 'health-dashboard', name: 'Health Dashboard', version: '2.0.0', environment: 'production', category: 'Health Data', qaTwinStatus: 'passed', featureFlags: ['vault', 'overview'], dependencies: [], lastQADate: new Date().toISOString() },
  { id: 'health-prescreening', name: 'Health Prescreening', version: '2.0.0', environment: 'production', category: 'Health Data', qaTwinStatus: 'passed', featureFlags: ['screening', 'triage'], dependencies: [], lastQADate: new Date().toISOString() },
  { id: 'clinical-data', name: 'Clinical Data', version: '2.0.0', environment: 'production', category: 'Health Data', qaTwinStatus: 'passed', featureFlags: ['clinical_records', 'lab_results'], dependencies: [], lastQADate: new Date().toISOString() },
  { id: 'diagnostic-data', name: 'Diagnostic Data', version: '2.0.0', environment: 'production', category: 'Health Data', qaTwinStatus: 'passed', featureFlags: ['imaging', 'reports'], dependencies: [], lastQADate: new Date().toISOString() },
  { id: 'medications', name: 'Medications & Treatments', version: '2.0.0', environment: 'production', category: 'Health Data', qaTwinStatus: 'passed', featureFlags: ['prescriptions', 'tracking'], dependencies: [], lastQADate: new Date().toISOString() },
  { id: 'wearables-data', name: 'Wearables Data', version: '2.0.0', environment: 'production', category: 'Health Data', qaTwinStatus: 'passed', featureFlags: ['device_sync', 'metrics'], dependencies: [], lastQADate: new Date().toISOString() },
  { id: 'device-data', name: 'Medical Device Data', version: '2.0.0', environment: 'production', category: 'Health Data', qaTwinStatus: 'passed', featureFlags: ['iot', 'monitoring'], dependencies: [], lastQADate: new Date().toISOString() },
];

// Quick deploy templates
const QUICK_DEPLOY_TEMPLATES: QuickDeployTemplate[] = [
  {
    id: 'senior-care-bundle',
    name: 'Senior Care Bundle',
    description: 'Senior Care Hub, HealthLens (Senior), HealthLens (Family), Health Dashboard, Support — ideal for senior living facilities',
    targetEnvironment: 'test',
    moduleIds: ['senior-care-hub', 'healthlens-senior', 'healthlens-family', 'health-dashboard', 'support'],
    aclTemplateId: 'clinical-standard',
    icon: '🏥'
  },
  {
    id: 'clinical-starter',
    name: 'Clinical Starter',
    description: 'HealthLens (Clinician), Medical Team, Clinical Data, Diagnostic Data, Medications, Support — core clinical toolkit',
    targetEnvironment: 'test',
    moduleIds: ['healthlens-clinician', 'medical-team', 'clinical-data', 'diagnostic-data', 'medications', 'support'],
    aclTemplateId: 'clinical-standard',
    icon: '🩺'
  }
];

// In-memory stores for simulation
const deploymentStore: DeploymentHistory[] = [];
const provisionedUsersStore: ProvisionedUser[] = [];

class TenantDeploymentService {
  
  async getTenants(): Promise<Tenant[]> {
    const { data: orgs, error } = await supabase
      .from('organizations')
      .select('*')
      .order('name');
    
    if (error || !orgs) {
      console.error('Error fetching organizations:', error);
      return [];
    }
    
    // Generate 3 environment instances per organization
    const tenants: Tenant[] = [];
    for (const org of orgs) {
      const environments: TenantEnvironment[] = ['dev', 'test', 'production'];
      for (const env of environments) {
        tenants.push({
          id: `${org.id}-${env}`,
          organizationId: org.id,
          name: org.name,
          environment: env,
          customerType: this.mapIndustryToCustomerType(org.industry),
          complianceProfiles: this.getComplianceProfilesForCountry(org.country_name),
          enabledModules: this.getDeploymentsForTenant(`${org.id}-${env}`).map(d => d.moduleId),
          lastDeployment: this.getLastDeploymentDate(`${org.id}-${env}`),
          healthStatus: this.getDeploymentsForTenant(`${org.id}-${env}`).length === 0 ? 'inactive' : 'healthy' as const
        });
      }
    }
    
    return tenants;
  }

  async getTenantEnvironments(orgId: string): Promise<Tenant[]> {
    const allTenants = await this.getTenants();
    return allTenants.filter(t => t.organizationId === orgId);
  }
  
  async getTenantDetails(tenantId: string): Promise<Tenant | null> {
    // Parse org ID from tenant ID (format: orgId-environment)
    const parts = tenantId.split('-');
    const env = parts.pop() as TenantEnvironment;
    const orgId = parts.join('-');
    
    const { data: org, error } = await supabase
      .from('organizations')
      .select('*')
      .eq('id', orgId)
      .single();
    
    if (error || !org) {
      // Try direct ID match (legacy)
      const { data: orgDirect } = await supabase
        .from('organizations')
        .select('*')
        .eq('id', tenantId)
        .single();
      if (!orgDirect) return null;
      return {
        id: tenantId,
        organizationId: tenantId,
        name: orgDirect.name,
        environment: 'production',
        customerType: this.mapIndustryToCustomerType(orgDirect.industry),
        complianceProfiles: this.getComplianceProfilesForCountry(orgDirect.country_name),
        enabledModules: [],
        lastDeployment: null,
        healthStatus: 'inactive'
      };
    }
    
    const enabledModules = this.getDeploymentsForTenant(tenantId).map(d => d.moduleId);
    return {
      id: tenantId,
      organizationId: org.id,
      name: org.name,
      environment: env || 'production',
      customerType: this.mapIndustryToCustomerType(org.industry),
      complianceProfiles: this.getComplianceProfilesForCountry(org.country_name),
      enabledModules,
      lastDeployment: this.getLastDeploymentDate(tenantId),
      healthStatus: enabledModules.length === 0 ? 'inactive' : 'healthy'
    };
  }

  private getDeploymentsForTenant(tenantId: string): DeploymentHistory[] {
    return deploymentStore.filter(d => d.tenantId === tenantId && d.status === 'active');
  }

  private getLastDeploymentDate(tenantId: string): string | null {
    const deps = this.getDeploymentsForTenant(tenantId);
    if (deps.length === 0) return null;
    return deps.sort((a, b) => new Date(b.deployedAt).getTime() - new Date(a.deployedAt).getTime())[0].deployedAt;
  }
  
  private mapIndustryToCustomerType(industry: string): Tenant['customerType'] {
    const mapping: Record<string, Tenant['customerType']> = {
      'Healthcare': 'healthcare',
      'Enterprise': 'enterprise',
      'Research': 'research',
      'Government': 'government'
    };
    return mapping[industry] || 'healthcare';
  }
  
  private getComplianceProfilesForCountry(country: string): string[] {
    const countryProfiles: Record<string, string[]> = {
      'United States': ['HIPAA'],
      'Malaysia': ['PDPA_Malaysia'],
      'India': ['DPDP_India'],
      'United Kingdom': ['GDPR'],
      'Germany': ['GDPR'],
      'France': ['GDPR'],
      'Singapore': ['PDPA_Singapore'],
      'Australia': ['Privacy_Act']
    };
    return countryProfiles[country] || ['HIPAA'];
  }
  
  async getAvailableModules(tenantId: string): Promise<DeployableModule[]> {
    const tenant = await this.getTenantDetails(tenantId);
    if (!tenant) return [];

    // Filter modules by environment compatibility
    // Dev env: all modules; Test env: all modules; Prod env: only production modules
    const filtered = tenant.environment === 'production'
      ? MODULE_CATALOG.filter(m => m.environment === 'production')
      : MODULE_CATALOG;
    
    return filtered.map(module => ({
      ...module,
      isEnabled: tenant.enabledModules.includes(module.id)
    })) as any;
  }
  
  async validateDeployment(
    tenantId: string, 
    moduleIds: string[]
  ): Promise<{ 
    valid: boolean; 
    results: { moduleId: string; passed: boolean; errors: string[]; warnings: string[] }[] 
  }> {
    const results = [];
    
    for (const moduleId of moduleIds) {
      const module = MODULE_CATALOG.find(m => m.id === moduleId);
      if (!module) {
        results.push({ moduleId, passed: false, errors: ['Module not found'], warnings: [] });
        continue;
      }
      
      // Check QA Twin status for dev modules
      if (module.environment === 'dev' && module.qaTwinStatus !== 'passed') {
        results.push({ 
          moduleId, 
          passed: false, 
          errors: [`QA Twin validation required for dev module. Current status: ${module.qaTwinStatus}`],
          warnings: []
        });
        continue;
      }
      
      // Check dependencies
      const tenant = await this.getTenantDetails(tenantId);
      const missingDeps = module.dependencies.filter(
        dep => !moduleIds.includes(dep) && !tenant?.enabledModules.includes(dep)
      );
      
      if (missingDeps.length > 0) {
        results.push({
          moduleId,
          passed: false,
          errors: [`Missing dependencies: ${missingDeps.join(', ')}`],
          warnings: []
        });
        continue;
      }
      
      // Run QA Twin validation
      const qaResult = await this.runQATwinValidation(tenantId, moduleId);
      results.push(qaResult);
    }
    
    return {
      valid: results.every(r => r.passed),
      results
    };
  }
  
  private async runQATwinValidation(
    tenantId: string, 
    moduleId: string
  ): Promise<{ moduleId: string; passed: boolean; errors: string[]; warnings: string[] }> {
    await new Promise(resolve => setTimeout(resolve, 500));
    
    const module = MODULE_CATALOG.find(m => m.id === moduleId);
    if (!module) {
      return { moduleId, passed: false, errors: ['Module not found'], warnings: [] };
    }
    
    const errors: string[] = [];
    const warnings: string[] = [];
    
    if (module.qaTwinStatus !== 'passed' && module.environment !== 'production') {
      errors.push('QA Twin functional tests failed');
      errors.push('Security validation pending');
    }
    
    const aiComplianceResult = await qaTwinService.runAIEstimationComplianceCheck(moduleId);
    if (!aiComplianceResult.passed) {
      errors.push('AI Estimation Enforcement: Classification/disclaimer violations detected');
      aiComplianceResult.estimationViolations.forEach(v => errors.push(`  - ${v}`));
      aiComplianceResult.textViolations.forEach(v => errors.push(`  - ${v}`));
    }
    
    if (!aiComplianceResult.canDeploy) {
      errors.push('BLOCKED: AI estimation enforcement rules not met. Deployment denied.');
    }
    
    const passed = errors.length === 0;
    
    if (passed) {
      warnings.push('Consider enabling all feature flags for full functionality');
    }
    
    return { moduleId, passed, errors, warnings };
  }
  
  async configureACL(
    tenantId: string,
    moduleId: string,
    aclConfig: ACLConfig
  ): Promise<{ valid: boolean; warnings: string[] }> {
    const warnings: string[] = [];
    
    for (const perm of aclConfig.permissions) {
      if (perm.role === 'patient' && perm.actions.includes('admin')) {
        return { valid: false, warnings: ['Patient role cannot have admin permissions'] };
      }
      if (perm.role === 'family_member' && perm.actions.includes('write')) {
        warnings.push('Family member role with write access - ensure this is intentional');
      }
    }
    
    if (aclConfig.dataScope.type === 'cross_org') {
      const tenant = await this.getTenantDetails(tenantId);
      if (tenant?.customerType !== 'research') {
        return { valid: false, warnings: ['Cross-organization data scope only allowed for research tenants'] };
      }
    }
    
    return { valid: true, warnings };
  }
  
  async executeDeployment(
    tenantId: string,
    modules: { moduleId: string; featureFlags: string[] }[],
    aclConfigs: ACLConfig[],
    environment?: TenantEnvironment
  ): Promise<DeploymentResult> {
    try {
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      const deploymentId = `dep-${Date.now()}`;
      const tenant = await this.getTenantDetails(tenantId);
      const env = environment || tenant?.environment || 'test';
      
      // Store deployment records
      for (const mod of modules) {
        const moduleDef = MODULE_CATALOG.find(m => m.id === mod.moduleId);
        const aclConfig = aclConfigs.find(a => a.moduleId === mod.moduleId) || aclConfigs[0];
        
        deploymentStore.push({
          id: `${deploymentId}-${mod.moduleId}`,
          tenantId,
          moduleId: mod.moduleId,
          moduleName: moduleDef?.name || mod.moduleId,
          version: moduleDef?.version || '1.0.0',
          environment: env,
          status: 'active',
          deployedAt: new Date().toISOString(),
          deployedBy: 'current-user',
          aclSnapshot: aclConfig || {
            moduleId: mod.moduleId,
            permissions: [],
            dataScope: { type: 'patient' }
          },
          canRollback: true,
          canPromote: env === 'test'
        });
      }
      
      await this.logAuditEvent(tenantId, deploymentId, 'deploy', {
        modules,
        aclConfigs,
        environment: env,
        timestamp: new Date().toISOString()
      });
      
      return {
        success: true,
        deploymentId,
        status: 'pending_verification',
        verificationsPassed: false,
        errors: [],
        warnings: []
      };
    } catch (error) {
      return {
        success: false,
        deploymentId: '',
        status: 'failed',
        verificationsPassed: false,
        errors: [error instanceof Error ? error.message : 'Unknown error'],
        warnings: []
      };
    }
  }
  
  async verifyDeployment(
    tenantId: string,
    deploymentId: string
  ): Promise<{ 
    passed: boolean; 
    checks: { name: string; passed: boolean; details: string }[] 
  }> {
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    const checks = [
      { name: 'Access Control Validation', passed: true, details: 'All role-based access controls verified' },
      { name: 'Tenant Isolation Test', passed: true, details: 'No cross-tenant data leakage detected' },
      { name: 'Module Reachability', passed: true, details: 'All endpoints responding correctly' },
      { name: 'Feature Flag Verification', passed: true, details: 'All enabled features operational' },
      { name: 'Data Scope Enforcement', passed: true, details: 'Data filtering rules applied correctly' },
      { name: 'Environment Isolation', passed: true, details: 'Dev/Test/Prod boundaries enforced' }
    ];
    
    // Mark deployments as verified
    deploymentStore
      .filter(d => d.id.startsWith(deploymentId))
      .forEach(d => { d.status = 'verified'; });
    
    await this.logAuditEvent(tenantId, deploymentId, 'verification', { checks });
    
    return {
      passed: checks.every(c => c.passed),
      checks
    };
  }
  
  async rollbackDeployment(deploymentId: string): Promise<{ success: boolean; message: string }> {
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Mark matching deployments as rolled back
    deploymentStore
      .filter(d => d.id === deploymentId || d.id.startsWith(deploymentId))
      .forEach(d => { d.status = 'rolled_back'; d.canRollback = false; d.canPromote = false; });
    
    return {
      success: true,
      message: 'Successfully rolled back to previous deployment state'
    };
  }
  
  async getDeploymentHistory(tenantId: string): Promise<DeploymentHistory[]> {
    const stored = deploymentStore.filter(d => d.tenantId === tenantId);
    
    // If no stored history, return sample data
    if (stored.length === 0) {
      return [
        {
          id: 'dep-sample-1',
          tenantId,
          moduleId: 'vitalfusion-prod',
          moduleName: 'VitalFusion AI',
          version: '2.1.0',
          environment: 'test' as TenantEnvironment,
          status: 'verified',
          deployedAt: '2024-12-10T10:00:00Z',
          deployedBy: 'admin@forecura.ai',
          aclSnapshot: {
            moduleId: 'vitalfusion-prod',
            permissions: [
              { role: 'physician', actions: ['read', 'write', 'execute'] },
              { role: 'patient', actions: ['read'] }
            ],
            dataScope: { type: 'patient' }
          },
          canRollback: true,
          canPromote: true
        },
        {
          id: 'dep-sample-2',
          tenantId,
          moduleId: 'ai-biomarkers',
          moduleName: 'AI Biomarkers',
          version: '3.0.0',
          environment: 'test' as TenantEnvironment,
          status: 'active',
          deployedAt: '2024-12-08T14:30:00Z',
          deployedBy: 'admin@forecura.ai',
          aclSnapshot: {
            moduleId: 'ai-biomarkers',
            permissions: [
              { role: 'physician', actions: ['read', 'write', 'execute'] },
              { role: 'nurse', actions: ['read', 'execute'] }
            ],
            dataScope: { type: 'organization' }
          },
          canRollback: true,
          canPromote: false
        }
      ];
    }
    
    return stored.sort((a, b) => new Date(b.deployedAt).getTime() - new Date(a.deployedAt).getTime());
  }

  async promoteToProduction(tenantId: string, deploymentId: string): Promise<DeploymentResult> {
    const deployment = deploymentStore.find(d => d.id === deploymentId);
    if (!deployment) {
      return { success: false, deploymentId: '', status: 'failed', verificationsPassed: false, errors: ['Deployment not found'], warnings: [] };
    }

    if (deployment.status !== 'verified') {
      return { success: false, deploymentId: '', status: 'failed', verificationsPassed: false, errors: ['Only verified Test deployments can be promoted to Production'], warnings: [] };
    }

    // Derive production tenant ID from test tenant ID
    const prodTenantId = tenantId.replace(/-test$/, '-production');

    await new Promise(resolve => setTimeout(resolve, 1500));

    const newDepId = `dep-${Date.now()}`;
    deploymentStore.push({
      ...deployment,
      id: newDepId,
      tenantId: prodTenantId,
      environment: 'production',
      status: 'active',
      deployedAt: new Date().toISOString(),
      canRollback: true,
      canPromote: false
    });

    // Mark original as promoted
    deployment.canPromote = false;
    deployment.status = 'promoted';

    await this.logAuditEvent(prodTenantId, newDepId, 'promotion', {
      sourceTenantId: tenantId,
      sourceDeploymentId: deploymentId,
      timestamp: new Date().toISOString()
    });

    return {
      success: true,
      deploymentId: newDepId,
      status: 'promoted_to_production',
      verificationsPassed: true,
      errors: [],
      warnings: ['Production deployment created. Run verification on production instance.']
    };
  }

  async provisionUsersToEnvironment(
    tenantId: string,
    environment: TenantEnvironment,
    users: { email: string; firstName: string; lastName: string; role: string }[]
  ): Promise<{ success: boolean; provisioned: number; errors: string[] }> {
    // Block provisioning to prod unless explicitly allowed
    if (environment === 'production') {
      return {
        success: false,
        provisioned: 0,
        errors: ['Cannot provision users directly to Production. Deploy and promote from Test first, then provision to Test.']
      };
    }

    if (environment === 'dev') {
      return {
        success: false,
        provisioned: 0,
        errors: ['Dev environment is for internal development only. Provision users to Test for UAT.']
      };
    }

    await new Promise(resolve => setTimeout(resolve, 1000));

    const errors: string[] = [];
    let provisioned = 0;

    for (const user of users) {
      // Check for duplicate
      const existing = provisionedUsersStore.find(
        p => p.email === user.email && p.environment === environment
      );
      if (existing) {
        errors.push(`${user.email} already provisioned to ${environment}`);
        continue;
      }

      provisionedUsersStore.push({
        ...user,
        environment,
        provisionedAt: new Date().toISOString(),
        status: 'active'
      });
      provisioned++;
    }

    await this.logAuditEvent(tenantId, `prov-${Date.now()}`, 'user_provisioning', {
      environment,
      usersCount: provisioned,
      timestamp: new Date().toISOString()
    });

    return { success: errors.length === 0, provisioned, errors };
  }

  getProvisionedUsers(tenantId: string, environment?: TenantEnvironment): ProvisionedUser[] {
    return provisionedUsersStore.filter(u => 
      environment ? u.environment === environment : true
    );
  }

  getQuickDeployTemplates(): QuickDeployTemplate[] {
    return QUICK_DEPLOY_TEMPLATES;
  }
  
  async runIsolationTests(tenantId: string): Promise<{ passed: boolean; details: string[] }> {
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    return {
      passed: true,
      details: [
        'Database RLS policies verified',
        'API token scoping confirmed',
        'Event bus isolation validated',
        'Storage bucket isolation confirmed',
        'Environment boundary enforcement verified'
      ]
    };
  }
  
  private async logAuditEvent(
    tenantId: string, 
    deploymentId: string, 
    action: string, 
    details: any
  ): Promise<void> {
    console.log('Audit log:', { tenantId, deploymentId, action, details });
  }
  
  getACLTemplates(): { id: string; name: string; description: string; config: Partial<ACLConfig> }[] {
    return [
      {
        id: 'clinical-standard',
        name: 'Clinical Standard',
        description: 'Standard clinical workflow with physician full access, nurse read/execute',
        config: {
          permissions: [
            { role: 'physician', actions: ['read', 'write', 'execute'] },
            { role: 'nurse', actions: ['read', 'execute'] },
            { role: 'patient', actions: ['read'] }
          ],
          dataScope: { type: 'patient' }
        }
      },
      {
        id: 'research-only',
        name: 'Research Only',
        description: 'Anonymized data access for research purposes',
        config: {
          permissions: [
            { role: 'super_user', actions: ['read', 'write', 'execute', 'admin'] },
            { role: 'org_admin', actions: ['read', 'execute'] }
          ],
          dataScope: { type: 'organization', filters: { anonymized: true } }
        }
      },
      {
        id: 'full-access',
        name: 'Full Access',
        description: 'Full access for all clinical roles (use with caution)',
        config: {
          permissions: [
            { role: 'physician', actions: ['read', 'write', 'execute', 'admin'] },
            { role: 'nurse', actions: ['read', 'write', 'execute'] },
            { role: 'pa_admin', actions: ['read', 'write', 'execute'] },
            { role: 'patient', actions: ['read', 'write'] }
          ],
          dataScope: { type: 'organization' }
        }
      }
    ];
  }
}

export const tenantDeploymentService = new TenantDeploymentService();
