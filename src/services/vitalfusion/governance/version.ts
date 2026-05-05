/**
 * Governance Version
 * Tracks the version of the VitalFusion AI Governance Framework
 * 
 * @version 1.0.0
 */

export const GOVERNANCE_VERSION = {
  major: 1,
  minor: 0,
  patch: 0,
  build: '2024-01-01',
  
  // Framework features
  features: {
    universalContract: true,
    domainSQI: true,
    physiologicalBounds: true,
    layerEnforcement: true,
    featureRegistry: true,
    domainIsolation: true,
    repeatabilityValidation: true,
    confidenceControl: true,
    silenceHandler: true,
    governanceOrchestrator: true,
  },
  
  // Supported domains
  domains: [
    'vitals',
    'metabolic',
    'electrolytes',
    'renal',
    'neuro',
    'circadian',
  ],
  
  toString(): string {
    return `${this.major}.${this.minor}.${this.patch}`;
  },
};

/**
 * Governance compliance check
 * Returns true if all required features are enabled
 */
export function isGovernanceCompliant(): boolean {
  return Object.values(GOVERNANCE_VERSION.features).every(v => v === true);
}

/**
 * Get governance status summary
 */
export function getGovernanceStatus(): {
  version: string;
  compliant: boolean;
  features: Record<string, boolean>;
  domains: string[];
} {
  return {
    version: GOVERNANCE_VERSION.toString(),
    compliant: isGovernanceCompliant(),
    features: GOVERNANCE_VERSION.features,
    domains: GOVERNANCE_VERSION.domains,
  };
}
