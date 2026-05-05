/**
 * Layer Separation Enforcer
 * 
 * Enforces the 4-layer processing architecture:
 *   1. MEASUREMENT – raw validated inputs only
 *   2. FEATURES – deterministic calculations
 *   3. PATTERNS – trends, rhythms, trajectories
 *   4. INSIGHTS – explanatory language only
 * 
 * Rules:
 *   - No interpretation in MEASUREMENT or FEATURES
 *   - No language generation before INSIGHTS
 *   - No cross-layer shortcuts
 *   - Inputs must come from same or lower layer
 * 
 * @version 1.0.0
 */

// ============================================================================
// LAYER DEFINITIONS
// ============================================================================

export enum ProcessingLayer {
  MEASUREMENT = 1,   // Raw validated inputs only
  FEATURES = 2,      // Deterministic calculations
  PATTERNS = 3,      // Trends, rhythms, trajectories
  INSIGHTS = 4,      // Explanatory language only
}

export const LAYER_NAMES: Record<ProcessingLayer, string> = {
  [ProcessingLayer.MEASUREMENT]: 'Measurement',
  [ProcessingLayer.FEATURES]: 'Features',
  [ProcessingLayer.PATTERNS]: 'Patterns',
  [ProcessingLayer.INSIGHTS]: 'Insights',
};

// ============================================================================
// ALLOWED OPERATIONS PER LAYER
// ============================================================================

export const LAYER_ALLOWED_OPERATIONS: Record<ProcessingLayer, string[]> = {
  [ProcessingLayer.MEASUREMENT]: [
    'validate_input',
    'normalize_units',
    'timestamp_alignment',
    'quality_check',
    'range_validation',
    'null_check',
    'type_coercion',
  ],
  [ProcessingLayer.FEATURES]: [
    'compute_mean',
    'compute_median',
    'compute_std',
    'compute_rmssd',
    'compute_spectral',
    'compute_ratio',
    'compute_derivative',
    'apply_filter',
    'apply_transform',
    'extract_peaks',
    'compute_intervals',
  ],
  [ProcessingLayer.PATTERNS]: [
    'detect_trend',
    'compute_trajectory',
    'identify_rhythm',
    'classify_pattern',
    'compute_baseline_deviation',
    'detect_anomaly',
    'compute_periodicity',
    'model_progression',
  ],
  [ProcessingLayer.INSIGHTS]: [
    'generate_interpretation',
    'create_recommendation',
    'format_display_text',
    'create_alert_message',
    'generate_explanation',
    'summarize_findings',
    'create_narrative',
  ],
};

// ============================================================================
// PROHIBITED OPERATIONS PER LAYER
// ============================================================================

export const LAYER_PROHIBITED_OPERATIONS: Record<ProcessingLayer, string[]> = {
  [ProcessingLayer.MEASUREMENT]: [
    'generate_interpretation',
    'create_recommendation',
    'generate_explanation',
    'compute_trend',
    'classify_pattern',
    'create_narrative',
  ],
  [ProcessingLayer.FEATURES]: [
    'generate_interpretation',
    'create_recommendation',
    'generate_explanation',
    'create_narrative',
    'format_display_text',
    'create_alert_message',
  ],
  [ProcessingLayer.PATTERNS]: [
    'generate_interpretation',
    'create_recommendation',
    'generate_explanation',
    'create_narrative',
    'format_display_text',
  ],
  [ProcessingLayer.INSIGHTS]: [
    // Insights can do anything at this layer
  ],
};

// ============================================================================
// ENFORCEMENT RESULT TYPE
// ============================================================================

export interface LayerEnforcementResult {
  currentLayer: ProcessingLayer;
  requestedOperation: string;
  allowedOperations: string[];
  violations: LayerViolation[];
  canProceed: boolean;
}

export interface LayerViolation {
  type: 'prohibited_operation' | 'invalid_input_layer' | 'layer_skip';
  message: string;
  layer: ProcessingLayer;
  operation?: string;
  inputLayer?: ProcessingLayer;
}

// ============================================================================
// ENFORCEMENT FUNCTIONS
// ============================================================================

/**
 * Enforce layer separation rules
 * 
 * @param currentLayer - The layer attempting the operation
 * @param operation - The operation being attempted
 * @param inputSourceLayers - Layers of the input data being consumed
 * @returns Enforcement result with violations if any
 */
export function enforceLayer(
  currentLayer: ProcessingLayer,
  operation: string,
  inputSourceLayers: ProcessingLayer[] = []
): LayerEnforcementResult {
  const violations: LayerViolation[] = [];
  const allowedOperations = LAYER_ALLOWED_OPERATIONS[currentLayer];
  const prohibitedOperations = LAYER_PROHIBITED_OPERATIONS[currentLayer];

  // Check if operation is prohibited at this layer
  if (prohibitedOperations.includes(operation)) {
    violations.push({
      type: 'prohibited_operation',
      message: `Operation '${operation}' is prohibited at ${LAYER_NAMES[currentLayer]} layer`,
      layer: currentLayer,
      operation
    });
  }

  // Check if input sources are valid
  // Rule: Inputs must come from same or lower layer
  for (const inputLayer of inputSourceLayers) {
    if (inputLayer > currentLayer) {
      violations.push({
        type: 'invalid_input_layer',
        message: `Cannot consume ${LAYER_NAMES[inputLayer]} data at ${LAYER_NAMES[currentLayer]} layer`,
        layer: currentLayer,
        inputLayer
      });
    }
  }

  // Check for layer skipping (jumping more than 1 layer)
  // This is a warning, not a hard block
  for (const inputLayer of inputSourceLayers) {
    if (currentLayer - inputLayer > 1) {
      violations.push({
        type: 'layer_skip',
        message: `Skipping layer(s) between ${LAYER_NAMES[inputLayer]} and ${LAYER_NAMES[currentLayer]}`,
        layer: currentLayer,
        inputLayer
      });
    }
  }

  return {
    currentLayer,
    requestedOperation: operation,
    allowedOperations,
    violations,
    canProceed: violations.filter(v => v.type !== 'layer_skip').length === 0
  };
}

/**
 * Check if an operation is allowed at a given layer
 */
export function isOperationAllowed(layer: ProcessingLayer, operation: string): boolean {
  const prohibited = LAYER_PROHIBITED_OPERATIONS[layer];
  return !prohibited.includes(operation);
}

/**
 * Get the minimum required layer for an operation
 */
export function getMinimumLayerForOperation(operation: string): ProcessingLayer {
  for (const layer of [
    ProcessingLayer.MEASUREMENT,
    ProcessingLayer.FEATURES,
    ProcessingLayer.PATTERNS,
    ProcessingLayer.INSIGHTS
  ]) {
    if (LAYER_ALLOWED_OPERATIONS[layer].includes(operation)) {
      return layer;
    }
  }
  // Default to INSIGHTS for unknown operations
  return ProcessingLayer.INSIGHTS;
}

/**
 * Validate a processing pipeline for layer violations
 */
export interface PipelineStep {
  layer: ProcessingLayer;
  operation: string;
  inputLayers: ProcessingLayer[];
}

export function validatePipeline(steps: PipelineStep[]): {
  isValid: boolean;
  violations: LayerViolation[];
} {
  const allViolations: LayerViolation[] = [];

  for (const step of steps) {
    const result = enforceLayer(step.layer, step.operation, step.inputLayers);
    allViolations.push(...result.violations);
  }

  return {
    isValid: allViolations.filter(v => v.type !== 'layer_skip').length === 0,
    violations: allViolations
  };
}

/**
 * Create a layer-aware wrapper for operations
 */
export function createLayerEnforcedOperation<T>(
  layer: ProcessingLayer,
  operation: string,
  fn: () => T
): { result: T | null; enforcement: LayerEnforcementResult } {
  const enforcement = enforceLayer(layer, operation, []);
  
  if (!enforcement.canProceed) {
    console.error(`[LayerEnforcer] Operation blocked: ${operation} at ${LAYER_NAMES[layer]}`, enforcement.violations);
    return { result: null, enforcement };
  }
  
  return { result: fn(), enforcement };
}

/**
 * Log layer transition for audit purposes
 */
export function logLayerTransition(
  fromLayer: ProcessingLayer | null,
  toLayer: ProcessingLayer,
  operation: string,
  metadata?: Record<string, any>
): void {
  console.debug(`[LayerEnforcer] Transition: ${fromLayer ? LAYER_NAMES[fromLayer] : 'START'} → ${LAYER_NAMES[toLayer]} (${operation})`, metadata);
}
