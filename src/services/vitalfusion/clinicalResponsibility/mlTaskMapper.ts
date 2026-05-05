/**
 * Principle #5: Correct ML Task Mapping
 * 
 * Select output type based on signal separability:
 * - Continuous regression ONLY when justified
 * - Interval estimates when uncertainty is high
 * - Ordinal/risk bands when regression is invalid
 * 
 * Auto-downgrade when regression produces unstable or negative R²
 */

import type {
  MLTaskMapping,
  MLOutputType,
  SignalSeparability,
  TaskMappingConfig
} from '@/types/clinicalResponsibility';

// Default configuration
export const DEFAULT_TASK_MAPPING_CONFIG: TaskMappingConfig = {
  r2StabilityThreshold: 0.1, // R² variance threshold
  negativeR2AutoDowngrade: true,
  separabilityThresholds: {
    highMin: 0.7,
    mediumMin: 0.4
  }
};

// Pre-defined interval configurations for common biomarkers
const INTERVAL_CONFIGS: Record<string, { min: number; max: number; label: string }[]> = {
  bloodGlucose: [
    { min: 0, max: 70, label: 'Low' },
    { min: 70, max: 100, label: 'Normal' },
    { min: 100, max: 126, label: 'Elevated' },
    { min: 126, max: 500, label: 'High' }
  ],
  hemoglobin: [
    { min: 0, max: 10, label: 'Low' },
    { min: 10, max: 12, label: 'Below Normal' },
    { min: 12, max: 16, label: 'Normal' },
    { min: 16, max: 20, label: 'Elevated' }
  ],
  hba1c: [
    { min: 0, max: 5.7, label: 'Normal' },
    { min: 5.7, max: 6.5, label: 'Prediabetic' },
    { min: 6.5, max: 15, label: 'Diabetic' }
  ],
  cholesterol: [
    { min: 0, max: 200, label: 'Desirable' },
    { min: 200, max: 240, label: 'Borderline High' },
    { min: 240, max: 500, label: 'High' }
  ]
};

// Pre-defined ordinal configurations
const ORDINAL_CONFIGS: Record<string, string[]> = {
  cardiovascularRisk: ['Low', 'Moderate', 'High', 'Very High'],
  metabolicRisk: ['Healthy', 'At Risk', 'Concerning', 'Critical'],
  generalHealth: ['Excellent', 'Good', 'Fair', 'Poor']
};

/**
 * Assess signal separability based on historical R² values
 */
function assessSeparability(
  r2History: number[],
  config: TaskMappingConfig
): SignalSeparability {
  if (r2History.length === 0) {
    return 'insufficient';
  }
  
  const avgR2 = r2History.reduce((a, b) => a + b, 0) / r2History.length;
  const hasNegative = r2History.some(r => r < 0);
  
  if (hasNegative || avgR2 < 0.1) {
    return 'insufficient';
  }
  
  if (avgR2 >= config.separabilityThresholds.highMin) {
    return 'high';
  }
  
  if (avgR2 >= config.separabilityThresholds.mediumMin) {
    return 'medium';
  }
  
  return 'low';
}

/**
 * Determine R² stability from variance
 */
function assessR2Stability(r2History: number[]): 'stable' | 'unstable' | 'negative' {
  if (r2History.length === 0) return 'unstable';
  
  const hasNegative = r2History.some(r => r < 0);
  if (hasNegative) return 'negative';
  
  if (r2History.length < 3) return 'unstable';
  
  // Calculate variance
  const mean = r2History.reduce((a, b) => a + b, 0) / r2History.length;
  const variance = r2History.reduce((sum, r) => sum + Math.pow(r - mean, 2), 0) / r2History.length;
  
  return variance < 0.05 ? 'stable' : 'unstable';
}

/**
 * Select appropriate output type based on signal characteristics
 */
function selectOutputType(
  separability: SignalSeparability,
  r2Stability: 'stable' | 'unstable' | 'negative',
  config: TaskMappingConfig
): { type: MLOutputType; downgraded: boolean; reason: string | null } {
  // Negative R² always downgrades to ordinal
  if (r2Stability === 'negative' && config.negativeR2AutoDowngrade) {
    return {
      type: 'ordinal',
      downgraded: true,
      reason: 'Negative R² detected - regression invalid, downgraded to ordinal'
    };
  }
  
  // High separability + stable R² → continuous regression
  if (separability === 'high' && r2Stability === 'stable') {
    return {
      type: 'continuous',
      downgraded: false,
      reason: null
    };
  }
  
  // Medium separability or unstable R² → interval estimates
  if (separability === 'medium' || r2Stability === 'unstable') {
    const downgraded = separability === 'high';
    return {
      type: 'interval',
      downgraded,
      reason: downgraded ? 'Unstable R² - downgraded to interval estimates' : null
    };
  }
  
  // Low separability → ordinal
  return {
    type: 'ordinal',
    downgraded: separability !== 'low',
    reason: separability !== 'low' ? 'Low signal separability - downgraded to ordinal' : null
  };
}

/**
 * Main task mapping function
 */
export function mapMLTask(
  parameterName: string,
  r2History: number[],
  config: TaskMappingConfig = DEFAULT_TASK_MAPPING_CONFIG
): MLTaskMapping {
  const auditLog: string[] = [];
  const timestamp = new Date().toISOString();
  
  auditLog.push(`[${timestamp}] ML task mapping started for: ${parameterName}`);
  auditLog.push(`[${timestamp}] R² history: [${r2History.map(r => r.toFixed(3)).join(', ')}]`);
  
  // Assess signal separability
  const separability = assessSeparability(r2History, config);
  auditLog.push(`[${timestamp}] Signal separability: ${separability}`);
  
  // Assess R² stability
  const r2Stability = assessR2Stability(r2History);
  auditLog.push(`[${timestamp}] R² stability: ${r2Stability}`);
  
  // Determine if regression is valid
  const regressionValidity = separability === 'high' && r2Stability === 'stable';
  auditLog.push(`[${timestamp}] Regression validity: ${regressionValidity}`);
  
  // Select output type
  const { type, downgraded, reason } = selectOutputType(separability, r2Stability, config);
  
  if (downgraded) {
    auditLog.push(`[${timestamp}] AUTO-DOWNGRADE: ${reason}`);
  }
  auditLog.push(`[${timestamp}] Selected output type: ${type}`);
  
  // Build output configuration
  const outputConfig: MLTaskMapping['outputConfig'] = { type };
  
  if (type === 'interval') {
    outputConfig.intervals = INTERVAL_CONFIGS[parameterName] || [
      { min: 0, max: 33, label: 'Low' },
      { min: 33, max: 66, label: 'Medium' },
      { min: 66, max: 100, label: 'High' }
    ];
    auditLog.push(`[${timestamp}] Interval configuration applied`);
  }
  
  if (type === 'ordinal') {
    outputConfig.ordinalLevels = ORDINAL_CONFIGS[parameterName] || ['Low', 'Moderate', 'High'];
    auditLog.push(`[${timestamp}] Ordinal levels configured`);
  }
  
  auditLog.push(`[${timestamp}] ML task mapping completed`);
  
  return {
    recommendedOutputType: type,
    signalSeparability: separability,
    regressionValidity,
    r2Stability,
    autoDowngraded: downgraded,
    downgradeReason: reason,
    outputConfig,
    auditLog
  };
}

/**
 * Check if continuous regression is appropriate for a parameter
 */
export function isRegressionValid(parameterName: string, r2History: number[]): boolean {
  const mapping = mapMLTask(parameterName, r2History);
  return mapping.regressionValidity;
}

/**
 * Get the recommended output format for a value
 */
export function formatOutput(
  value: number,
  mapping: MLTaskMapping
): { display: string; raw: number } {
  switch (mapping.outputConfig.type) {
    case 'continuous':
      return { display: value.toFixed(1), raw: value };
    
    case 'interval':
      const interval = mapping.outputConfig.intervals?.find(
        i => value >= i.min && value < i.max
      ) || mapping.outputConfig.intervals?.[mapping.outputConfig.intervals.length - 1];
      return { display: interval?.label || 'Unknown', raw: value };
    
    case 'ordinal':
      const levels = mapping.outputConfig.ordinalLevels || [];
      const index = Math.min(
        Math.floor((value / 100) * levels.length),
        levels.length - 1
      );
      return { display: levels[index] || 'Unknown', raw: value };
    
    default:
      return { display: String(value), raw: value };
  }
}
