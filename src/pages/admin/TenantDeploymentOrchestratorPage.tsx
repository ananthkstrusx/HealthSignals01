
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Checkbox } from '@/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Building2, 
  Package, 
  Shield, 
  Play, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle,
  ArrowRight,
  ArrowLeft,
  RotateCcw,
  History,
  Lock,
  Unlock,
  Server,
  Database,
  RefreshCw,
  FileCheck,
  Layers,
  Settings2,
  Users,
  UserPlus,
  ArrowUpCircle,
  Zap,
  TestTube,
  Globe,
  Code
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { tenantDeploymentService, Tenant, DeployableModule, ACLConfig, TenantEnvironment } from '@/services/tenantDeploymentService';

type WizardStep = 'tenant' | 'environment' | 'modules' | 'validation' | 'acl' | 'deploy' | 'verify';

const WIZARD_STEPS: { id: WizardStep; label: string; icon: React.ElementType }[] = [
  { id: 'tenant', label: 'Select Tenant', icon: Building2 },
  { id: 'environment', label: 'Environment', icon: Server },
  { id: 'modules', label: 'Select Modules', icon: Package },
  { id: 'validation', label: 'Pre-Validation', icon: FileCheck },
  { id: 'acl', label: 'ACL & Data Scope', icon: Shield },
  { id: 'deploy', label: 'Deploy', icon: Play },
  { id: 'verify', label: 'Verify', icon: CheckCircle2 }
];

const ENV_CONFIG: Record<TenantEnvironment, { label: string; color: string; icon: React.ElementType; description: string }> = {
  dev: { label: 'Development', color: 'bg-amber-500/20 text-amber-500 border-amber-500/30', icon: Code, description: 'Super user only — all code & logic changes start here' },
  test: { label: 'Test (UAT)', color: 'bg-blue-500/20 text-blue-500 border-blue-500/30', icon: TestTube, description: 'Code from Dev + user provisioning, logo & regional changes' },
  production: { label: 'Production', color: 'bg-green-500/20 text-green-500 border-green-500/30', icon: Globe, description: 'Final verified code + user provisioning, logo & regional changes' },
};

const TenantDeploymentOrchestratorPage: React.FC = () => {
  const { hasRole } = useAuth();
  const isSuperUser = hasRole('super_user');
  const [currentStep, setCurrentStep] = useState<WizardStep>('tenant');
  const [activeTab, setActiveTab] = useState<'wizard' | 'dashboard' | 'history' | 'provision' | 'templates'>('wizard');
  
  // Wizard state
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [selectedTenant, setSelectedTenant] = useState<Tenant | null>(null);
  const [selectedEnvironment, setSelectedEnvironment] = useState<TenantEnvironment>('test');
  const [availableModules, setAvailableModules] = useState<(DeployableModule & { isEnabled?: boolean })[]>([]);
  const [selectedModules, setSelectedModules] = useState<string[]>([]);
  const [moduleFeatureFlags, setModuleFeatureFlags] = useState<Record<string, string[]>>({});
  const [validationResults, setValidationResults] = useState<any>(null);
  const [isValidating, setIsValidating] = useState(false);
  const [aclConfigs, setAclConfigs] = useState<ACLConfig[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<string>('clinical-standard');
  const [isDeploying, setIsDeploying] = useState(false);
  const [deploymentResult, setDeploymentResult] = useState<any>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationResult, setVerificationResult] = useState<any>(null);
  const [deploymentHistory, setDeploymentHistory] = useState<any[]>([]);
  
  // Provisioning state
  const [provisionEmail, setProvisionEmail] = useState('');
  const [provisionFirstName, setProvisionFirstName] = useState('');
  const [provisionLastName, setProvisionLastName] = useState('');
  const [provisionRole, setProvisionRole] = useState('patient');
  const [provisionEnv, setProvisionEnv] = useState<TenantEnvironment>('test');
  const [provisionedUsers, setProvisionedUsers] = useState<any[]>([]);
  const [isProvisioning, setIsProvisioning] = useState(false);
  
  useEffect(() => {
    loadTenants();
  }, []);
  
  useEffect(() => {
    if (selectedTenant) {
      loadModules(selectedTenant.id);
      loadHistory(selectedTenant.id);
    }
  }, [selectedTenant]);
  
  const loadTenants = async () => {
    const data = await tenantDeploymentService.getTenants();
    setTenants(data);
  };
  
  const loadModules = async (tenantId: string) => {
    const data = await tenantDeploymentService.getAvailableModules(tenantId);
    setAvailableModules(data);
  };
  
  const loadHistory = async (tenantId: string) => {
    const data = await tenantDeploymentService.getDeploymentHistory(tenantId);
    setDeploymentHistory(data);
  };
  
  const handleTenantSelect = (tenant: Tenant) => {
    setSelectedTenant(tenant);
    setSelectedEnvironment(tenant.environment);
    setSelectedModules([]);
    setModuleFeatureFlags({});
    setValidationResults(null);
    setDeploymentResult(null);
    setVerificationResult(null);
  };

  // Group tenants by organization for display
  const getUniqueOrgs = () => {
    const orgMap = new Map<string, Tenant[]>();
    tenants.forEach(t => {
      const existing = orgMap.get(t.organizationId) || [];
      existing.push(t);
      orgMap.set(t.organizationId, existing);
    });
    return orgMap;
  };
  
  const handleModuleToggle = (moduleId: string) => {
    setSelectedModules(prev => 
      prev.includes(moduleId) 
        ? prev.filter(id => id !== moduleId)
        : [...prev, moduleId]
    );
  };
  
  const handleFeatureFlagToggle = (moduleId: string, flag: string) => {
    setModuleFeatureFlags(prev => {
      const current = prev[moduleId] || [];
      return {
        ...prev,
        [moduleId]: current.includes(flag)
          ? current.filter(f => f !== flag)
          : [...current, flag]
      };
    });
  };
  
  const runValidation = async () => {
    if (!selectedTenant || selectedModules.length === 0) return;
    
    setIsValidating(true);
    try {
      const result = await tenantDeploymentService.validateDeployment(
        selectedTenant.id,
        selectedModules
      );
      setValidationResults(result);
      
      if (result.valid) {
        toast.success('All modules passed validation');
      } else {
        toast.error('Some modules failed validation');
      }
    } catch (error) {
      toast.error('Validation failed');
    } finally {
      setIsValidating(false);
    }
  };
  
  const applyACLTemplate = (templateId: string) => {
    setSelectedTemplate(templateId);
    const templates = tenantDeploymentService.getACLTemplates();
    const template = templates.find(t => t.id === templateId);
    
    if (template && template.config) {
      const configs: ACLConfig[] = selectedModules.map(moduleId => ({
        moduleId,
        permissions: template.config.permissions || [],
        dataScope: template.config.dataScope || { type: 'patient' }
      }));
      setAclConfigs(configs);
    }
  };
  
  const executeDeploy = async () => {
    if (!selectedTenant) return;
    
    setIsDeploying(true);
    try {
      const modules = selectedModules.map(moduleId => ({
        moduleId,
        featureFlags: moduleFeatureFlags[moduleId] || []
      }));
      
      const result = await tenantDeploymentService.executeDeployment(
        selectedTenant.id,
        modules,
        aclConfigs,
        selectedEnvironment
      );
      
      setDeploymentResult(result);
      
      if (result.success) {
        toast.success(`Deployment to ${ENV_CONFIG[selectedEnvironment].label} executed successfully`);
        setCurrentStep('verify');
      } else {
        toast.error('Deployment failed');
      }
    } catch (error) {
      toast.error('Deployment error');
    } finally {
      setIsDeploying(false);
    }
  };
  
  const runVerification = async () => {
    if (!selectedTenant || !deploymentResult?.deploymentId) return;
    
    setIsVerifying(true);
    try {
      const result = await tenantDeploymentService.verifyDeployment(
        selectedTenant.id,
        deploymentResult.deploymentId
      );
      
      setVerificationResult(result);
      
      if (result.passed) {
        toast.success('All verification checks passed - Module is now Active');
      } else {
        toast.error('Verification failed - Consider rollback');
      }
    } catch (error) {
      toast.error('Verification error');
    } finally {
      setIsVerifying(false);
    }
  };
  
  const handleRollback = async (deploymentId: string) => {
    const result = await tenantDeploymentService.rollbackDeployment(deploymentId);
    if (result.success) {
      toast.success(result.message);
      if (selectedTenant) {
        loadHistory(selectedTenant.id);
      }
    } else {
      toast.error('Rollback failed');
    }
  };

  const handlePromoteToProduction = async (deploymentId: string) => {
    if (!selectedTenant) return;
    const result = await tenantDeploymentService.promoteToProduction(selectedTenant.id, deploymentId);
    if (result.success) {
      toast.success('Successfully promoted to Production!');
      loadHistory(selectedTenant.id);
    } else {
      toast.error(result.errors.join(', '));
    }
  };

  const handleProvisionUser = async () => {
    if (!selectedTenant || !provisionEmail || !provisionFirstName || !provisionLastName) {
      toast.error('Please fill all fields');
      return;
    }
    
    setIsProvisioning(true);
    try {
      const result = await tenantDeploymentService.provisionUsersToEnvironment(
        selectedTenant.id,
        provisionEnv,
        [{ email: provisionEmail, firstName: provisionFirstName, lastName: provisionLastName, role: provisionRole }]
      );
      
      if (result.success) {
        toast.success(`User provisioned to ${ENV_CONFIG[provisionEnv].label}`);
        setProvisionEmail('');
        setProvisionFirstName('');
        setProvisionLastName('');
        setProvisionedUsers(tenantDeploymentService.getProvisionedUsers(selectedTenant.id));
      } else {
        toast.error(result.errors.join(', '));
      }
    } catch (error) {
      toast.error('Provisioning failed');
    } finally {
      setIsProvisioning(false);
    }
  };

  const handleQuickDeploy = async (templateId: string) => {
    if (!selectedTenant) {
      toast.error('Please select a tenant first');
      return;
    }
    const templates = tenantDeploymentService.getQuickDeployTemplates();
    const template = templates.find(t => t.id === templateId);
    if (!template) return;

    setSelectedModules(template.moduleIds);
    setSelectedEnvironment(template.targetEnvironment);
    applyACLTemplate(template.aclTemplateId);
    setCurrentStep('validation');
    setActiveTab('wizard');
    toast.info(`Quick Deploy: ${template.name} — modules selected, proceeding to validation`);
  };
  
  const goToStep = (step: WizardStep) => {
    const stepIndex = WIZARD_STEPS.findIndex(s => s.id === step);
    const currentIndex = WIZARD_STEPS.findIndex(s => s.id === currentStep);
    
    if (stepIndex <= currentIndex) {
      setCurrentStep(step);
      return;
    }
    
    if (step === 'environment' && !selectedTenant) {
      toast.error('Please select a tenant first');
      return;
    }
    if (step === 'modules' && !selectedTenant) {
      toast.error('Please select a tenant first');
      return;
    }
    if (step === 'validation' && selectedModules.length === 0) {
      toast.error('Please select at least one module');
      return;
    }
    if (step === 'acl' && (!validationResults || !validationResults.valid)) {
      toast.error('All modules must pass validation first');
      return;
    }
    if (step === 'deploy' && aclConfigs.length === 0) {
      toast.error('Please configure ACL first');
      return;
    }
    if (step === 'verify' && !deploymentResult?.success) {
      toast.error('Deployment must succeed first');
      return;
    }
    
    setCurrentStep(step);
  };
  
  const getStepStatus = (stepId: WizardStep): 'complete' | 'current' | 'pending' => {
    const stepIndex = WIZARD_STEPS.findIndex(s => s.id === stepId);
    const currentIndex = WIZARD_STEPS.findIndex(s => s.id === currentStep);
    
    if (stepIndex < currentIndex) return 'complete';
    if (stepIndex === currentIndex) return 'current';
    return 'pending';
  };
  
  const getHealthStatusColor = (status: string) => {
    switch (status) {
      case 'healthy': return 'bg-green-500';
      case 'warning': return 'bg-yellow-500';
      case 'critical': return 'bg-red-500';
      case 'inactive': return 'bg-gray-400';
      default: return 'bg-muted';
    }
  };
  
  const getComplianceBadgeColor = (profile: string) => {
    switch (profile) {
      case 'HIPAA': return 'bg-blue-500/20 text-blue-500 border-blue-500/30';
      case 'GDPR': return 'bg-purple-500/20 text-purple-500 border-purple-500/30';
      case 'PDPA_Malaysia': return 'bg-green-500/20 text-green-500 border-green-500/30';
      case 'DPDP_India': return 'bg-orange-500/20 text-orange-500 border-orange-500/30';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  const getEnvBadge = (env: TenantEnvironment) => {
    const config = ENV_CONFIG[env];
    return (
      <Badge variant="outline" className={`text-[10px] sm:text-xs ${config.color}`}>
        {config.label}
      </Badge>
    );
  };
  
  const renderTenantSelection = () => {
    const orgMap = getUniqueOrgs();
    const orgEntries = Array.from(orgMap.entries());

    return (
      <div className="space-y-3 sm:space-y-4">
        <p className="text-sm text-muted-foreground">Select an organization. Each org has Dev, Test, and Prod environment instances.</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
          {orgEntries.map(([orgId, orgTenants]) => {
            const sample = orgTenants[0];
            const isSelected = selectedTenant?.organizationId === orgId;
            return (
              <Card 
                key={orgId}
                className={`cursor-pointer transition-all hover:border-primary ${
                  isSelected ? 'border-primary ring-2 ring-primary/20' : ''
                }`}
                onClick={() => handleTenantSelect(orgTenants.find(t => t.environment === 'test') || orgTenants[0])}
              >
                <CardHeader className="pb-2 px-3 sm:px-6 pt-3 sm:pt-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Building2 className="h-4 w-4 sm:h-5 sm:w-5 text-primary shrink-0" />
                      <CardTitle className="text-sm sm:text-base truncate">{sample.name}</CardTitle>
                    </div>
                  </div>
                  <CardDescription className="flex flex-wrap items-center gap-1 sm:gap-2 mt-1">
                    <Badge variant="secondary" className="text-[10px] sm:text-xs">{sample.customerType}</Badge>
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-2 px-3 sm:px-6 pb-3 sm:pb-4">
                  <div className="space-y-1.5 sm:space-y-2">
                    <div className="flex flex-wrap gap-1">
                      {sample.complianceProfiles.map(profile => (
                        <Badge key={profile} variant="outline" className={`text-[9px] sm:text-xs ${getComplianceBadgeColor(profile)}`}>
                          {profile}
                        </Badge>
                      ))}
                    </div>
                    <div className="flex gap-1 mt-2">
                      {orgTenants.map(t => (
                        <Badge key={t.environment} variant="outline" className={`text-[9px] ${ENV_CONFIG[t.environment].color}`}>
                          {t.environment.charAt(0).toUpperCase() + t.environment.slice(1)}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    );
  };

  const renderEnvironmentSelection = () => (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Choose the target environment for this deployment. Users should be provisioned to <strong>Test</strong> for UAT before promoting to Production.
      </p>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {(['dev', 'test', 'production'] as TenantEnvironment[]).map(env => {
          const config = ENV_CONFIG[env];
          const Icon = config.icon;
          const isSelected = selectedEnvironment === env;
          const isDevLocked = env === 'dev' && !isSuperUser;
          return (
            <Card
              key={env}
              className={`transition-all ${
                isDevLocked ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:border-primary'
              } ${isSelected ? 'border-primary ring-2 ring-primary/20' : ''}`}
              onClick={() => {
                if (isDevLocked) {
                  toast.error('Dev environment is restricted to Super Users only');
                  return;
                }
                setSelectedEnvironment(env);
                if (selectedTenant) {
                  const envTenant = tenants.find(
                    t => t.organizationId === selectedTenant.organizationId && t.environment === env
                  );
                  if (envTenant) setSelectedTenant(envTenant);
                }
              }}
            >
              <CardHeader className="pb-2">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${config.color}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <CardTitle className="text-base">{config.label}</CardTitle>
                      {env === 'dev' && (
                        <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-amber-500/40 text-amber-500">
                          {isDevLocked ? <Lock className="h-2.5 w-2.5 mr-0.5" /> : null}
                          Super Users Only
                        </Badge>
                      )}
                    </div>
                    <CardDescription className="text-xs">{config.description}</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {env === 'dev' && (
                  <Alert className="bg-amber-500/5 border-amber-500/20">
                    <Code className="h-3.5 w-3.5 text-amber-500" />
                    <AlertDescription className="text-xs text-amber-500">
                      All code & logic changes originate here
                    </AlertDescription>
                  </Alert>
                )}
                {(env === 'test' || env === 'production') && (
                  <Alert className={env === 'test' ? 'bg-blue-500/5 border-blue-500/20' : 'bg-green-500/5 border-green-500/20'}>
                    <Users className={`h-3.5 w-3.5 ${env === 'test' ? 'text-blue-500' : 'text-green-500'}`} />
                    <AlertDescription className={`text-xs ${env === 'test' ? 'text-blue-500' : 'text-green-500'}`}>
                      User provisioning, logo & regional settings available
                    </AlertDescription>
                  </Alert>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
  
  const renderModuleSelection = () => {
    const prodModules = availableModules.filter(m => m.environment === 'production');
    const devModules = availableModules.filter(m => m.environment === 'dev');
    
    const renderModuleCard = (module: DeployableModule & { isEnabled?: boolean }) => (
      <Card 
        key={module.id}
        className={`${module.isEnabled ? 'opacity-50' : ''} ${
          selectedModules.includes(module.id) ? 'border-primary ring-1 ring-primary/20' : ''
        }`}
      >
        <CardHeader className="pb-2 px-3 sm:px-6 pt-3 sm:pt-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Checkbox
                checked={selectedModules.includes(module.id)}
                onCheckedChange={() => !module.isEnabled && handleModuleToggle(module.id)}
                disabled={module.isEnabled}
                className="shrink-0"
              />
              <div className="min-w-0">
                <CardTitle className="text-xs sm:text-sm truncate">{module.name}</CardTitle>
                <span className="text-[10px] sm:text-xs text-muted-foreground">v{module.version}</span>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {module.environment === 'dev' && (
                <Badge variant="outline" className="text-[9px] sm:text-xs bg-amber-500/20 text-amber-500">DEV</Badge>
              )}
              <Badge 
                variant={module.qaTwinStatus === 'passed' ? 'default' : 'destructive'}
                className="text-[9px] sm:text-xs"
              >
                {module.qaTwinStatus === 'passed' ? (
                  <><CheckCircle2 className="h-2.5 w-2.5 sm:h-3 sm:w-3 mr-0.5" /> QA</> 
                ) : module.qaTwinStatus === 'failed' ? (
                  <><XCircle className="h-2.5 w-2.5 sm:h-3 sm:w-3 mr-0.5" /> QA</>
                ) : (
                  'Pending'
                )}
              </Badge>
            </div>
          </div>
        </CardHeader>
        {selectedModules.includes(module.id) && (
          <CardContent className="pt-2 px-3 sm:px-6 pb-3 sm:pb-4">
            <div className="space-y-2">
              <Label className="text-[10px] sm:text-xs font-medium">Feature Flags</Label>
              <div className="flex flex-wrap gap-2">
                {module.featureFlags.map(flag => (
                  <div key={flag} className="flex items-center gap-1">
                    <Checkbox
                      id={`${module.id}-${flag}`}
                      checked={(moduleFeatureFlags[module.id] || []).includes(flag)}
                      onCheckedChange={() => handleFeatureFlagToggle(module.id, flag)}
                    />
                    <Label htmlFor={`${module.id}-${flag}`} className="text-[10px] sm:text-xs">{flag}</Label>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        )}
      </Card>
    );
    
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Deploying to:</span>
          {getEnvBadge(selectedEnvironment)}
          <span className="text-sm font-medium">{selectedTenant?.name}</span>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
          <div className="space-y-2 sm:space-y-3">
            <h3 className="font-semibold text-sm sm:text-base flex items-center gap-2">
              <Server className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> Production Modules
            </h3>
            <ScrollArea className="h-[300px] sm:h-[400px] pr-2 sm:pr-4">
              <div className="space-y-2 sm:space-y-3">
                {prodModules.map(renderModuleCard)}
              </div>
            </ScrollArea>
          </div>
          {selectedEnvironment !== 'production' && devModules.length > 0 && (
            <div className="space-y-2 sm:space-y-3">
              <h3 className="font-semibold text-sm sm:text-base flex items-center gap-2 text-amber-500">
                <Layers className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> Development Modules
              </h3>
              <Alert variant="destructive" className="bg-amber-500/10 border-amber-500/30 text-amber-500">
                <AlertTriangle className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                <AlertDescription className="text-[10px] sm:text-xs">
                  Dev modules require passing QA Twin™ status before deployment
                </AlertDescription>
              </Alert>
              <ScrollArea className="h-[250px] sm:h-[350px] pr-2 sm:pr-4">
                <div className="space-y-2 sm:space-y-3">
                  {devModules.map(renderModuleCard)}
                </div>
              </ScrollArea>
            </div>
          )}
        </div>
      </div>
    );
  };
  
  const renderValidation = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold">Pre-Deployment Validation</h3>
          <p className="text-sm text-muted-foreground">
            Running QA Twin™ validation on selected modules for {ENV_CONFIG[selectedEnvironment].label}
          </p>
        </div>
        <Button onClick={runValidation} disabled={isValidating}>
          {isValidating ? (
            <><RefreshCw className="h-4 w-4 mr-2 animate-spin" /> Validating...</>
          ) : (
            <><Play className="h-4 w-4 mr-2" /> Run Validation</>
          )}
        </Button>
      </div>
      
      {isValidating && (
        <Card>
          <CardContent className="py-6">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Validating modules...</span>
                <span>Please wait</span>
              </div>
              <Progress value={66} className="animate-pulse" />
            </div>
          </CardContent>
        </Card>
      )}
      
      {validationResults && (
        <div className="space-y-3">
          <Alert variant={validationResults.valid ? 'default' : 'destructive'}>
            {validationResults.valid ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
            <AlertTitle>{validationResults.valid ? 'All Validations Passed' : 'Validation Failed'}</AlertTitle>
            <AlertDescription>
              {validationResults.valid 
                ? 'All selected modules passed QA Twin™ validation. You may proceed.'
                : 'Some modules failed validation. Fix issues before proceeding.'}
            </AlertDescription>
          </Alert>
          
          {validationResults.results.map((result: any) => {
            const module = availableModules.find(m => m.id === result.moduleId);
            return (
              <Card key={result.moduleId}>
                <CardContent className="py-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {result.passed ? <CheckCircle2 className="h-5 w-5 text-green-500" /> : <XCircle className="h-5 w-5 text-destructive" />}
                      <span className="font-medium">{module?.name || result.moduleId}</span>
                    </div>
                    <Badge variant={result.passed ? 'default' : 'destructive'}>{result.passed ? 'Passed' : 'Failed'}</Badge>
                  </div>
                  {result.errors.length > 0 && (
                    <div className="mt-2 space-y-1">
                      {result.errors.map((err: string, i: number) => (
                        <p key={i} className="text-sm text-destructive flex items-center gap-1"><XCircle className="h-3 w-3" /> {err}</p>
                      ))}
                    </div>
                  )}
                  {result.warnings.length > 0 && (
                    <div className="mt-2 space-y-1">
                      {result.warnings.map((warn: string, i: number) => (
                        <p key={i} className="text-sm text-amber-500 flex items-center gap-1"><AlertTriangle className="h-3 w-3" /> {warn}</p>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
  
  const renderACLConfiguration = () => {
    const templates = tenantDeploymentService.getACLTemplates();
    
    return (
      <div className="space-y-6">
        <div>
          <h3 className="font-semibold mb-2">ACL Template</h3>
          <p className="text-sm text-muted-foreground mb-4">Choose a pre-configured template or customize permissions</p>
          
          <RadioGroup value={selectedTemplate} onValueChange={applyACLTemplate}>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {templates.map(template => (
                <Card key={template.id} className={`cursor-pointer ${selectedTemplate === template.id ? 'border-primary ring-1 ring-primary/20' : ''}`}>
                  <CardHeader className="pb-2">
                    <div className="flex items-center gap-2">
                      <RadioGroupItem value={template.id} id={template.id} />
                      <Label htmlFor={template.id} className="font-medium cursor-pointer">{template.name}</Label>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-xs text-muted-foreground">{template.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </RadioGroup>
        </div>
        
        <Separator />
        
        <div>
          <h3 className="font-semibold mb-2">Data Scope</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="p-4 border-primary">
              <div className="flex items-center gap-2"><Lock className="h-4 w-4 text-primary" /><span className="font-medium">Patient-Level</span></div>
              <p className="text-xs text-muted-foreground mt-1">Users can only access data of patients assigned to them</p>
            </Card>
            <Card className="p-4">
              <div className="flex items-center gap-2"><Database className="h-4 w-4" /><span className="font-medium">Organization-Level</span></div>
              <p className="text-xs text-muted-foreground mt-1">Users can access all data within their organization</p>
            </Card>
            <Card className="p-4 opacity-50">
              <div className="flex items-center gap-2"><Unlock className="h-4 w-4" /><span className="font-medium">Cross-Organization</span></div>
              <p className="text-xs text-muted-foreground mt-1">Research tenants only - anonymized cross-org access</p>
            </Card>
          </div>
        </div>
        
        <Separator />
        
        <div>
          <h3 className="font-semibold mb-2">Permission Matrix Preview</h3>
          <Card>
            <CardContent className="p-4">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-2 pr-4">Role</th>
                      <th className="text-center px-2">Read</th>
                      <th className="text-center px-2">Write</th>
                      <th className="text-center px-2">Execute</th>
                      <th className="text-center px-2">Admin</th>
                    </tr>
                  </thead>
                  <tbody>
                    {aclConfigs[0]?.permissions.map(perm => (
                      <tr key={perm.role} className="border-b">
                        <td className="py-2 pr-4 font-medium capitalize">{perm.role.replace('_', ' ')}</td>
                        {(['read', 'write', 'execute', 'admin'] as const).map(action => (
                          <td key={action} className="text-center">
                            {perm.actions.includes(action) 
                              ? <CheckCircle2 className="h-4 w-4 text-green-500 mx-auto" />
                              : <XCircle className="h-4 w-4 text-muted-foreground mx-auto" />}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  };
  
  const renderDeployment = () => (
    <div className="space-y-6">
      <Alert>
        <AlertTriangle className="h-4 w-4" />
        <AlertTitle>Deployment Preview</AlertTitle>
        <AlertDescription>
          Review the deployment configuration before proceeding. Deploying to <strong>{ENV_CONFIG[selectedEnvironment].label}</strong>.
        </AlertDescription>
      </Alert>
      
      <Card>
        <CardHeader><CardTitle className="text-lg">Deployment Summary</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-muted-foreground">Tenant</Label>
              <p className="font-medium">{selectedTenant?.name}</p>
            </div>
            <div>
              <Label className="text-muted-foreground">Environment</Label>
              <div className="mt-1">{getEnvBadge(selectedEnvironment)}</div>
            </div>
          </div>
          
          <Separator />
          
          <div>
            <Label className="text-muted-foreground">Modules to Deploy</Label>
            <div className="flex flex-wrap gap-2 mt-2">
              {selectedModules.map(moduleId => {
                const module = availableModules.find(m => m.id === moduleId);
                return <Badge key={moduleId} variant="secondary">{module?.name} v{module?.version}</Badge>;
              })}
            </div>
          </div>
          
          <Separator />
          
          <div>
            <Label className="text-muted-foreground">ACL Configuration</Label>
            <p className="text-sm mt-1">{selectedTemplate.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase())}</p>
          </div>
        </CardContent>
      </Card>
      
      <div className="flex justify-end gap-3">
        <Button variant="outline" onClick={() => setCurrentStep('acl')}>
          <ArrowLeft className="h-4 w-4 mr-2" /> Back
        </Button>
        <Button onClick={executeDeploy} disabled={isDeploying}>
          {isDeploying ? (
            <><RefreshCw className="h-4 w-4 mr-2 animate-spin" /> Deploying...</>
          ) : (
            <><Play className="h-4 w-4 mr-2" /> Deploy to {ENV_CONFIG[selectedEnvironment].label}</>
          )}
        </Button>
      </div>
      
      {deploymentResult && (
        <Alert variant={deploymentResult.success ? 'default' : 'destructive'}>
          {deploymentResult.success ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
          <AlertTitle>{deploymentResult.success ? 'Deployment Successful' : 'Deployment Failed'}</AlertTitle>
          <AlertDescription>
            {deploymentResult.success 
              ? `Deployment ID: ${deploymentResult.deploymentId}. Proceed to verification.`
              : deploymentResult.errors.join(', ')}
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
  
  const renderVerification = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold">Post-Deployment Verification</h3>
          <p className="text-sm text-muted-foreground">Running automated verification checks on {ENV_CONFIG[selectedEnvironment].label}</p>
        </div>
        <Button onClick={runVerification} disabled={isVerifying}>
          {isVerifying ? (
            <><RefreshCw className="h-4 w-4 mr-2 animate-spin" /> Verifying...</>
          ) : (
            <><CheckCircle2 className="h-4 w-4 mr-2" /> Run Verification</>
          )}
        </Button>
      </div>
      
      {isVerifying && (
        <Card>
          <CardContent className="py-6">
            <div className="space-y-2">
              <div className="flex justify-between text-sm"><span>Running verification checks...</span></div>
              <Progress value={50} className="animate-pulse" />
            </div>
          </CardContent>
        </Card>
      )}
      
      {verificationResult && (
        <div className="space-y-4">
          <Alert variant={verificationResult.passed ? 'default' : 'destructive'}>
            {verificationResult.passed ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
            <AlertTitle>{verificationResult.passed ? 'All Checks Passed' : 'Verification Failed'}</AlertTitle>
            <AlertDescription>
              {verificationResult.passed 
                ? `All modules are now Active on ${ENV_CONFIG[selectedEnvironment].label}.${selectedEnvironment === 'test' ? ' You can now provision test users or promote to Production.' : ''}`
                : 'Some checks failed. Consider rolling back this deployment.'}
            </AlertDescription>
          </Alert>
          
          <Card>
            <CardHeader><CardTitle className="text-lg">Verification Results</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {verificationResult.checks.map((check: any, i: number) => (
                <div key={i} className="flex items-center justify-between py-2 border-b last:border-0">
                  <div className="flex items-center gap-2">
                    {check.passed ? <CheckCircle2 className="h-5 w-5 text-green-500" /> : <XCircle className="h-5 w-5 text-destructive" />}
                    <span className="font-medium">{check.name}</span>
                  </div>
                  <span className="text-sm text-muted-foreground">{check.details}</span>
                </div>
              ))}
            </CardContent>
          </Card>

          {verificationResult.passed && (selectedEnvironment === 'test' || selectedEnvironment === 'production') && (
            <div className="flex gap-3">
              <Button onClick={() => setActiveTab('provision')} variant="outline">
                <UserPlus className="h-4 w-4 mr-2" /> Provision {selectedEnvironment === 'production' ? 'Production' : 'Test'} Users
              </Button>
            </div>
          )}
          
          {!verificationResult.passed && (
            <div className="flex justify-end">
              <Button variant="destructive" onClick={() => deploymentResult && handleRollback(deploymentResult.deploymentId)}>
                <RotateCcw className="h-4 w-4 mr-2" /> Rollback Deployment
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );

  const renderQuickDeployTemplates = () => {
    const templates = tenantDeploymentService.getQuickDeployTemplates();
    return (
      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold">Quick Deploy Templates</h2>
          <p className="text-sm text-muted-foreground">One-click deployment bundles — auto-selects modules, ACL, and deploys to Test</p>
        </div>
        {!selectedTenant && (
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>Select a tenant in the Wizard tab first, then return here to quick deploy.</AlertDescription>
          </Alert>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {templates.map(template => (
            <Card key={template.id} className="hover:border-primary transition-all">
              <CardHeader className="pb-2">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{template.icon}</span>
                  <div>
                    <CardTitle className="text-base">{template.name}</CardTitle>
                    <CardDescription className="text-xs">{template.description}</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-1 mb-3">
                  {template.moduleIds.map(id => {
                    const mod = availableModules.find(m => m.id === id);
                    return <Badge key={id} variant="outline" className="text-[9px]">{mod?.name || id}</Badge>;
                  })}
                </div>
                <div className="flex items-center justify-between">
                  <Badge variant="outline" className={ENV_CONFIG[template.targetEnvironment].color}>
                    Deploy to {ENV_CONFIG[template.targetEnvironment].label}
                  </Badge>
                  <Button size="sm" onClick={() => handleQuickDeploy(template.id)} disabled={!selectedTenant}>
                    <Zap className="h-3.5 w-3.5 mr-1" /> Quick Deploy
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  };

  const renderProvisionUsers = () => (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold flex items-center gap-2">
          <UserPlus className="h-5 w-5 text-primary" /> Provision Users
        </h2>
        <p className="text-sm text-muted-foreground">Add users to the Test environment for UAT. Production provisioning requires promotion.</p>
      </div>

      {!selectedTenant ? (
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>Select a tenant first in the Wizard tab.</AlertDescription>
        </Alert>
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Add User to {selectedTenant.name}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs">First Name</Label>
                  <Input value={provisionFirstName} onChange={e => setProvisionFirstName(e.target.value)} placeholder="First name" />
                </div>
                <div>
                  <Label className="text-xs">Last Name</Label>
                  <Input value={provisionLastName} onChange={e => setProvisionLastName(e.target.value)} placeholder="Last name" />
                </div>
              </div>
              <div>
                <Label className="text-xs">Email</Label>
                <Input value={provisionEmail} onChange={e => setProvisionEmail(e.target.value)} placeholder="user@example.com" type="email" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs">Role</Label>
                  <Select value={provisionRole} onValueChange={setProvisionRole}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="patient">Patient</SelectItem>
                      <SelectItem value="physician">Physician</SelectItem>
                      <SelectItem value="nurse">Nurse</SelectItem>
                      <SelectItem value="org_admin">Org Admin</SelectItem>
                      <SelectItem value="caregiver">Caregiver</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs">Environment</Label>
                  <Select value={provisionEnv} onValueChange={v => setProvisionEnv(v as TenantEnvironment)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="test">Test (UAT)</SelectItem>
                      <SelectItem value="dev" disabled>Dev (blocked)</SelectItem>
                      <SelectItem value="production" disabled>Production (blocked)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <Button onClick={handleProvisionUser} disabled={isProvisioning} className="w-full">
                {isProvisioning ? <><RefreshCw className="h-4 w-4 mr-2 animate-spin" /> Provisioning...</> : <><UserPlus className="h-4 w-4 mr-2" /> Provision User</>}
              </Button>
            </CardContent>
          </Card>

          {provisionedUsers.length > 0 && (
            <Card>
              <CardHeader><CardTitle className="text-base">Provisioned Users</CardTitle></CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {provisionedUsers.map((user, i) => (
                    <div key={i} className="flex items-center justify-between py-2 border-b last:border-0">
                      <div>
                        <p className="font-medium text-sm">{user.firstName} {user.lastName}</p>
                        <p className="text-xs text-muted-foreground">{user.email}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className="text-xs">{user.role}</Badge>
                        {getEnvBadge(user.environment)}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
  
  const renderDashboard = () => (
    <div className="space-y-4 sm:space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <Card>
          <CardHeader className="pb-2 px-3 sm:px-6 pt-3 sm:pt-4">
            <CardTitle className="text-sm sm:text-lg flex items-center gap-2">
              <Building2 className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
              Organizations
            </CardTitle>
          </CardHeader>
          <CardContent className="px-3 sm:px-6 pb-3 sm:pb-4">
            <p className="text-2xl sm:text-3xl font-bold">{getUniqueOrgs().size}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2 px-3 sm:px-6 pt-3 sm:pt-4">
            <CardTitle className="text-sm sm:text-lg flex items-center gap-2">
              <Server className="h-4 w-4 sm:h-5 sm:w-5 text-muted-foreground" />
              Instances
            </CardTitle>
          </CardHeader>
          <CardContent className="px-3 sm:px-6 pb-3 sm:pb-4">
            <p className="text-2xl sm:text-3xl font-bold">{tenants.length}</p>
            <p className="text-[10px] text-muted-foreground">Dev + Test + Prod</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2 px-3 sm:px-6 pt-3 sm:pt-4">
            <CardTitle className="text-sm sm:text-lg flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 sm:h-5 sm:w-5 text-green-500" />
              Healthy
            </CardTitle>
          </CardHeader>
          <CardContent className="px-3 sm:px-6 pb-3 sm:pb-4">
            <p className="text-2xl sm:text-3xl font-bold text-green-500">
              {tenants.filter(t => t.healthStatus === 'healthy').length}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2 px-3 sm:px-6 pt-3 sm:pt-4">
            <CardTitle className="text-sm sm:text-lg flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 sm:h-5 sm:w-5 text-amber-500" />
              Attention
            </CardTitle>
          </CardHeader>
          <CardContent className="px-3 sm:px-6 pb-3 sm:pb-4">
            <p className="text-2xl sm:text-3xl font-bold text-amber-500">
              {tenants.filter(t => t.healthStatus !== 'healthy' && t.healthStatus !== 'inactive').length}
            </p>
          </CardContent>
        </Card>
      </div>
      
      <Card>
        <CardHeader className="px-3 sm:px-6 py-3 sm:py-4">
          <CardTitle className="text-sm sm:text-base">Tenant Environment Instances</CardTitle>
        </CardHeader>
        <CardContent className="px-3 sm:px-6">
          <div className="space-y-2 sm:space-y-3">
            {Array.from(getUniqueOrgs().entries()).map(([orgId, orgTenants]) => (
              <div key={orgId} className="py-2 sm:py-3 border-b last:border-0">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-primary" />
                    <span className="font-medium text-sm">{orgTenants[0].name}</span>
                  </div>
                  <div className="flex gap-1">
                    {orgTenants[0].complianceProfiles.slice(0, 2).map(p => (
                      <Badge key={p} variant="outline" className={`text-[9px] ${getComplianceBadgeColor(p)}`}>{p}</Badge>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 pl-6">
                  {orgTenants.map(t => (
                    <button
                      key={t.id}
                      onClick={() => { handleTenantSelect(t); setActiveTab('wizard'); }}
                      className="flex items-center gap-1.5 p-2 rounded-md bg-muted/50 hover:bg-muted transition-colors text-left"
                    >
                      <div className={`w-2 h-2 rounded-full shrink-0 ${getHealthStatusColor(t.healthStatus)}`} />
                      <div className="min-w-0">
                        <span className="text-[10px] font-medium block">{ENV_CONFIG[t.environment].label}</span>
                        <span className="text-[9px] text-muted-foreground">{t.enabledModules.length} modules</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
  
  const renderHistory = () => (
    <div className="space-y-3 sm:space-y-4">
      {!selectedTenant ? (
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription className="text-xs sm:text-sm">Select a tenant to view deployment history</AlertDescription>
        </Alert>
      ) : (
        <>
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-sm sm:text-base truncate">
              History: {selectedTenant.name} — {ENV_CONFIG[selectedTenant.environment].label}
            </h3>
          </div>
          
          <div className="space-y-2 sm:space-y-3">
            {deploymentHistory.map(deployment => (
              <Card key={deployment.id}>
                <CardContent className="py-3 sm:py-4 px-3 sm:px-6">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-4">
                    <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                      <div className="p-1.5 sm:p-2 rounded-lg bg-primary/10 shrink-0">
                        <Package className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium text-sm sm:text-base truncate">{deployment.moduleName}</p>
                        <p className="text-[10px] sm:text-sm text-muted-foreground">
                          v{deployment.version} · {new Date(deployment.deployedAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between sm:justify-end gap-2 pl-9 sm:pl-0">
                      {getEnvBadge(deployment.environment || 'test')}
                      <Badge variant={deployment.status === 'active' || deployment.status === 'verified' ? 'default' : 'secondary'} className="text-[10px] sm:text-xs">
                        {deployment.status}
                      </Badge>
                      <div className="flex gap-1">
                        {deployment.canPromote && (
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => handlePromoteToProduction(deployment.id)}
                            className="h-7 sm:h-8 px-2 text-[10px] sm:text-xs"
                            title="Promote to Production"
                          >
                            <ArrowUpCircle className="h-3.5 w-3.5 mr-1 text-green-500" /> Promote
                          </Button>
                        )}
                        {deployment.canRollback && (
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => handleRollback(deployment.id)}
                            className="h-7 sm:h-8 w-7 sm:w-8 p-0"
                          >
                            <RotateCcw className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
  
  const renderStepContent = () => {
    switch (currentStep) {
      case 'tenant': return renderTenantSelection();
      case 'environment': return renderEnvironmentSelection();
      case 'modules': return renderModuleSelection();
      case 'validation': return renderValidation();
      case 'acl': return renderACLConfiguration();
      case 'deploy': return renderDeployment();
      case 'verify': return renderVerification();
      default: return null;
    }
  };
  
  return (
    <div className="container mx-auto px-3 sm:px-4 md:px-6 py-4 sm:py-6 space-y-4 sm:space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold flex items-center gap-2">
            <Building2 className="h-5 w-5 sm:h-6 sm:w-6 text-primary shrink-0" />
            <span className="truncate">Tenant Deployment</span>
          </h1>
          <p className="text-[10px] sm:text-sm text-muted-foreground truncate">
            Deploy and manage modules across Dev → Test → Production environments
          </p>
        </div>
        {selectedTenant && (
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Active:</span>
            <Badge variant="outline" className="text-xs">{selectedTenant.name}</Badge>
            {getEnvBadge(selectedEnvironment)}
          </div>
        )}
      </div>
      
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)}>
        <TabsList className="grid w-full grid-cols-5 h-auto">
          <TabsTrigger value="wizard" className="flex items-center justify-center gap-1 sm:gap-2 py-2 sm:py-1.5 text-[10px] sm:text-sm">
            <Play className="h-3 w-3 sm:h-4 sm:w-4" />
            <span className="hidden sm:inline">Deploy </span>Wizard
          </TabsTrigger>
          <TabsTrigger value="templates" className="flex items-center justify-center gap-1 sm:gap-2 py-2 sm:py-1.5 text-[10px] sm:text-sm">
            <Zap className="h-3 w-3 sm:h-4 sm:w-4" />
            <span className="hidden sm:inline">Quick </span>Deploy
          </TabsTrigger>
          <TabsTrigger value="provision" className="flex items-center justify-center gap-1 sm:gap-2 py-2 sm:py-1.5 text-[10px] sm:text-sm">
            <Users className="h-3 w-3 sm:h-4 sm:w-4" />
            <span className="hidden sm:inline">Provision</span>
          </TabsTrigger>
          <TabsTrigger value="dashboard" className="flex items-center justify-center gap-1 sm:gap-2 py-2 sm:py-1.5 text-[10px] sm:text-sm">
            <Server className="h-3 w-3 sm:h-4 sm:w-4" />
            Dashboard
          </TabsTrigger>
          <TabsTrigger value="history" className="flex items-center justify-center gap-1 sm:gap-2 py-2 sm:py-1.5 text-[10px] sm:text-sm">
            <History className="h-3 w-3 sm:h-4 sm:w-4" />
            History
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="wizard" className="mt-4 sm:mt-6">
          <div className="flex items-center justify-start sm:justify-between mb-4 sm:mb-6 overflow-x-auto pb-2 gap-1 sm:gap-0 -mx-3 px-3 sm:mx-0 sm:px-0">
            {WIZARD_STEPS.map((step, index) => {
              const status = getStepStatus(step.id);
              const Icon = step.icon;
              
              return (
                <React.Fragment key={step.id}>
                  <button
                    onClick={() => goToStep(step.id)}
                    className={`flex flex-col items-center gap-0.5 sm:gap-1 px-2 sm:px-3 py-1.5 sm:py-2 rounded-lg transition-all min-w-[55px] sm:min-w-[90px] shrink-0 ${
                      status === 'current' 
                        ? 'bg-primary text-primary-foreground' 
                        : status === 'complete'
                        ? 'bg-green-500/20 text-green-500'
                        : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                    <span className="text-[8px] sm:text-xs font-medium whitespace-nowrap">{step.label}</span>
                  </button>
                  {index < WIZARD_STEPS.length - 1 && (
                    <ArrowRight className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground shrink-0" />
                  )}
                </React.Fragment>
              );
            })}
          </div>
          
          <Card>
            <CardContent className="p-3 sm:p-6">
              {renderStepContent()}
            </CardContent>
          </Card>
          
          {currentStep !== 'deploy' && currentStep !== 'verify' && (
            <div className="flex justify-between mt-4">
              <Button
                variant="outline"
                disabled={currentStep === 'tenant'}
                onClick={() => {
                  const currentIndex = WIZARD_STEPS.findIndex(s => s.id === currentStep);
                  if (currentIndex > 0) {
                    setCurrentStep(WIZARD_STEPS[currentIndex - 1].id);
                  }
                }}
              >
                <ArrowLeft className="h-4 w-4 mr-2" /> Previous
              </Button>
              <Button
                onClick={() => {
                  const currentIndex = WIZARD_STEPS.findIndex(s => s.id === currentStep);
                  if (currentIndex < WIZARD_STEPS.length - 1) {
                    goToStep(WIZARD_STEPS[currentIndex + 1].id);
                  }
                }}
              >
                Next <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            </div>
          )}
        </TabsContent>

        <TabsContent value="templates" className="mt-6">
          {renderQuickDeployTemplates()}
        </TabsContent>

        <TabsContent value="provision" className="mt-6">
          {renderProvisionUsers()}
        </TabsContent>
        
        <TabsContent value="dashboard" className="mt-6">
          {renderDashboard()}
        </TabsContent>
        
        <TabsContent value="history" className="mt-6">
          {renderHistory()}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default TenantDeploymentOrchestratorPage;
