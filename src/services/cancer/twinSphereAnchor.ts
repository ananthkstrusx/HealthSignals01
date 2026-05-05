/**
 * TwinSphere Anchor Service for Cancer Intelligence
 * 
 * Integrates TwinSphere stability index and organ scores into cancer risk assessments
 * to provide longitudinal baseline anchoring.
 */

import { supabase } from '@/integrations/supabase/client';

export interface CancerTwinSphereAnchor {
  // Stability Index from TwinSphere (0-100)
  stabilityIndex: number;
  
  // Organ-specific scores affecting cancer risk
  organScores: {
    metabolic: number;
    hepatic: number;
    renal: number;
    respiratory: number;
  };
  
  // Temporal dynamics for trend analysis
  temporalDynamics: {
    direction: 'improving' | 'stable' | 'declining';
    velocity: number;
    persistenceDays: number;
  };
  
  // Cancer-specific risk modifiers derived from TwinSphere
  riskModifiers: {
    metabolicInstabilityFlag: boolean;
    chronicDeclineFlag: boolean;
    rapidChangeFlag: boolean;
    organSpecificAlerts: string[];
  };
  
  // Confidence modifier for cancer risk scores
  confidenceModifier: number;
  
  dataAvailable: boolean;
  lastUpdated: string | null;
}

const DEFAULT_CANCER_ANCHOR: CancerTwinSphereAnchor = {
  stabilityIndex: 70,
  organScores: {
    metabolic: 75,
    hepatic: 75,
    renal: 75,
    respiratory: 75
  },
  temporalDynamics: {
    direction: 'stable',
    velocity: 0,
    persistenceDays: 0
  },
  riskModifiers: {
    metabolicInstabilityFlag: false,
    chronicDeclineFlag: false,
    rapidChangeFlag: false,
    organSpecificAlerts: []
  },
  confidenceModifier: 1.0,
  dataAvailable: false,
  lastUpdated: null
};

/**
 * Fetch TwinSphere anchor data for cancer risk assessment
 */
export async function getCancerTwinSphereAnchor(patientId: string): Promise<CancerTwinSphereAnchor> {
  try {
    // Fetch TwinSphere model
    const { data: model, error: modelError } = await supabase
      .from('twinsphere_patient_models')
      .select('*')
      .eq('patient_id', patientId)
      .maybeSingle();

    if (modelError || !model) {
      console.log('[CancerTwinSphereAnchor] No TwinSphere model found');
      return DEFAULT_CANCER_ANCHOR;
    }

    // Fetch recent snapshots for trend analysis
    const { data: snapshots } = await supabase
      .from('twinsphere_state_snapshots')
      .select('stability_index, organ_scores, created_at')
      .eq('patient_id', patientId)
      .order('created_at', { ascending: false })
      .limit(14);

    const organSystems = model.organ_systems as Record<string, any> || {};
    
    const organScores = {
      metabolic: organSystems.metabolic?.score ?? 75,
      hepatic: organSystems.hepatic?.score ?? 75,
      renal: organSystems.renal?.score ?? 75,
      respiratory: organSystems.respiratory?.score ?? 75
    };

    // Calculate stability index
    const allScores = Object.values(organScores);
    const avgScore = allScores.reduce((a, b) => a + b, 0) / allScores.length;
    const variance = allScores.reduce((sum, s) => sum + Math.pow(s - avgScore, 2), 0) / allScores.length;
    const stabilityIndex = Math.max(0, Math.min(100, avgScore - Math.sqrt(variance) * 0.5));

    // Analyze temporal dynamics
    let direction: 'improving' | 'stable' | 'declining' = 'stable';
    let velocity = 0;
    let persistenceDays = 0;

    if (snapshots && snapshots.length >= 2) {
      const recentStability = snapshots.map(s => s.stability_index ?? 70);
      const oldestRecent = recentStability[recentStability.length - 1];
      const newest = recentStability[0];
      
      const diff = newest - oldestRecent;
      if (diff > 5) direction = 'improving';
      else if (diff < -5) direction = 'declining';
      
      velocity = Math.abs(diff) / (snapshots.length * 2); // Approximate days between snapshots
      
      // Count consecutive same-direction changes
      let currentDir = direction;
      for (let i = 0; i < recentStability.length - 1; i++) {
        const change = recentStability[i] - recentStability[i + 1];
        const changeDir = change > 2 ? 'improving' : change < -2 ? 'declining' : 'stable';
        if (changeDir === currentDir || changeDir === 'stable') {
          persistenceDays += 2; // Approximate
        } else {
          break;
        }
      }
    }

    // Calculate risk modifiers
    const riskModifiers = {
      metabolicInstabilityFlag: organScores.metabolic < 60,
      chronicDeclineFlag: direction === 'declining' && persistenceDays >= 14,
      rapidChangeFlag: velocity > 5,
      organSpecificAlerts: [] as string[]
    };

    // Add organ-specific alerts
    if (organScores.hepatic < 50) {
      riskModifiers.organSpecificAlerts.push('Low hepatic function may affect metabolic cancer risk markers');
    }
    if (organScores.metabolic < 50) {
      riskModifiers.organSpecificAlerts.push('Metabolic instability detected - increased monitoring recommended');
    }
    if (organScores.renal < 50) {
      riskModifiers.organSpecificAlerts.push('Renal function concerns may affect biomarker interpretation');
    }

    // Calculate confidence modifier
    // Higher stability = higher confidence in cancer risk predictions
    let confidenceModifier = stabilityIndex / 100;
    if (riskModifiers.rapidChangeFlag) confidenceModifier *= 0.9;
    if (riskModifiers.chronicDeclineFlag) confidenceModifier *= 0.85;
    confidenceModifier = Math.max(0.7, Math.min(1.1, confidenceModifier));

    return {
      stabilityIndex: Math.round(stabilityIndex),
      organScores,
      temporalDynamics: {
        direction,
        velocity: Math.round(velocity * 100) / 100,
        persistenceDays
      },
      riskModifiers,
      confidenceModifier: Math.round(confidenceModifier * 1000) / 1000,
      dataAvailable: true,
      lastUpdated: model.last_calibrated_at
    };
  } catch (error) {
    console.error('[CancerTwinSphereAnchor] Error:', error);
    return DEFAULT_CANCER_ANCHOR;
  }
}

/**
 * Apply TwinSphere anchor to cancer risk score
 */
export function applyCancerRiskAnchor(
  baseRiskScore: number,
  anchor: CancerTwinSphereAnchor,
  cancerType: 'colorectal' | 'breast' | 'lung' | 'liver' | 'prostate' | 'general'
): {
  adjustedRisk: number;
  confidenceAdjustment: number;
  warnings: string[];
  rationale: string;
} {
  const warnings: string[] = [...anchor.riskModifiers.organSpecificAlerts];
  
  // Base adjustment from stability
  let riskMultiplier = 1.0;
  
  // Declining trend increases apparent risk
  if (anchor.temporalDynamics.direction === 'declining') {
    riskMultiplier += 0.05 * (anchor.temporalDynamics.persistenceDays / 30);
    warnings.push('Health trend declining - closer monitoring advised');
  }
  
  // Apply organ-specific modifiers based on cancer type
  let organRelevance = 75;
  switch (cancerType) {
    case 'liver':
      organRelevance = anchor.organScores.hepatic;
      if (organRelevance < 60) riskMultiplier += 0.1;
      break;
    case 'lung':
      organRelevance = anchor.organScores.respiratory;
      if (organRelevance < 60) riskMultiplier += 0.08;
      break;
    case 'colorectal':
    case 'general':
      organRelevance = anchor.organScores.metabolic;
      if (organRelevance < 60) riskMultiplier += 0.05;
      break;
  }

  // Cap multiplier range
  riskMultiplier = Math.max(0.9, Math.min(1.2, riskMultiplier));
  
  const adjustedRisk = Math.min(100, Math.max(0, baseRiskScore * riskMultiplier));
  
  // Generate rationale
  let rationale = '';
  if (riskMultiplier > 1.05) {
    rationale = `Risk elevated by ${Math.round((riskMultiplier - 1) * 100)}% based on TwinSphere health trajectory and organ scores.`;
  } else if (riskMultiplier < 0.95) {
    rationale = `Risk baseline maintained. Stable health indicators from TwinSphere.`;
  } else {
    rationale = `Cancer risk assessment anchored to TwinSphere longitudinal data.`;
  }

  return {
    adjustedRisk: Math.round(adjustedRisk * 10) / 10,
    confidenceAdjustment: anchor.confidenceModifier,
    warnings,
    rationale
  };
}
