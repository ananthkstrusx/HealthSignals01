/**
 * Performance Contract — Immutable until explicit update
 * 
 * Defines per-parameter accuracy, sensitivity, specificity, AUC targets
 * aligned with the Master Performance Table.
 */

export type EngineOwner = 'AcuVital' | 'PhysioTrace' | 'EBRA';

export interface AutoCorrectionPermissions {
  tighten_gating: boolean;
  increase_min_scans: boolean;
  increase_suppression_delay: boolean;
  down_weight_low_confidence: boolean;
}

export interface PerformanceContractEntry {
  parameter: string;
  engine: EngineOwner;
  sensitivity: [number, number] | null;   // [min, max] or null if N/A
  specificity: [number, number] | null;
  auc: [number, number] | null;
  minScans: number;
  autoCorrection: AutoCorrectionPermissions;
}

/**
 * The immutable Performance Contract.
 * Changes require explicit approval and re-deployment.
 */
export const PERFORMANCE_CONTRACT: readonly PerformanceContractEntry[] = Object.freeze([
  // ── AcuVital One: Core Physiology ──
  {
    parameter: 'hr',
    engine: 'AcuVital',
    sensitivity: [0.98, 0.99],
    specificity: [0.98, 0.99],
    auc: null,
    minScans: 1,
    autoCorrection: { tighten_gating: true, increase_min_scans: false, increase_suppression_delay: false, down_weight_low_confidence: true },
  },
  {
    parameter: 'spo2',
    engine: 'AcuVital',
    sensitivity: [0.95, 0.98],
    specificity: [0.95, 0.98],
    auc: null,
    minScans: 1,
    autoCorrection: { tighten_gating: true, increase_min_scans: false, increase_suppression_delay: false, down_weight_low_confidence: true },
  },
  {
    parameter: 'rr',
    engine: 'AcuVital',
    sensitivity: [0.93, 0.96],
    specificity: [0.93, 0.96],
    auc: null,
    minScans: 1,
    autoCorrection: { tighten_gating: true, increase_min_scans: false, increase_suppression_delay: false, down_weight_low_confidence: true },
  },
  {
    parameter: 'autonomic_balance',
    engine: 'AcuVital',
    sensitivity: [0.90, 0.95],
    specificity: [0.90, 0.95],
    auc: null,
    minScans: 1,
    autoCorrection: { tighten_gating: true, increase_min_scans: false, increase_suppression_delay: false, down_weight_low_confidence: true },
  },

  // ── PhysioTrace: Trajectory ──
  {
    parameter: 'hb_pattern',
    engine: 'PhysioTrace',
    sensitivity: null,
    specificity: null,
    auc: [0.82, 0.88],
    minScans: 5,
    autoCorrection: { tighten_gating: false, increase_min_scans: true, increase_suppression_delay: true, down_weight_low_confidence: true },
  },
  {
    parameter: 'hba1c_physiology',
    engine: 'PhysioTrace',
    sensitivity: null,
    specificity: null,
    auc: [0.78, 0.85],
    minScans: 7,
    autoCorrection: { tighten_gating: false, increase_min_scans: true, increase_suppression_delay: true, down_weight_low_confidence: true },
  },
  {
    parameter: 'glucose_instability',
    engine: 'PhysioTrace',
    sensitivity: null,
    specificity: null,
    auc: [0.78, 0.84],
    minScans: 7,
    autoCorrection: { tighten_gating: false, increase_min_scans: true, increase_suppression_delay: true, down_weight_low_confidence: true },
  },
  {
    parameter: 'cholesterol_pattern',
    engine: 'PhysioTrace',
    sensitivity: null,
    specificity: null,
    auc: [0.75, 0.82],
    minScans: 14,
    autoCorrection: { tighten_gating: false, increase_min_scans: true, increase_suppression_delay: true, down_weight_low_confidence: true },
  },
  {
    parameter: 'renal_stress',
    engine: 'PhysioTrace',
    sensitivity: null,
    specificity: null,
    auc: [0.82, 0.88],
    minScans: 7,
    autoCorrection: { tighten_gating: false, increase_min_scans: true, increase_suppression_delay: true, down_weight_low_confidence: true },
  },

  // ── EBRA: Clinical Meaning ──
  {
    parameter: 'ebra_deterioration',
    engine: 'EBRA',
    sensitivity: null,
    specificity: null,
    auc: [0.88, 0.93],
    minScans: 3,
    autoCorrection: { tighten_gating: true, increase_min_scans: true, increase_suppression_delay: true, down_weight_low_confidence: false },
  },
  {
    parameter: 'ebra_false_alert',
    engine: 'EBRA',
    sensitivity: null,
    specificity: [0.92, 1.0],
    auc: null,
    minScans: 3,
    autoCorrection: { tighten_gating: true, increase_min_scans: true, increase_suppression_delay: true, down_weight_low_confidence: false },
  },
]) as readonly PerformanceContractEntry[];

/**
 * Lookup a contract entry by parameter name.
 */
export function getContractForParameter(name: string): PerformanceContractEntry | undefined {
  return PERFORMANCE_CONTRACT.find(c => c.parameter === name);
}

/**
 * Validate contract integrity (simple checksum).
 * Returns true if the contract has the expected number of entries and no nullified parameters.
 */
export function validateContractIntegrity(): { valid: boolean; reason: string | null } {
  const expectedCount = 11;
  if (PERFORMANCE_CONTRACT.length !== expectedCount) {
    return { valid: false, reason: `Expected ${expectedCount} entries, found ${PERFORMANCE_CONTRACT.length}` };
  }
  for (const entry of PERFORMANCE_CONTRACT) {
    if (!entry.parameter || !entry.engine) {
      return { valid: false, reason: `Invalid entry found with missing parameter or engine` };
    }
    if (!entry.sensitivity && !entry.specificity && !entry.auc) {
      return { valid: false, reason: `Entry "${entry.parameter}" has no performance targets defined` };
    }
  }
  return { valid: true, reason: null };
}
