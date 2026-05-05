/**
 * Circadian Rhythm Intelligence Layer (RIL) Tile Types
 * 
 * Defines the 8 sub-modules for the Circadian panel in AcuVital One
 */

export type CircadianTileId = 
  | 'overview'      // CSV Engine Overview
  | 'intelligence'  // 7-Parameter Circadian Intelligence Dashboard
  | 'rai-score'     // RAI Score Display
  | 'chronotype'    // Chronotype Assessment
  | 'sessions'      // Session History
  | 'nudging'       // Nudging Recommendations
  | 'cis'           // Circadian Integrity Score Dashboard
  | 'hrv-norm'      // HRV Normalization Panel
  | 'drift'         // Drift & Warnings Panel
  | 'fine-tune'     // RAI Fine-Tuning Controls (Super User)
  | 'simulator'     // What-If Simulator (Super User)
  | 'learning';     // Continuous Learning Mode (Super User)

export interface CircadianTileConfig {
  id: CircadianTileId;
  label: string;
  description: string;
  isSuperUserOnly?: boolean;
}

// Tiles that require super user access
export const SUPER_USER_TILES: CircadianTileId[] = ['fine-tune', 'simulator', 'learning'];

// Status labels (no numeric values per compliance)
export type CircadianStatusLabel = 
  | 'Aligned' 
  | 'Mildly Misaligned' 
  | 'Disrupted' 
  | 'Insufficient Data'
  | 'Stable'
  | 'Moderate'
  | 'Variable';

// Chronotype classes
export type ChronotypeClass = 'morning' | 'intermediate' | 'evening';

// Data sufficiency thresholds
export const DATA_SUFFICIENCY_GATES = {
  minSessions: 5,
  minDays: 3,
  minAMSessions: 2,
  minPMSessions: 2,
  minFaceConfidence: 0.75,
  maxMotionRMS: 0.3
} as const;
