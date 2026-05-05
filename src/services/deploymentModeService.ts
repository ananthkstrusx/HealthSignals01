/**
 * Deployment Mode Service
 * Manages offline vs online mode for Forecura platform
 * Integrates with licensing for air-gapped deployments
 */

import {
  DeploymentMode,
  DeploymentConfig,
  SecurityProfile,
  ForecuraModule,
  FORECURA_MODULES,
  validateLicense,
  getDeploymentModeFromConfig,
  setDeploymentMode as setLicenseDeploymentMode,
  isOfflineMode as checkOfflineMode,
  enforceLicense,
  getEffectiveConfig,
  getLicenseStatusSummary,
} from './licensing';

export type { DeploymentMode, DeploymentConfig, SecurityProfile, ForecuraModule };
export { FORECURA_MODULES };

// Event for deployment mode changes
const DEPLOYMENT_MODE_CHANGED_EVENT = 'forecura-deployment-mode-changed';

/**
 * Deployment Mode Service Class
 * Singleton pattern for centralized deployment management
 */
class DeploymentModeServiceClass {
  private config: DeploymentConfig | null = null;
  private configPromise: Promise<DeploymentConfig> | null = null;
  private listeners: Set<(mode: DeploymentMode) => void> = new Set();
  
  /**
   * Initialize and validate deployment configuration
   */
  async initialize(): Promise<DeploymentConfig> {
    if (this.configPromise) {
      return this.configPromise;
    }
    
    this.configPromise = this.loadConfig();
    this.config = await this.configPromise;
    
    // Listen for online/offline events
    window.addEventListener('online', this.handleNetworkChange.bind(this));
    window.addEventListener('offline', this.handleNetworkChange.bind(this));
    
    return this.config;
  }
  
  /**
   * Load deployment configuration
   */
  private async loadConfig(): Promise<DeploymentConfig> {
    try {
      const config = await getEffectiveConfig();
      return config;
    } catch (error) {
      console.error('Failed to load deployment config:', error);
      
      // Return safe default
      return {
        mode: 'online',
        securityProfile: 'standard',
        offlineCapabilities: {
          localFusionEngine: false,
          localLLM: false,
          localStorage: true,
          syncWhenOnline: false,
        },
        licenseInfo: {
          type: 'runtime_subscription',
          validUntil: '',
          enabledModules: [],
        },
      };
    }
  }
  
  /**
   * Get current deployment mode
   */
  getMode(): DeploymentMode {
    return this.config?.mode || getDeploymentModeFromConfig();
  }
  
  /**
   * Set deployment mode
   */
  setMode(mode: DeploymentMode): void {
    setLicenseDeploymentMode(mode);
    
    if (this.config) {
      this.config.mode = mode;
    }
    
    // Notify listeners
    this.notifyListeners(mode);
    
    // Dispatch global event
    window.dispatchEvent(new CustomEvent(DEPLOYMENT_MODE_CHANGED_EVENT, { 
      detail: { mode } 
    }));
  }
  
  /**
   * Check if currently in offline mode
   */
  isOffline(): boolean {
    return checkOfflineMode();
  }
  
  /**
   * Check if server connection is required for current operation
   */
  requiresServerConnection(): boolean {
    const mode = this.getMode();
    return mode === 'online';
  }
  
  /**
   * Get effective configuration
   */
  async getConfig(): Promise<DeploymentConfig> {
    if (!this.config) {
      await this.initialize();
    }
    return this.config!;
  }
  
  /**
   * Validate that deployment is allowed
   */
  async validateDeployment(): Promise<{
    valid: boolean;
    mode: DeploymentMode;
    errors: string[];
    warnings: string[];
  }> {
    const license = await validateLicense();
    return {
      valid: license.valid,
      mode: license.mode,
      errors: license.errors,
      warnings: license.warnings,
    };
  }
  
  /**
   * Enforce license before allowing operation
   */
  async enforceModule(module: ForecuraModule): Promise<{ allowed: boolean; reason?: string }> {
    return enforceLicense(module);
  }
  
  /**
   * Get license status summary
   */
  async getStatus() {
    return getLicenseStatusSummary();
  }
  
  /**
   * Check if local processing should be used
   */
  shouldUseLocalProcessing(): boolean {
    const mode = this.getMode();
    const offline = !navigator.onLine;
    
    return mode === 'offline' || (mode === 'hybrid' && offline);
  }
  
  /**
   * Check if sync should be attempted
   */
  shouldSync(): boolean {
    const mode = this.getMode();
    return mode === 'hybrid' && navigator.onLine;
  }
  
  /**
   * Subscribe to mode changes
   */
  onModeChange(callback: (mode: DeploymentMode) => void): () => void {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }
  
  /**
   * Notify all listeners of mode change
   */
  private notifyListeners(mode: DeploymentMode): void {
    this.listeners.forEach(cb => {
      try {
        cb(mode);
      } catch (error) {
        console.error('Mode change listener error:', error);
      }
    });
  }
  
  /**
   * Handle network status changes
   */
  private handleNetworkChange(): void {
    const mode = this.getMode();
    
    if (mode === 'hybrid') {
      // In hybrid mode, notify listeners when network changes
      this.notifyListeners(mode);
      
      // Dispatch event for components to react
      window.dispatchEvent(new CustomEvent('forecura-network-changed', {
        detail: { online: navigator.onLine, mode }
      }));
    }
  }
  
  /**
   * Get offline capabilities
   */
  getOfflineCapabilities(): {
    localFusionEngine: boolean;
    localLLM: boolean;
    localStorage: boolean;
    syncWhenOnline: boolean;
  } {
    return this.config?.offlineCapabilities || {
      localFusionEngine: false,
      localLLM: false,
      localStorage: true,
      syncWhenOnline: false,
    };
  }
  
  /**
   * Get security profile
   */
  getSecurityProfile(): SecurityProfile {
    return this.config?.securityProfile || 'standard';
  }
}

// Export singleton instance
export const deploymentModeService = new DeploymentModeServiceClass();

// Export convenience functions
export const getDeploymentMode = () => deploymentModeService.getMode();
export const setDeploymentMode = (mode: DeploymentMode) => deploymentModeService.setMode(mode);
export const isOfflineMode = () => deploymentModeService.isOffline();
export const shouldUseLocalProcessing = () => deploymentModeService.shouldUseLocalProcessing();
export const getDeploymentConfig = () => deploymentModeService.getConfig();
export const validateDeployment = () => deploymentModeService.validateDeployment();
export const enforceModuleLicense = (module: ForecuraModule) => deploymentModeService.enforceModule(module);
