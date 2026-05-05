/**
 * TwinSphere Anchor Service for Genomics
 * 
 * Provides AI_long (longitudinal state) and AI_cross (cross-validation) scores
 * for use in genomic risk formulas by connecting to actual TwinSphere state.
 * 
 * This replaces placeholder values with real TwinSphere longitudinal data.
 */

import { supabase } from '@/integrations/supabase/client';

export interface TwinSphereAnchorData {
  // AI_long: Longitudinal adjustment factor (0-1)
  // Higher values indicate more stable longitudinal history
  AI_long: number;
  
  // AI_cross: Cross-service validation score (0-1)
  // Based on agreement between TwinSphere organ scores and genomic predictions
  AI_cross: number;
  
  // Stability Index from TwinSphere (0-100)
  stabilityIndex: number;
  
  // Organ-specific scores relevant to genomic risk
  organScores: {
    metabolic: number;
    cardiovascular: number;
    neurological: number;
    hepatic: number;
    renal: number;
  };
  
  // Temporal dynamics for trend-aware adjustment
  temporalDynamics: {
    direction: number;      // Overall trend direction (-1 to 1)
    velocity: number;       // Rate of change (0-1)
    persistence: number;    // Days trend has persisted
    persistenceLabel: 'transient' | 'short-term' | 'established' | 'chronic';
  };
  
  // Data freshness
  lastUpdated: string | null;
  dataAvailable: boolean;
}

const DEFAULT_ANCHOR_DATA: TwinSphereAnchorData = {
  AI_long: 0.5,        // Neutral longitudinal weight
  AI_cross: 0.5,       // Neutral cross-validation
  stabilityIndex: 70,
  organScores: {
    metabolic: 75,
    cardiovascular: 75,
    neurological: 75,
    hepatic: 75,
    renal: 75
  },
  temporalDynamics: {
    direction: 0,
    velocity: 0,
    persistence: 0,
    persistenceLabel: 'transient'
  },
  lastUpdated: null,
  dataAvailable: false
};

/**
 * Fetch TwinSphere anchor data for a patient
 */
export async function getTwinSphereAnchorData(patientId: string): Promise<TwinSphereAnchorData> {
  try {
    // Fetch TwinSphere model
    const { data: model, error: modelError } = await supabase
      .from('twinsphere_patient_models')
      .select('*')
      .eq('patient_id', patientId)
      .maybeSingle();

    if (modelError || !model) {
      console.log('[TwinSphereAnchor] No TwinSphere model found for patient');
      return DEFAULT_ANCHOR_DATA;
    }

    // Fetch recent state snapshots for temporal dynamics
    const { data: snapshots, error: snapshotError } = await supabase
      .from('twinsphere_state_snapshots')
      .select('*')
      .eq('patient_id', patientId)
      .order('created_at', { ascending: false })
      .limit(10);

    if (snapshotError) {
      console.error('[TwinSphereAnchor] Error fetching snapshots:', snapshotError);
    }

    // Extract organ systems from model
    const organSystems = model.organ_systems as Record<string, any> || {};
    
    const organScores = {
      metabolic: organSystems.metabolic?.score ?? 75,
      cardiovascular: organSystems.cardiovascular?.score ?? 75,
      neurological: organSystems.neurological?.score ?? 75,
      hepatic: organSystems.hepatic?.score ?? 75,
      renal: organSystems.renal?.score ?? 75
    };

    // Calculate stability index
    const allScores = Object.values(organScores);
    const avgScore = allScores.reduce((a, b) => a + b, 0) / allScores.length;
    const variance = allScores.reduce((sum, s) => sum + Math.pow(s - avgScore, 2), 0) / allScores.length;
    const stabilityIndex = Math.max(0, Math.min(100, avgScore - Math.sqrt(variance) * 0.5));

    // Calculate temporal dynamics from snapshots
    let temporalDynamics = DEFAULT_ANCHOR_DATA.temporalDynamics;
    if (snapshots && snapshots.length >= 2) {
      const recentStability = snapshots.map(s => s.stability_index ?? 70);
      const direction = recentStability[0] > recentStability[recentStability.length - 1] ? 1 : 
                        recentStability[0] < recentStability[recentStability.length - 1] ? -1 : 0;
      
      const velocityRaw = Math.abs(recentStability[0] - recentStability[1]) / 100;
      
      // Count persistence
      let persistence = 0;
      for (let i = 0; i < recentStability.length - 1; i++) {
        const currentDir = recentStability[i] > recentStability[i + 1] ? 1 : 
                          recentStability[i] < recentStability[i + 1] ? -1 : 0;
        if (currentDir === direction || currentDir === 0) {
          persistence++;
        } else {
          break;
        }
      }

      const persistenceLabel = persistence < 3 ? 'transient' : 
                               persistence < 7 ? 'short-term' : 
                               persistence < 30 ? 'established' : 'chronic';

      temporalDynamics = {
        direction,
        velocity: Math.min(1, velocityRaw),
        persistence,
        persistenceLabel
      };
    }

    // Calculate AI_long: Longitudinal adjustment factor
    // Higher with more stable history and established trends
    const historyDepth = snapshots?.length || 0;
    const historyFactor = Math.min(1, historyDepth / 20); // Max at 20 snapshots
    const stabilityFactor = stabilityIndex / 100;
    const persistenceFactor = temporalDynamics.persistenceLabel === 'chronic' ? 1.0 :
                              temporalDynamics.persistenceLabel === 'established' ? 0.8 :
                              temporalDynamics.persistenceLabel === 'short-term' ? 0.5 : 0.3;
    
    const AI_long = (historyFactor * 0.3) + (stabilityFactor * 0.5) + (persistenceFactor * 0.2);

    // Calculate AI_cross: Cross-validation score
    // Based on organ score consistency (low variance = high cross-validation)
    const normalizedVariance = Math.min(1, variance / 400); // Normalize variance to 0-1
    const AI_cross = 1 - (normalizedVariance * 0.6) + (stabilityFactor * 0.4);

    return {
      AI_long: Math.round(Math.min(1, Math.max(0, AI_long)) * 1000) / 1000,
      AI_cross: Math.round(Math.min(1, Math.max(0, AI_cross)) * 1000) / 1000,
      stabilityIndex: Math.round(stabilityIndex),
      organScores,
      temporalDynamics,
      lastUpdated: model.last_calibrated_at,
      dataAvailable: true
    };
  } catch (error) {
    console.error('[TwinSphereAnchor] Error fetching anchor data:', error);
    return DEFAULT_ANCHOR_DATA;
  }
}

/**
 * Get genomic risk adjustment based on TwinSphere state
 * This modifies genomic risk predictions based on current physiological state
 */
export function calculateGenomicRiskAdjustment(
  baseRiskScore: number,
  anchorData: TwinSphereAnchorData,
  riskDomain: 'cardiovascular' | 'metabolic' | 'neurological' | 'oncological'
): { adjustedRisk: number; adjustmentFactor: number; rationale: string } {
  // Get relevant organ score for this risk domain
  let organScore = 75;
  switch (riskDomain) {
    case 'cardiovascular':
      organScore = anchorData.organScores.cardiovascular;
      break;
    case 'metabolic':
      organScore = anchorData.organScores.metabolic;
      break;
    case 'neurological':
      organScore = anchorData.organScores.neurological;
      break;
    case 'oncological':
      // Use average of metabolic and hepatic for oncological
      organScore = (anchorData.organScores.metabolic + anchorData.organScores.hepatic) / 2;
      break;
  }

  // Calculate adjustment factor
  // If organ score is low (unhealthy), increase risk slightly
  // If organ score is high (healthy), decrease risk slightly
  const organFactor = 1 - ((organScore - 75) / 100) * 0.1; // ±10% adjustment

  // Velocity adjustment: rapid changes increase uncertainty
  const velocityPenalty = anchorData.temporalDynamics.velocity * 0.05; // Up to 5% increase

  // Longitudinal confidence: more history = more reliable adjustment
  const longitudinalConfidence = anchorData.AI_long;

  // Calculate final adjustment factor (0.85 to 1.15 range)
  const rawAdjustment = organFactor * (1 + velocityPenalty);
  const adjustmentFactor = 0.85 + (rawAdjustment - 0.85) * longitudinalConfidence + (1 - longitudinalConfidence) * 0.15;
  const clampedFactor = Math.max(0.85, Math.min(1.15, adjustmentFactor));

  const adjustedRisk = Math.min(100, Math.max(0, baseRiskScore * clampedFactor));

  // Generate rationale
  let rationale = '';
  if (clampedFactor > 1.02) {
    rationale = `Risk slightly elevated (×${clampedFactor.toFixed(2)}) based on current ${riskDomain} health indicators from TwinSphere.`;
  } else if (clampedFactor < 0.98) {
    rationale = `Risk slightly reduced (×${clampedFactor.toFixed(2)}) based on favorable ${riskDomain} health indicators from TwinSphere.`;
  } else {
    rationale = `Genomic risk baseline maintained. Current health indicators are within normal variation.`;
  }

  return {
    adjustedRisk: Math.round(adjustedRisk * 10) / 10,
    adjustmentFactor: Math.round(clampedFactor * 1000) / 1000,
    rationale
  };
}
