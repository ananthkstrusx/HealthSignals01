/**
 * Principle #3: Feature Freeze & Validation Discipline
 * 
 * During validation cycles, freeze all feature extraction formulae.
 * Allow learning ONLY in calibration layers.
 * Separate online loop (confidence, gating, UI) from offline loop (model evolution).
 */

import type {
  FeatureFreezeState,
  FeatureFreezeConfig,
  FeatureFreezeMode,
  LearningLoop
} from '@/types/clinicalResponsibility';

// Feature layers that MUST be frozen during validation
const CORE_FROZEN_FORMULAE = [
  'rPPG_extraction',
  'spectral_analysis',
  'HRV_computation',
  'perfusion_index',
  'PTT_calculation',
  'chromatic_analysis',
  'optical_density_mapping',
  'motion_compensation'
] as const;

// Layers that CAN learn during validation (calibration only)
const CALIBRATION_ONLY_LAYERS = [
  'population_calibration',
  'device_normalization',
  'confidence_weighting',
  'range_mapping',
  'output_formatting'
] as const;

// In-memory state (in production, this would be persisted)
let freezeState: FeatureFreezeState = {
  mode: 'evolving',
  isValidationCycle: false,
  frozenSince: null,
  lastEvolutionDate: new Date(),
  frozenFormulae: [],
  allowedLearningLayers: [...CALIBRATION_ONLY_LAYERS],
  currentLoop: 'offline',
  freezeViolations: [],
  auditLog: []
};

/**
 * Get the current feature freeze state
 */
export function getFeatureFreezeState(): FeatureFreezeState {
  return { ...freezeState };
}

/**
 * Enter validation cycle - freeze all core features
 */
export function enterValidationCycle(): FeatureFreezeState {
  const timestamp = new Date();
  const isoTimestamp = timestamp.toISOString();
  
  freezeState = {
    ...freezeState,
    mode: 'frozen',
    isValidationCycle: true,
    frozenSince: timestamp,
    frozenFormulae: [...CORE_FROZEN_FORMULAE],
    allowedLearningLayers: [...CALIBRATION_ONLY_LAYERS],
    currentLoop: 'online',
    auditLog: [
      ...freezeState.auditLog,
      `[${isoTimestamp}] ENTERED validation cycle - all core features FROZEN`,
      `[${isoTimestamp}] Frozen formulae: ${CORE_FROZEN_FORMULAE.join(', ')}`,
      `[${isoTimestamp}] Allowed learning layers: ${CALIBRATION_ONLY_LAYERS.join(', ')}`
    ]
  };
  
  return { ...freezeState };
}

/**
 * Exit validation cycle - allow evolution
 */
export function exitValidationCycle(): FeatureFreezeState {
  const timestamp = new Date();
  const isoTimestamp = timestamp.toISOString();
  
  freezeState = {
    ...freezeState,
    mode: 'evolving',
    isValidationCycle: false,
    lastEvolutionDate: timestamp,
    frozenFormulae: [],
    currentLoop: 'offline',
    auditLog: [
      ...freezeState.auditLog,
      `[${isoTimestamp}] EXITED validation cycle - evolution allowed`,
      `[${isoTimestamp}] Feature freeze released after ${freezeState.frozenSince ? Math.round((timestamp.getTime() - freezeState.frozenSince.getTime()) / 1000 / 60) : 0} minutes`
    ]
  };
  
  return { ...freezeState };
}

/**
 * Check if a specific feature modification is allowed
 */
export function isModificationAllowed(layerName: string): { allowed: boolean; reason: string } {
  const timestamp = new Date().toISOString();
  
  // If not in validation cycle, all modifications allowed
  if (!freezeState.isValidationCycle) {
    return { allowed: true, reason: 'Not in validation cycle - modifications allowed' };
  }
  
  // Check if layer is in frozen list
  if (freezeState.frozenFormulae.includes(layerName)) {
    // Log violation attempt
    freezeState.freezeViolations.push({
      timestamp: new Date(),
      attemptedChange: layerName,
      blocked: true
    });
    freezeState.auditLog.push(
      `[${timestamp}] BLOCKED: Attempted modification to frozen layer: ${layerName}`
    );
    
    return { 
      allowed: false, 
      reason: `Layer '${layerName}' is frozen during validation cycle` 
    };
  }
  
  // Check if it's an allowed calibration layer
  if (freezeState.allowedLearningLayers.includes(layerName)) {
    freezeState.auditLog.push(
      `[${timestamp}] ALLOWED: Calibration layer modification: ${layerName}`
    );
    return { allowed: true, reason: 'Calibration layer - modifications allowed' };
  }
  
  // Unknown layer - block by default during validation
  freezeState.freezeViolations.push({
    timestamp: new Date(),
    attemptedChange: layerName,
    blocked: true
  });
  freezeState.auditLog.push(
    `[${timestamp}] BLOCKED: Unknown layer not in allowed list: ${layerName}`
  );
  
  return { 
    allowed: false, 
    reason: `Unknown layer '${layerName}' - not in allowed list during validation` 
  };
}

/**
 * Attempt to modify a layer - will block if frozen
 */
export function attemptLayerModification(
  layerName: string,
  modificationType: string
): { success: boolean; message: string } {
  const check = isModificationAllowed(layerName);
  
  if (!check.allowed) {
    return { success: false, message: check.reason };
  }
  
  const timestamp = new Date().toISOString();
  freezeState.auditLog.push(
    `[${timestamp}] Layer modification applied: ${layerName} (${modificationType})`
  );
  
  return { success: true, message: `Modification applied to ${layerName}` };
}

/**
 * Get current learning loop mode
 */
export function getCurrentLoop(): LearningLoop {
  return freezeState.currentLoop;
}

/**
 * Switch between online and offline loops
 */
export function switchLoop(loop: LearningLoop): void {
  const timestamp = new Date().toISOString();
  const previousLoop = freezeState.currentLoop;
  
  freezeState.currentLoop = loop;
  freezeState.auditLog.push(
    `[${timestamp}] Loop switched: ${previousLoop} → ${loop}`
  );
}

/**
 * Get all freeze violations for audit
 */
export function getFreezeViolations(): FeatureFreezeState['freezeViolations'] {
  return [...freezeState.freezeViolations];
}

/**
 * Clear audit log (for testing/maintenance)
 */
export function clearAuditLog(): void {
  const timestamp = new Date().toISOString();
  freezeState.auditLog = [`[${timestamp}] Audit log cleared`];
  freezeState.freezeViolations = [];
}

/**
 * Check if feature freeze is currently active
 */
export function isFeatureFreezeActive(): boolean {
  return freezeState.mode === 'frozen' && freezeState.isValidationCycle;
}

/**
 * Get time since freeze started
 */
export function getFreezeDuration(): number | null {
  if (!freezeState.frozenSince) return null;
  return Date.now() - freezeState.frozenSince.getTime();
}
