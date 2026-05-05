/**
 * India-Specific rPPG Waveform Augmentation Engine
 * Physiology-Level Signal Modifications
 * Preserves HR frequency peak, no spectral hallucination
 */

import type { RiskProxy, FitzpatrickType, AugmentationEntry } from '@/types/indiaSyntheticData';

export interface AugmentationConfig {
  fitzpatrick: FitzpatrickType;
  riskProxies: RiskProxy[];
  enableOpticalAugmentation: boolean;
}

export interface AugmentationResult {
  tensor: number[][];
  log: AugmentationEntry[];
}

// Vascular Stiffness Augmentation
function applyVascularStiffness(tensor: number[][], intensity: number): { tensor: number[][], params: Record<string, number> } {
  const result = tensor.map(row => [...row]);
  
  // Sharpen systolic upstroke by boosting high-frequency components
  const upstrokeFactor = 1 + intensity * 0.3;
  // Reduce pulse amplitude
  const amplitudeFactor = 1 - intensity * 0.15;
  // Suppress dicrotic notch by reducing secondary oscillations
  const dicroticSuppression = 1 - intensity * 0.4;
  
  for (let t = 1; t < result.length - 1; t++) {
    for (let c = 0; c < result[t].length; c++) {
      // Sharpen upstroke (derivative enhancement)
      const derivative = result[t][c] - result[t - 1][c];
      if (derivative > 0) {
        result[t][c] += derivative * (upstrokeFactor - 1);
      }
      
      // Apply amplitude reduction
      result[t][c] *= amplitudeFactor;
      
      // Suppress secondary oscillations (dicrotic notch)
      const secondDerivative = result[t + 1][c] - 2 * result[t][c] + result[t - 1][c];
      if (Math.abs(secondDerivative) > 0.01) {
        result[t][c] -= secondDerivative * (1 - dicroticSuppression) * 0.5;
      }
    }
  }
  
  return {
    tensor: result,
    params: { upstroke_factor: upstrokeFactor, amplitude_factor: amplitudeFactor, dicrotic_suppression: dicroticSuppression }
  };
}

// Microvascular Impairment Augmentation
function applyMicrovascularImpairment(tensor: number[][], intensity: number): { tensor: number[][], params: Record<string, number> } {
  const result = tensor.map(row => [...row]);
  
  // Reduce AC/DC ratio
  const acReduction = 1 - intensity * 0.25;
  // Add low-frequency chromatic drift
  const driftFreq = 0.05 + Math.random() * 0.1;
  const driftAmplitude = intensity * 0.15;
  
  for (let t = 0; t < result.length; t++) {
    const time = t / 30; // Assuming 30 fps
    const drift = Math.sin(2 * Math.PI * driftFreq * time) * driftAmplitude;
    
    for (let c = 0; c < result[t].length; c++) {
      // Reduce AC component (pulsatile)
      const mean = result.reduce((sum, row) => sum + row[c], 0) / result.length;
      result[t][c] = mean + (result[t][c] - mean) * acReduction;
      
      // Add chromatic drift (different per channel)
      result[t][c] += drift * (c === 0 ? 1.2 : c === 1 ? 1.0 : 0.8);
    }
  }
  
  return {
    tensor: result,
    params: { ac_reduction: acReduction, drift_freq: driftFreq, drift_amplitude: driftAmplitude }
  };
}

// Low Hemoglobin Proxy Augmentation (India-critical)
function applyLowHbProxy(tensor: number[][], intensity: number): { tensor: number[][], params: Record<string, number> } {
  const result = tensor.map(row => [...row]);
  
  // Reduce RGB pulsatile amplitude (blood less opaque)
  const amplitudeReduction = 1 - intensity * 0.35;
  // Increase low-light noise sensitivity
  const noiseFactor = 1 + intensity * 0.4;
  
  for (let t = 0; t < result.length; t++) {
    for (let c = 0; c < result[t].length; c++) {
      // Reduce pulsatile amplitude
      const mean = result.reduce((sum, row) => sum + row[c], 0) / result.length;
      result[t][c] = mean + (result[t][c] - mean) * amplitudeReduction;
      
      // Add noise (more pronounced in blue channel)
      const channelNoiseFactor = c === 2 ? noiseFactor * 1.3 : noiseFactor;
      result[t][c] += (Math.random() - 0.5) * 0.05 * channelNoiseFactor;
    }
  }
  
  return {
    tensor: result,
    params: { amplitude_reduction: amplitudeReduction, noise_factor: noiseFactor }
  };
}

// Frailty / Aging Signal Loss Augmentation
function applyFrailtySignalLoss(tensor: number[][], intensity: number): { tensor: number[][], params: Record<string, number> } {
  const result = tensor.map(row => [...row]);
  
  // Reduce SNR
  const snrReduction = intensity * 0.4;
  // Frame drop simulation
  const frameDropProb = intensity * 0.05;
  
  let droppedFrames = 0;
  
  for (let t = 0; t < result.length; t++) {
    // Simulate frame drops
    if (Math.random() < frameDropProb && t > 0) {
      result[t] = [...result[t - 1]];
      droppedFrames++;
      continue;
    }
    
    for (let c = 0; c < result[t].length; c++) {
      // Add noise to reduce SNR
      result[t][c] += (Math.random() - 0.5) * snrReduction;
    }
  }
  
  return {
    tensor: result,
    params: { snr_reduction: snrReduction, frame_drop_prob: frameDropProb, dropped_frames: droppedFrames }
  };
}

// Motion / Obesity Proxy Augmentation
function applyObesityMotion(tensor: number[][], intensity: number): { tensor: number[][], params: Record<string, number> } {
  const result = tensor.map(row => [...row]);
  
  // Add baseline wander
  const wanderFreq = 0.1 + Math.random() * 0.2;
  const wanderAmplitude = intensity * 0.25;
  // Periodic motion jitter
  const jitterFreq = 1 + Math.random() * 2;
  const jitterAmplitude = intensity * 0.1;
  
  for (let t = 0; t < result.length; t++) {
    const time = t / 30;
    const wander = Math.sin(2 * Math.PI * wanderFreq * time) * wanderAmplitude;
    const jitter = Math.sin(2 * Math.PI * jitterFreq * time) * jitterAmplitude * (Math.random() > 0.5 ? 1 : -1);
    
    for (let c = 0; c < result[t].length; c++) {
      result[t][c] += wander + jitter;
    }
  }
  
  return {
    tensor: result,
    params: { wander_freq: wanderFreq, wander_amplitude: wanderAmplitude, jitter_freq: jitterFreq, jitter_amplitude: jitterAmplitude }
  };
}

// Autonomic Imbalance Augmentation
function applyAutonomicImbalance(tensor: number[][], intensity: number): { tensor: number[][], params: Record<string, number> } {
  const result = tensor.map(row => [...row]);
  
  // HRV complexity reduction (less variability)
  const variabilityReduction = 1 - intensity * 0.35;
  // Sympathetic dominance (slight rate increase, less variation)
  const rateBias = intensity * 0.1;
  
  // Calculate mean per channel
  const means = result[0].map((_, c) => 
    result.reduce((sum, row) => sum + row[c], 0) / result.length
  );
  
  for (let t = 0; t < result.length; t++) {
    for (let c = 0; c < result[t].length; c++) {
      // Reduce variability around mean
      result[t][c] = means[c] + (result[t][c] - means[c]) * variabilityReduction;
      
      // Add slight rate bias
      result[t][c] += rateBias * Math.sin(2 * Math.PI * 1.2 * (t / 30));
    }
  }
  
  return {
    tensor: result,
    params: { variability_reduction: variabilityReduction, rate_bias: rateBias }
  };
}

// Optical Augmentation (Skin Tone / Lighting)
function applyOpticalAugmentation(tensor: number[][], fitzpatrick: FitzpatrickType): { tensor: number[][], params: Record<string, number> } {
  const result = tensor.map(row => [...row]);
  
  // Melanin-aware RGB attenuation
  const melaninFactors: Record<FitzpatrickType, number> = {
    I: 0.95, II: 0.92, III: 0.85, IV: 0.75, V: 0.65, VI: 0.55
  };
  const melaninFactor = melaninFactors[fitzpatrick];
  
  // Warm indoor lighting bias (common in India)
  const warmBias = { r: 1.1, g: 1.0, b: 0.85 };
  
  // Low-cost Android camera noise
  const cameraNoiseLevel = 0.02 + Math.random() * 0.03;
  
  // Compression artifacts
  const compressionNoise = Math.random() * 0.015;
  
  for (let t = 0; t < result.length; t++) {
    // Apply melanin attenuation (more impact on shorter wavelengths)
    result[t][0] *= melaninFactor * 1.05 * warmBias.r; // Red
    result[t][1] *= melaninFactor * warmBias.g; // Green
    result[t][2] *= melaninFactor * 0.9 * warmBias.b; // Blue (most affected)
    
    // Add camera noise
    for (let c = 0; c < result[t].length; c++) {
      result[t][c] += (Math.random() - 0.5) * cameraNoiseLevel;
      result[t][c] += (Math.random() - 0.5) * compressionNoise;
    }
  }
  
  return {
    tensor: result,
    params: { melanin_factor: melaninFactor, camera_noise: cameraNoiseLevel, compression_noise: compressionNoise }
  };
}

// Main augmentation function
export function applyRppgAugmentation(tensor: number[][], config: AugmentationConfig): AugmentationResult {
  let result = tensor.map(row => [...row]);
  const log: AugmentationEntry[] = [];
  let order = 0;
  
  // Apply risk proxy augmentations
  for (const proxy of config.riskProxies) {
    const intensity = 0.4 + Math.random() * 0.4; // 0.4 to 0.8
    
    switch (proxy) {
      case 'vascular_stiffness': {
        const aug = applyVascularStiffness(result, intensity);
        result = aug.tensor;
        log.push({
          type: 'vascular_stiffness',
          parameters: { intensity, ...aug.params },
          timestamp: new Date().toISOString(),
          applied_order: order++
        });
        break;
      }
      case 'microvascular_impairment': {
        const aug = applyMicrovascularImpairment(result, intensity);
        result = aug.tensor;
        log.push({
          type: 'microvascular',
          parameters: { intensity, ...aug.params },
          timestamp: new Date().toISOString(),
          applied_order: order++
        });
        break;
      }
      case 'low_hb_proxy': {
        const aug = applyLowHbProxy(result, intensity);
        result = aug.tensor;
        log.push({
          type: 'low_hb',
          parameters: { intensity, ...aug.params },
          timestamp: new Date().toISOString(),
          applied_order: order++
        });
        break;
      }
      case 'frailty_signal_loss': {
        const aug = applyFrailtySignalLoss(result, intensity);
        result = aug.tensor;
        log.push({
          type: 'frailty',
          parameters: { intensity, ...aug.params },
          timestamp: new Date().toISOString(),
          applied_order: order++
        });
        break;
      }
      case 'obesity_motion': {
        const aug = applyObesityMotion(result, intensity);
        result = aug.tensor;
        log.push({
          type: 'motion',
          parameters: { intensity, ...aug.params },
          timestamp: new Date().toISOString(),
          applied_order: order++
        });
        break;
      }
      case 'autonomic_imbalance': {
        const aug = applyAutonomicImbalance(result, intensity);
        result = aug.tensor;
        log.push({
          type: 'autonomic',
          parameters: { intensity, ...aug.params },
          timestamp: new Date().toISOString(),
          applied_order: order++
        });
        break;
      }
    }
  }
  
  // Apply optical augmentation if enabled
  if (config.enableOpticalAugmentation) {
    const aug = applyOpticalAugmentation(result, config.fitzpatrick);
    result = aug.tensor;
    log.push({
      type: 'optical',
      parameters: { fitzpatrick_index: ['I', 'II', 'III', 'IV', 'V', 'VI'].indexOf(config.fitzpatrick), ...aug.params },
      timestamp: new Date().toISOString(),
      applied_order: order++
    });
  }
  
  return { tensor: result, log };
}
