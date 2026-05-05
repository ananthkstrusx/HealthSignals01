/**
 * Layer 1: Input Anchoring & Delta Mapping
 * Compare rPPG estimates with known lab values to compute correction deltas
 */

import { BiomarkerValues, CorrectionDeltas } from './types';

/**
 * Compute deltas between rPPG estimates and lab-confirmed values
 * 
 * Example:
 * - rPPG: {"HbA1c": 4.0, "Cholesterol": 176, "Glucose": 104}
 * - Lab:  {"HbA1c": 6.0, "Cholesterol": 228, "Glucose": 88}
 * - Output: {"HbA1c": +2.0, "Cholesterol": +52, "Glucose": -16}
 */
export function computeDeltas(
  rppgValues: BiomarkerValues,
  labValues: BiomarkerValues
): CorrectionDeltas {
  const deltas: CorrectionDeltas = {};
  
  // For each lab value, compute the difference
  for (const biomarker in labValues) {
    const labValue = labValues[biomarker];
    const rppgValue = rppgValues[biomarker];
    
    if (labValue !== undefined && rppgValue !== undefined) {
      deltas[biomarker] = labValue - rppgValue;
    }
  }
  
  return deltas;
}

/**
 * Store computed deltas for a user (localStorage for now)
 */
export async function storeDeltasForUser(
  userId: string,
  biomarker: string,
  delta: number
): Promise<void> {
  const key = `vitalfusion_deltas_${userId}`;
  const stored = localStorage.getItem(key);
  const deltas = stored ? JSON.parse(stored) : {};
  
  deltas[biomarker] = {
    delta,
    timestamp: new Date().toISOString(),
    version: '1.0'
  };
  
  const { encryptedMedicalStorage } = await import('../../encryptedMedicalStorage');
  await encryptedMedicalStorage.setItem(key, deltas, 'calibration');
}

/**
 * Retrieve stored deltas for a user
 */
export function getDeltasForUser(userId: string): CorrectionDeltas {
  const key = `vitalfusion_deltas_${userId}`;
  const stored = localStorage.getItem(key);
  
  if (!stored) return {};
  
  const data = JSON.parse(stored);
  const deltas: CorrectionDeltas = {};
  
  // Extract just the delta values
  for (const biomarker in data) {
    deltas[biomarker] = data[biomarker].delta;
  }
  
  return deltas;
}

/**
 * Compute rolling average delta (for adaptive learning)
 */
export async function computeRollingDelta(
  userId: string,
  biomarker: string,
  newDelta: number,
  windowSize: number = 5
): Promise<number> {
  const key = `vitalfusion_delta_history_${userId}_${biomarker}`;
  const stored = localStorage.getItem(key);
  const history = stored ? JSON.parse(stored) : [];
  
  // Add new delta
  history.push({
    delta: newDelta,
    timestamp: new Date().toISOString()
  });
  
  // Keep only last N entries
  const recentHistory = history.slice(-windowSize);
  const { encryptedMedicalStorage } = await import('../../encryptedMedicalStorage');
  await encryptedMedicalStorage.setItem(key, recentHistory, 'calibration');
  
  // Compute rolling average
  const sum = recentHistory.reduce((acc: number, entry: any) => acc + entry.delta, 0);
  return sum / recentHistory.length;
}
