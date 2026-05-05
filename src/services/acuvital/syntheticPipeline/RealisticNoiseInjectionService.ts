/**
 * Realistic Noise Injection Service
 * 
 * Clinically modeled noise profiles for synthetic rPPG data generation.
 * All parameters loaded from DB (acuvital_coefficient_defaults domain='noise_profiles').
 * Each noise type is phenotype-scaled per causal coupling rules.
 * 
 * Noise Types:
 * 1. Sensor noise: 1/f pink noise + white noise floor
 * 2. Motion artifact: Sinusoidal bursts 0.5-2 Hz, scaled by BMI
 * 3. Ambient light: 50/60 Hz powerline + broadband
 * 4. Respiratory modulation: 0.15-0.4 Hz AM on pulse
 * 5. Hemodynamic variation: Mayer waves at 0.1 Hz
 * 6. Skin contact drift: Random walk simulating ROI shift
 */

import { supabase } from '@/integrations/supabase/client';
import { SeededRandom } from '@/services/vitalfusion/syntheticSeededRandom';
import type {
  SyntheticIndividual,
  FitzpatrickType,
  BMICategory,
} from '@/types/syntheticPipelineTypes';

// ═══════════════════════════════════════════════════════════════
// Noise Profile Types (DB-loaded)
// ═══════════════════════════════════════════════════════════════

export interface SensorNoiseConfig {
  pink_noise_amplitude: number;
  white_noise_floor: number;
  frequency_exponent: number;
}

export interface MotionArtifactConfig {
  frequency_min_hz: number;
  frequency_max_hz: number;
  base_amplitude: number;
  bmi_scale_factor: number;
}

export interface AmbientLightConfig {
  powerline_50hz_amplitude: number;
  powerline_60hz_amplitude: number;
  broadband_amplitude: number;
}

export interface RespiratoryModulationConfig {
  frequency_min_hz: number;
  frequency_max_hz: number;
  modulation_depth: number;
}

export interface HemodynamicVariationConfig {
  mayer_wave_frequency_hz: number;
  mayer_wave_amplitude: number;
}

export interface SkinContactDriftConfig {
  random_walk_scale: number;
  max_drift: number;
}

export interface NoiseProfiles {
  sensor_noise: SensorNoiseConfig;
  motion_artifact: MotionArtifactConfig;
  ambient_light: AmbientLightConfig;
  respiratory_modulation: RespiratoryModulationConfig;
  hemodynamic_variation: HemodynamicVariationConfig;
  skin_contact_drift: SkinContactDriftConfig;
}

export interface NoiseInjectionOptions {
  enableSensorNoise: boolean;
  enableMotionArtifact: boolean;
  enableAmbientLight: boolean;
  enableRespiratoryModulation: boolean;
  enableHemodynamicVariation: boolean;
  enableSkinContactDrift: boolean;
  /** Enable disease-specific physiological perturbations (layered on top of sensor noise) */
  enableDiseaseNoise: boolean;
}

const DEFAULT_OPTIONS: NoiseInjectionOptions = {
  enableSensorNoise: true,
  enableMotionArtifact: true,
  enableAmbientLight: true,
  enableRespiratoryModulation: true,
  enableHemodynamicVariation: true,
  enableSkinContactDrift: true,
  enableDiseaseNoise: true,
};

// Neutral fallback if DB is unreachable
const NEUTRAL_PROFILES: NoiseProfiles = {
  sensor_noise: { pink_noise_amplitude: 0.005, white_noise_floor: 0.002, frequency_exponent: 1.0 },
  motion_artifact: { frequency_min_hz: 0.5, frequency_max_hz: 2.0, base_amplitude: 0.03, bmi_scale_factor: 0.01 },
  ambient_light: { powerline_50hz_amplitude: 0.004, powerline_60hz_amplitude: 0.004, broadband_amplitude: 0.002 },
  respiratory_modulation: { frequency_min_hz: 0.15, frequency_max_hz: 0.4, modulation_depth: 0.08 },
  hemodynamic_variation: { mayer_wave_frequency_hz: 0.1, mayer_wave_amplitude: 0.05 },
  skin_contact_drift: { random_walk_scale: 0.001, max_drift: 0.05 },
};

// Phenotype scaling factors (causal coupling)
const FITZPATRICK_NOISE_SCALE: Record<FitzpatrickType, number> = {
  I: 1.0, II: 1.15, III: 1.35, IV: 1.6, V: 1.9, VI: 2.3,
};

const BMI_MOTION_SCALE: Record<BMICategory, number> = {
  underweight: 0.7,
  normal: 1.0,
  overweight: 1.4,
  obese_i: 1.9,
  obese_ii_plus: 2.5,
};

const AGE_HEMODYNAMIC_SCALE: Record<string, number> = {
  '18-24': 0.8, '25-34': 0.9, '35-44': 1.0,
  '45-54': 1.2, '55-64': 1.5, '65-74': 1.8, '75+': 2.2,
};

export class RealisticNoiseInjectionService {
  private profiles: NoiseProfiles | null = null;
  private profilesLoaded = false;

  /**
   * Load noise profiles from DB
   */
  async loadProfiles(): Promise<NoiseProfiles> {
    if (this.profilesLoaded && this.profiles) return this.profiles;

    try {
      const { data, error } = await supabase
        .from('acuvital_coefficient_defaults')
        .select('config')
        .eq('domain', 'noise_profiles')
        .maybeSingle();

      if (error || !data) {
        console.warn('⚠️ NoiseInjection: DB load failed, using neutral profiles');
        this.profiles = NEUTRAL_PROFILES;
      } else {
        this.profiles = data.config as unknown as NoiseProfiles;
      }
    } catch {
      this.profiles = NEUTRAL_PROFILES;
    }

    this.profilesLoaded = true;
    return this.profiles!;
  }

  /**
   * Get loaded profiles (sync, returns neutral if not yet loaded)
   */
  getProfiles(): NoiseProfiles {
    return this.profiles || NEUTRAL_PROFILES;
  }

  /**
   * Inject all enabled noise types into a signal array
   * Phenotype-scaled per causal coupling rules
   */
  injectNoise(
    signal: number[],
    individual: SyntheticIndividual,
    samplingRate: number,
    rng: SeededRandom,
    options: Partial<NoiseInjectionOptions> = {}
  ): number[] {
    const opts = { ...DEFAULT_OPTIONS, ...options };
    const profiles = this.getProfiles();
    const result = [...signal];

    const fitzScale = FITZPATRICK_NOISE_SCALE[individual.fitzpatrick] || 1.0;
    const bmiMotionScale = BMI_MOTION_SCALE[individual.bmiCategory] || 1.0;
    const ageHemoScale = AGE_HEMODYNAMIC_SCALE[individual.ageBand] || 1.0;

    if (opts.enableSensorNoise) {
      this.applySensorNoise(result, profiles.sensor_noise, fitzScale, rng);
    }
    if (opts.enableMotionArtifact) {
      this.applyMotionArtifact(result, profiles.motion_artifact, bmiMotionScale, samplingRate, rng);
    }
    if (opts.enableAmbientLight) {
      this.applyAmbientLight(result, profiles.ambient_light, samplingRate, rng);
    }
    if (opts.enableRespiratoryModulation) {
      this.applyRespiratoryModulation(result, profiles.respiratory_modulation, samplingRate, rng);
    }
    if (opts.enableHemodynamicVariation) {
      this.applyHemodynamicVariation(result, profiles.hemodynamic_variation, ageHemoScale, samplingRate, rng);
    }
    if (opts.enableSkinContactDrift) {
      this.applySkinContactDrift(result, profiles.skin_contact_drift, rng);
    }

    return result;
  }

  /**
   * 1/f Pink noise + white noise floor
   * Amplitude scaled by Fitzpatrick type (darker skin = more sensor noise)
   */
  private applySensorNoise(
    signal: number[],
    config: SensorNoiseConfig,
    fitzScale: number,
    rng: SeededRandom
  ): void {
    const pinkAmp = config.pink_noise_amplitude * fitzScale;
    const whiteAmp = config.white_noise_floor * fitzScale;

    // Approximate 1/f noise via spectral shaping
    let pinkState = 0;
    const alpha = 0.02; // Low-pass filter coefficient

    for (let i = 0; i < signal.length; i++) {
      // Pink noise: filtered random walk
      pinkState = pinkState * (1 - alpha) + rng.gaussian(0, pinkAmp) * alpha;
      // White noise floor
      const white = rng.gaussian(0, whiteAmp);
      signal[i] += pinkState + white;
    }
  }

  /**
   * Motion artifact: sinusoidal bursts, BMI-scaled amplitude
   */
  private applyMotionArtifact(
    signal: number[],
    config: MotionArtifactConfig,
    bmiScale: number,
    samplingRate: number,
    rng: SeededRandom
  ): void {
    const amplitude = config.base_amplitude * bmiScale;
    const freq = rng.range(config.frequency_min_hz, config.frequency_max_hz);

    // Random burst positions (2-5 bursts per signal)
    const numBursts = rng.int(2, 5);
    const burstDuration = Math.floor(samplingRate * 0.5); // 500ms bursts

    for (let b = 0; b < numBursts; b++) {
      const burstStart = rng.int(0, Math.max(0, signal.length - burstDuration));
      const burstAmp = amplitude * rng.range(0.5, 1.5);

      for (let i = 0; i < burstDuration && burstStart + i < signal.length; i++) {
        const t = i / samplingRate;
        // Windowed sinusoidal burst
        const window = 0.5 * (1 - Math.cos(2 * Math.PI * i / burstDuration));
        signal[burstStart + i] += burstAmp * Math.sin(2 * Math.PI * freq * t) * window;
      }
    }
  }

  /**
   * Ambient light interference: 50/60 Hz powerline + broadband
   */
  private applyAmbientLight(
    signal: number[],
    config: AmbientLightConfig,
    samplingRate: number,
    rng: SeededRandom
  ): void {
    // Choose 50 or 60 Hz based on region (simplified: random)
    const powerlineFreq = rng.bool(0.5) ? 50 : 60;
    const powerlineAmp = powerlineFreq === 50
      ? config.powerline_50hz_amplitude
      : config.powerline_60hz_amplitude;
    const phase = rng.range(0, 2 * Math.PI);

    for (let i = 0; i < signal.length; i++) {
      const t = i / samplingRate;
      // Powerline interference
      signal[i] += powerlineAmp * Math.sin(2 * Math.PI * powerlineFreq * t + phase);
      // Broadband ambient
      signal[i] += rng.gaussian(0, config.broadband_amplitude);
    }
  }

  /**
   * Respiratory modulation: AM on pulse signal at breathing rate
   */
  private applyRespiratoryModulation(
    signal: number[],
    config: RespiratoryModulationConfig,
    samplingRate: number,
    rng: SeededRandom
  ): void {
    const breathFreq = rng.range(config.frequency_min_hz, config.frequency_max_hz);
    const depth = config.modulation_depth;
    const phase = rng.range(0, 2 * Math.PI);

    for (let i = 0; i < signal.length; i++) {
      const t = i / samplingRate;
      // Amplitude modulation
      const modulation = 1 + depth * Math.sin(2 * Math.PI * breathFreq * t + phase);
      signal[i] *= modulation;
    }
  }

  /**
   * Hemodynamic variation: Mayer waves at ~0.1 Hz, age-scaled
   */
  private applyHemodynamicVariation(
    signal: number[],
    config: HemodynamicVariationConfig,
    ageScale: number,
    samplingRate: number,
    rng: SeededRandom
  ): void {
    const amplitude = config.mayer_wave_amplitude * ageScale;
    const freq = config.mayer_wave_frequency_hz;
    const phase = rng.range(0, 2 * Math.PI);

    for (let i = 0; i < signal.length; i++) {
      const t = i / samplingRate;
      signal[i] += amplitude * Math.sin(2 * Math.PI * freq * t + phase);
    }
  }

  /**
   * Skin contact drift: random walk simulating ROI shift
   */
  private applySkinContactDrift(
    signal: number[],
    config: SkinContactDriftConfig,
    rng: SeededRandom
  ): void {
    let drift = 0;

    for (let i = 0; i < signal.length; i++) {
      drift += rng.gaussian(0, config.random_walk_scale);
      drift = Math.max(-config.max_drift, Math.min(config.max_drift, drift));
      signal[i] += drift;
    }
  }

  /**
   * Apply disease-specific physiological noise to a signal.
   * This delegates to DiseaseSpecificPerturbationService and layers
   * the disease perturbation on top of existing sensor noise.
   * 
   * NOTE: This is a signal-level convenience method for rPPG signals.
   * For full multi-domain perturbation, use DiseaseSpecificPerturbationService directly.
   */
  applyDiseaseSpecificNoise(
    signal: number[],
    individual: SyntheticIndividual,
    rng: SeededRandom
  ): number[] {
    if (individual.conditions.length === 0) return signal;
    
    const result = [...signal];
    
    // Import disease profiles
    const { DISEASE_NOISE_PROFILES } = require('@/types/syntheticPipelineTypes');
    
    for (const condition of individual.conditions) {
      const profile = DISEASE_NOISE_PROFILES[condition];
      if (!profile) continue;
      
      // Apply amplitude scaling from disease
      const ampScale = profile.rppg.amplitudeScale;
      if (ampScale !== 1.0) {
        for (let i = 0; i < result.length; i++) {
          result[i] *= ampScale;
        }
      }
      
      // Apply SQI-degrading noise for conditions with sqiPenalty
      if (profile.rppg.sqiPenalty > 0) {
        for (let i = 0; i < result.length; i++) {
          result[i] += rng.gaussian(0, profile.rppg.sqiPenalty * 0.1);
        }
      }
    }
    
    return result;
  }

  /**
   * Reset cached profiles (e.g., after DB update)
   */
  resetCache(): void {
    this.profiles = null;
    this.profilesLoaded = false;
  }
}

export const realisticNoiseInjectionService = new RealisticNoiseInjectionService();
