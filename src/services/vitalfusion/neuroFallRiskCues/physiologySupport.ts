/**
 * Physiology Support (Optional Corroboration)
 * id: neuro.fall_risk.physiology_support
 * 
 * Provides optional physiological corroboration for fall risk assessment.
 * 
 * CONSTRAINTS:
 * - physiology_never_primary (never drives risk, only supports)
 * - Max support level capped at 15% confidence boost
 */

import type { PhysiologySupportResult } from './types';
import { FALL_RISK_GOVERNOR_IDS } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// CONSTANTS
// ═══════════════════════════════════════════════════════════════════════════

/** Maximum confidence boost from physiology support */
const MAX_SUPPORT_LEVEL = 0.15;

/** Threshold for autonomic instability to count as support */
const AUTONOMIC_THRESHOLD = 0.6;

/** Threshold for RR irregularity to count as support */
const RR_IRREGULARITY_THRESHOLD = 0.5;

// ═══════════════════════════════════════════════════════════════════════════
// PHYSIOLOGY SUPPORT
// ═══════════════════════════════════════════════════════════════════════════

export class PhysiologySupport {
  
  /**
   * Evaluate physiology signals for optional corroboration
   * These NEVER drive risk - only provide supporting context
   */
  evaluate(
    autonomicInstability?: number,
    rrIrregularity?: number
  ): PhysiologySupportResult {
    let supportLevel = 0;
    const supportReasons: string[] = [];
    
    // Check autonomic instability
    if (autonomicInstability !== undefined && autonomicInstability > AUTONOMIC_THRESHOLD) {
      const contribution = Math.min(0.1, (autonomicInstability - AUTONOMIC_THRESHOLD) * 0.2);
      supportLevel += contribution;
      supportReasons.push(`autonomic_instability=${autonomicInstability.toFixed(2)}`);
    }
    
    // Check RR irregularity
    if (rrIrregularity !== undefined && rrIrregularity > RR_IRREGULARITY_THRESHOLD) {
      const contribution = Math.min(0.05, (rrIrregularity - RR_IRREGULARITY_THRESHOLD) * 0.1);
      supportLevel += contribution;
      supportReasons.push(`rr_irregularity=${rrIrregularity.toFixed(2)}`);
    }
    
    // Cap at maximum support level (physiology never primary)
    supportLevel = Math.min(MAX_SUPPORT_LEVEL, supportLevel);
    
    const used = supportLevel > 0;
    
    if (used) {
      console.log(`[${FALL_RISK_GOVERNOR_IDS.PHYSIOLOGY_SUPPORT}] Physiology support used: +${(supportLevel * 100).toFixed(1)}% (${supportReasons.join(', ')})`);
    } else {
      console.log(`[${FALL_RISK_GOVERNOR_IDS.PHYSIOLOGY_SUPPORT}] No physiology support available`);
    }
    
    return {
      used,
      supportLevel,
      rationale: used
        ? `Physiology used for context only (${supportReasons.join(', ')}), not primary risk driver`
        : 'No physiological corroboration available',
    };
  }
  
  /**
   * Check if physiology signals are available
   */
  hasPhysiologyData(
    autonomicInstability?: number,
    rrIrregularity?: number
  ): boolean {
    return autonomicInstability !== undefined || rrIrregularity !== undefined;
  }
  
  /**
   * Get autonomic status description
   */
  getAutonomicStatus(autonomicInstability?: number): string {
    if (autonomicInstability === undefined) return 'Not available';
    if (autonomicInstability > 0.8) return 'High instability';
    if (autonomicInstability > 0.6) return 'Moderate instability';
    if (autonomicInstability > 0.4) return 'Mild instability';
    return 'Stable';
  }
  
  /**
   * Get respiratory status description
   */
  getRespiratoryStatus(rrIrregularity?: number): string {
    if (rrIrregularity === undefined) return 'Not available';
    if (rrIrregularity > 0.7) return 'High irregularity';
    if (rrIrregularity > 0.5) return 'Moderate irregularity';
    if (rrIrregularity > 0.3) return 'Mild irregularity';
    return 'Regular';
  }
}
