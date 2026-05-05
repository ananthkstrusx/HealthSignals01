/**
 * SpectraSense_Model_Binding_Governor
 * 
 * Binds each ML model to explicitly permitted roles.
 * Any attempt to use a model outside its bound role is refused.
 * 
 * GOVERNANCE STATEMENT:
 * - ML models guard validity and safety (validators/gates only)
 * - Proprietary formulae compute values (sealed PEFs only)
 * - Baselines define truth (lab calibration only)
 * 
 * No ML model may:
 * - Generate physiological or lab values
 * - Replace proprietary formulae
 * - Infer missing baselines
 * - Override consistency gates
 */

import { secureLog } from '@/utils/secureLogger';

// ═══════════════════════════════════════════════════════════════════════════
// MODEL ROLE TYPES
// ═══════════════════════════════════════════════════════════════════════════

export type MLModelRole = 'validator' | 'gate' | 'stratifier';

export interface ModelBinding {
  name: string;
  type: string;
  role: MLModelRole;
  inputs: string[];
  outputs: string[];
  forbidden: string[];
  description: string;
}

// ═══════════════════════════════════════════════════════════════════════════
// MODEL BINDINGS - Each ML model is strictly bound to its role
// ═══════════════════════════════════════════════════════════════════════════

export const MODEL_BINDINGS: Record<string, ModelBinding> = {
  // Gate Models - Control scan acceptance
  rPPG_Signal_Quality_Model: {
    name: 'rPPG_Signal_Quality_Model',
    type: 'CNN + Temporal Attention (MobileNet/EfficientNet-lite class)',
    role: 'gate',
    inputs: ['faceROI', 'rgbSignals', 'motionVectors', 'illumination', 'fitzpatrickReflectance'],
    outputs: ['Signal_Quality: GOOD|MARGINAL|POOR'],
    forbidden: ['producingVitals', 'smoothingSignals', 'alteringBaselines'],
    description: 'Assess whether a scan is usable for downstream processing',
  },
  
  Motion_Artifact_Model: {
    name: 'Motion_Artifact_Model',
    type: 'CNN + Optical Flow',
    role: 'gate',
    inputs: ['videoFrames', 'headPose', 'occlusionPatterns'],
    outputs: ['Artifact_Flag: NONE|MILD|SEVERE'],
    forbidden: ['overridePerfusionGate', 'overrideBaselineGate'],
    description: 'Detect motion, occlusion, lighting instability',
  },
  
  // Validator Models - Ensure physiological plausibility
  Physiological_Plausibility_Model: {
    name: 'Physiological_Plausibility_Model',
    type: 'Gradient Boosted Trees (LightGBM / XGBoost)',
    role: 'validator',
    inputs: ['pefOutputs', 'baselineValues', 'shortTermDeltas', 'temporalContext'],
    outputs: ['Plausibility: CONSISTENT|QUESTIONABLE|CONFLICTING'],
    forbidden: ['alteringNumericValues'],
    description: 'Ensure outputs make physiological sense',
  },
  
  Consistency_Support_Model: {
    name: 'Consistency_Support_Model',
    type: 'Statistical + Isolation Forest',
    role: 'validator',
    inputs: ['sequentialScans', 'baselineReference'],
    outputs: ['Consistency_Advisory: PASS|FAIL'],
    forbidden: ['overridingHardRule'],
    description: 'Assist enforcement of ≤5% variation rule',
  },
  
  BP_Context_Model: {
    name: 'BP_Context_Model',
    type: 'Random Forest / GBDT',
    role: 'validator',
    inputs: ['hr', 'hrv', 'pulseMorphology', 'temporalState'],
    outputs: ['BP_Boundary_Context'],
    forbidden: ['outputtingSystolic', 'outputtingDiastolic', 'computingBPValues'],
    description: 'Bound BP refinement context only',
  },
  
  Metabolic_Context_Model: {
    name: 'Metabolic_Context_Model',
    type: 'Gradient Boosted Trees',
    role: 'validator',
    inputs: ['labBaselines', 'timeSinceLab', 'hydrationTrend'],
    outputs: ['Context_Confidence'],
    forbidden: ['inferringLabs', 'computingGlucose', 'computingHbA1c'],
    description: 'Validate metabolic coherence',
  },
  
  Renal_Coherence_Model: {
    name: 'Renal_Coherence_Model',
    type: 'Rule-constrained GBDT',
    role: 'validator',
    inputs: ['creatinine', 'bun', 'egfr', 'bpBaseline', 'electrolytes'],
    outputs: ['Renal_Coherence_Flag'],
    forbidden: ['computingRenalValues', 'inferringCreatinine', 'inferringEGFR'],
    description: 'Detect renal inconsistency',
  },
  
  Electrolyte_Coherence_Model_Na: {
    name: 'Electrolyte_Coherence_Model_Na',
    type: 'Small GBDT / Rule Hybrid',
    role: 'validator',
    inputs: ['sodiumBaseline', 'renalContext', 'hydration'],
    outputs: ['Electrolyte_Coherence_Flag'],
    forbidden: ['modifyingSodiumValue'],
    description: 'Validate sodium coherence',
  },
  
  Electrolyte_Coherence_Model_K: {
    name: 'Electrolyte_Coherence_Model_K',
    type: 'Small GBDT / Rule Hybrid',
    role: 'validator',
    inputs: ['potassiumBaseline', 'renalContext', 'cardiacRhythm'],
    outputs: ['Electrolyte_Coherence_Flag'],
    forbidden: ['modifyingPotassiumValue'],
    description: 'Validate potassium coherence',
  },
  
  // Stratifier Models - Population screening only
  Population_Risk_Model: {
    name: 'Population_Risk_Model',
    type: 'Calibrated Logistic Regression / GBDT',
    role: 'stratifier',
    inputs: ['scanDerivedFeatures'],
    outputs: ['Risk: LOW|MODERATE|HIGH'],
    forbidden: ['outputtingNumericValues', 'useInIndividualMode', 'replacingBaselines'],
    description: 'Group-level screening risk stratification only',
  },
};

// ═══════════════════════════════════════════════════════════════════════════
// GOVERNANCE ENFORCEMENT FUNCTIONS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Check if a model is allowed to perform an operation
 */
export function enforceModelBinding(modelName: string, operation: string): boolean {
  const binding = MODEL_BINDINGS[modelName];
  
  if (!binding) {
    secureLog.error(`❌ Model Binding Governor: Unknown model "${modelName}"`);
    return false;
  }
  
  const normalizedOp = operation.toLowerCase().replace(/[_\s]/g, '');
  const isForbidden = binding.forbidden.some(f => 
    normalizedOp.includes(f.toLowerCase().replace(/[_\s]/g, ''))
  );
  
  if (isForbidden) {
    secureLog.error(`❌ Model Binding Governor: Model "${modelName}" forbidden from operation "${operation}"`);
    logGovernanceViolation(modelName, operation, binding);
    return false;
  }
  
  secureLog.log(`✅ Model Binding Governor: Operation "${operation}" allowed for "${modelName}"`);
  return true;
}

/**
 * Get the role of a model
 */
export function getModelRole(modelName: string): MLModelRole | null {
  return MODEL_BINDINGS[modelName]?.role ?? null;
}

/**
 * Check if a model can produce a specific output type
 */
export function canProduceOutput(modelName: string, outputType: string): boolean {
  const binding = MODEL_BINDINGS[modelName];
  if (!binding) return false;
  
  return binding.outputs.some(o => 
    o.toLowerCase().includes(outputType.toLowerCase())
  );
}

/**
 * Validate that an ML model is being used within its bound role
 */
export function validateModelUsage(
  modelName: string, 
  intendedUse: 'compute_value' | 'validate' | 'gate' | 'stratify'
): { valid: boolean; reason: string } {
  const binding = MODEL_BINDINGS[modelName];
  
  if (!binding) {
    return { valid: false, reason: `Unknown model: ${modelName}` };
  }
  
  // Check if intended use matches role
  const roleMap: Record<string, MLModelRole[]> = {
    compute_value: [], // NO ML model is allowed to compute values
    validate: ['validator'],
    gate: ['gate'],
    stratify: ['stratifier'],
  };
  
  const allowedRoles = roleMap[intendedUse];
  
  if (allowedRoles.length === 0) {
    return { 
      valid: false, 
      reason: `ML models cannot compute values. Use proprietary PEF formulae.` 
    };
  }
  
  if (!allowedRoles.includes(binding.role)) {
    return { 
      valid: false, 
      reason: `Model "${modelName}" has role "${binding.role}", cannot be used for "${intendedUse}"` 
    };
  }
  
  return { valid: true, reason: 'Usage within bound role' };
}

// ═══════════════════════════════════════════════════════════════════════════
// GOVERNANCE LOGGING
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Log a governance violation
 */
function logGovernanceViolation(modelName: string, operation: string, binding: ModelBinding): void {
  secureLog.error('🚨 MODEL BINDING VIOLATION', {
    model: modelName,
    attemptedOperation: operation,
    modelRole: binding.role,
    forbiddenOperations: binding.forbidden,
    timestamp: new Date().toISOString(),
  });
}

/**
 * Log the governance statement (call at system startup)
 */
export function logGovernanceStatement(): void {
  console.log('═══════════════════════════════════════════════════════════════');
  console.log('VitalFusion AI Governance Statement');
  console.log('═══════════════════════════════════════════════════════════════');
  console.log('ML models: guard validity and safety (validators/gates only)');
  console.log('Proprietary formulae: compute values (sealed PEFs only)');
  console.log('Baselines: define truth (lab calibration only)');
  console.log('═══════════════════════════════════════════════════════════════');
}

/**
 * Get all registered models and their bindings
 */
export function getAllModelBindings(): ModelBinding[] {
  return Object.values(MODEL_BINDINGS);
}

/**
 * Get models by role
 */
export function getModelsByRole(role: MLModelRole): ModelBinding[] {
  return Object.values(MODEL_BINDINGS).filter(b => b.role === role);
}

// ═══════════════════════════════════════════════════════════════════════════
// GOVERNANCE STATEMENT CONSTANT
// ═══════════════════════════════════════════════════════════════════════════

export const GOVERNANCE_STATEMENT = {
  mlModels: 'guard validity and safety',
  proprietaryFormulae: 'compute values',
  baselines: 'define truth',
  version: 'SpectraSense_2_0',
  lastUpdated: new Date().toISOString(),
};
