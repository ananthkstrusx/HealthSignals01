/**
 * Vascular Reactivity Score (VRS)
 * 
 * Measures how flexibly facial microvasculature responds to normal stimuli,
 * indicating vascular health.
 * 
 * SAFETY RULES:
 * - MUST evaluate how facial perfusion responds to normal stimuli
 * - Reduced responsiveness indicates reduced vascular flexibility
 * - Hyper-reactivity indicates autonomic instability
 * - MUST contextualize BP variability
 * - MUST influence EBRA interpretation of vascular strain
 * - MUST NOT be framed as diagnosis
 * - MUST describe reactivity as adaptability, not damage
 * 
 * Camera signals used:
 * - rPPG amplitude modulation
 * - Pulse waveform elasticity proxies
 * - Color-channel phase responsiveness
 */

import type { TechniqueInput, TechniqueResult, TechniqueModifiers } from './types';
import { EMPTY_MODIFIERS } from './types';

export interface VRSInternalState {
  [key: string]: unknown;
  reactivityIndex: number;
  reactivityClass: 'flexible' | 'normal' | 'reduced' | 'hyperreactive';
  bpContextWeight: number;
  amplitudeModulation: number;
  phaseResponsiveness: number;
}

export interface VRSResult extends TechniqueResult {
  name: 'VRS';
  internal: VRSInternalState;
}

/** Status labels for UI display (no numeric values) */
export type VRSStatusLabel = 'Flexible' | 'Normal' | 'Reduced' | 'Hyper-reactive' | 'Awaiting Data';

/**
 * Get user-safe status label from internal reactivity index
 */
export function getVRSStatusLabel(reactivityIndex: number, reactivityClass: string): VRSStatusLabel {
  if (reactivityClass === 'hyperreactive') return 'Hyper-reactive';
  if (reactivityIndex >= 0.75) return 'Flexible';
  if (reactivityIndex >= 0.45) return 'Normal';
  if (reactivityIndex >= 0.2) return 'Reduced';
  return 'Awaiting Data';
}

/**
 * Get user-safe context message based on status
 */
export function getVRSContextMessage(status: VRSStatusLabel): string {
  switch (status) {
    case 'Flexible':
      return 'Blood vessels adapting smoothly to changes • Healthy vascular responsiveness';
    case 'Normal':
      return 'Vascular responsiveness within expected range • Adequate adaptability';
    case 'Reduced':
      return 'Blood vessels adapting more slowly • Often seen before sustained BP elevation';
    case 'Hyper-reactive':
      return 'Heightened vascular response detected • May indicate autonomic sensitivity';
    case 'Awaiting Data':
      return 'Insufficient data for reactivity assessment';
    default:
      return 'Vascular adaptability being evaluated';
  }
}

/**
 * Compute Vascular Reactivity Score from optical signals
 */
export default async function computeVRS(input: TechniqueInput): Promise<VRSResult> {
  const startTime = performance.now();
  
  try {
    // Validate inputs
    if (!input.normalizedOD?.R || !input.normalizedOD?.G || !input.normalizedOD?.B) {
      return createFailedVRSResult('Missing color channel data');
    }
    
    if (input.sqiScore < 0.35) {
      return createFailedVRSResult('Signal quality too low');
    }
    
    const minLength = Math.min(
      input.normalizedOD.R.length,
      input.normalizedOD.G.length,
      input.normalizedOD.B.length
    );
    
    if (minLength < 30) {
      return createFailedVRSResult('Insufficient signal length');
    }
    
    // Calculate amplitude modulation from green channel
    const amplitudeModulation = calculateAmplitudeModulation(input.normalizedOD.G);
    
    // Calculate phase responsiveness across RGB channels
    const phaseResponsiveness = calculatePhaseResponsiveness(
      input.normalizedOD.R.slice(0, minLength),
      input.normalizedOD.G.slice(0, minLength),
      input.normalizedOD.B.slice(0, minLength)
    );
    
    // Compute reactivity index
    const reactivityIndex = (amplitudeModulation * 0.5 + phaseResponsiveness * 0.5);
    
    // Determine reactivity class
    const reactivityClass = classifyReactivity(reactivityIndex, amplitudeModulation);
    
    // Calculate BP context weight
    const bpContextWeight = calculateBPContextWeight(reactivityClass);
    
    // Apply SQI weighting
    const sqiWeight = Math.max(0.5, input.sqiScore);
    const adjustedReactivityIndex = reactivityIndex * sqiWeight;
    
    // Compute modifiers for EBRA integration
    const modifiers = calculateVRSModifiers(adjustedReactivityIndex, reactivityClass);
    
    const computeTimeMs = performance.now() - startTime;
    
    return {
      name: 'VRS',
      computed: true,
      modifiers,
      metadata: {
        computedAt: new Date(),
        inputsUsed: ['normalizedOD.R', 'normalizedOD.G', 'normalizedOD.B', 'sqiScore'],
        version: '1.0.0',
        computeTimeMs,
      },
      internal: {
        reactivityIndex: adjustedReactivityIndex,
        reactivityClass,
        bpContextWeight,
        amplitudeModulation,
        phaseResponsiveness,
      },
    };
  } catch (error) {
    return createFailedVRSResult(error instanceof Error ? error.message : 'Unknown error');
  }
}

/**
 * Calculate amplitude modulation depth from signal
 */
function calculateAmplitudeModulation(signal: number[]): number {
  if (signal.length < 10) return 0.5;
  
  // Calculate envelope of signal
  const windowSize = Math.floor(signal.length / 10);
  const envelopes: number[] = [];
  
  for (let i = 0; i < signal.length - windowSize; i += windowSize) {
    const window = signal.slice(i, i + windowSize);
    const max = Math.max(...window);
    const min = Math.min(...window);
    envelopes.push(max - min);
  }
  
  if (envelopes.length < 2) return 0.5;
  
  // Calculate modulation as coefficient of variation of envelope
  const mean = envelopes.reduce((a, b) => a + b, 0) / envelopes.length;
  const variance = envelopes.reduce((acc, val) => acc + Math.pow(val - mean, 2), 0) / envelopes.length;
  const cv = mean > 0 ? Math.sqrt(variance) / mean : 0;
  
  // Optimal modulation is moderate (not too stable, not too variable)
  // CV around 0.2-0.4 is optimal
  if (cv < 0.1) return 0.4; // Too stable - reduced reactivity
  if (cv > 0.6) return 0.3; // Too variable - potential hyper-reactivity
  return Math.min(1, 0.5 + (0.4 - Math.abs(cv - 0.3)) * 2);
}

/**
 * Calculate phase responsiveness across color channels
 */
function calculatePhaseResponsiveness(r: number[], g: number[], b: number[]): number {
  if (r.length < 10) return 0.5;
  
  // Calculate cross-correlation between channels
  const rgCorr = calculateCorrelation(r, g);
  const gbCorr = calculateCorrelation(g, b);
  const rbCorr = calculateCorrelation(r, b);
  
  // High correlation indicates good phase coherence
  const avgCorr = (rgCorr + gbCorr + rbCorr) / 3;
  
  // Phase responsiveness is optimal when channels are moderately correlated
  // Very high correlation might indicate rigid response
  // Low correlation might indicate disorganized response
  if (avgCorr > 0.95) return 0.7;
  if (avgCorr > 0.8) return 0.9;
  if (avgCorr > 0.6) return 0.8;
  if (avgCorr > 0.4) return 0.5;
  return 0.3;
}

/**
 * Calculate Pearson correlation between two signals
 */
function calculateCorrelation(a: number[], b: number[]): number {
  const n = Math.min(a.length, b.length);
  if (n < 2) return 0;
  
  const meanA = a.slice(0, n).reduce((sum, x) => sum + x, 0) / n;
  const meanB = b.slice(0, n).reduce((sum, x) => sum + x, 0) / n;
  
  let numerator = 0;
  let denomA = 0;
  let denomB = 0;
  
  for (let i = 0; i < n; i++) {
    const diffA = a[i] - meanA;
    const diffB = b[i] - meanB;
    numerator += diffA * diffB;
    denomA += diffA * diffA;
    denomB += diffB * diffB;
  }
  
  const denom = Math.sqrt(denomA * denomB);
  return denom > 0 ? numerator / denom : 0;
}

/**
 * Classify reactivity pattern
 */
function classifyReactivity(reactivityIndex: number, amplitudeModulation: number): VRSInternalState['reactivityClass'] {
  // High amplitude modulation with low reactivity suggests hyper-reactivity
  if (amplitudeModulation < 0.4 && reactivityIndex < 0.4) {
    return 'hyperreactive';
  }
  
  if (reactivityIndex >= 0.7) return 'flexible';
  if (reactivityIndex >= 0.4) return 'normal';
  return 'reduced';
}

/**
 * Calculate BP context weight based on reactivity class
 */
function calculateBPContextWeight(reactivityClass: VRSInternalState['reactivityClass']): number {
  switch (reactivityClass) {
    case 'flexible': return 0.9;
    case 'normal': return 1.0;
    case 'reduced': return 1.1;
    case 'hyperreactive': return 0.8;
    default: return 1.0;
  }
}

/**
 * Calculate modifiers for EBRA integration
 */
function calculateVRSModifiers(reactivityIndex: number, reactivityClass: string): TechniqueModifiers {
  // Reduced reactivity or hyper-reactivity amplifies EBRA risk
  let ebraAmplification = 0;
  if (reactivityClass === 'reduced') {
    ebraAmplification = (0.5 - reactivityIndex) * 0.12;
  } else if (reactivityClass === 'hyperreactive') {
    ebraAmplification = 0.06;
  }
  
  // Reactivity affects confidence in vascular assessment
  const confidenceAdjustment = reactivityClass === 'flexible' 
    ? 0.02 
    : reactivityClass === 'normal' 
      ? 0 
      : -0.02;
  
  return {
    confidenceAdjustment: Math.max(-0.15, Math.min(0.15, confidenceAdjustment)),
    ebraAmplification: Math.max(0, Math.min(0.30, ebraAmplification)),
    scanGateWeight: 1.0,
    riskBandInfluence: {
      vitals: reactivityClass === 'reduced' ? 0.95 : 1.0,
    },
  };
}

/**
 * Create a failed VRS result
 */
function createFailedVRSResult(error: string): VRSResult {
  return {
    name: 'VRS',
    computed: false,
    modifiers: EMPTY_MODIFIERS,
    metadata: {
      computedAt: new Date(),
      inputsUsed: [],
      version: '1.0.0',
      computeTimeMs: 0,
    },
    internal: {
      reactivityIndex: 0,
      reactivityClass: 'normal',
      bpContextWeight: 1.0,
      amplitudeModulation: 0,
      phaseResponsiveness: 0,
    },
  };
}
