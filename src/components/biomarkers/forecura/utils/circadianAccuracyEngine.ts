import { mean } from './signalStats';
import { getControlledVariation } from './precisionBiomarkerCore';

// Standard deviation calculation
function standardDeviation(arr: number[]): number {
  if (arr.length === 0) return 0;
  const avg = mean(arr);
  const squareDiffs = arr.map(x => Math.pow(x - avg, 2));
  return Math.sqrt(mean(squareDiffs));
}

export interface CircadianMetrics {
  csv: CircadianSignatureVector | null;
  rai: RhythmAlignmentScore | null;
  chronotype: UserChronotype | null;
  sessions: CircadianRhythmSession[];
  nudges: CircadianNudgingRecommendation[];
}

export interface CircadianSignatureVector {
  id: string;
  user_id: string;
  hrv_phase_drift: number;
  pulse_amplitude_variability: number;
  rsa_patterns: Record<string, any>;
  time_of_day_entropy: number;
  session_date: string;
  session_metadata: Record<string, any>;
  data_sufficiency_flags: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface RhythmAlignmentScore {
  id: string;
  user_id: string;
  rai_score: number;
  rai_drift: number;
  chronotype_class: 'morning' | 'intermediate' | 'evening';
  cosine_similarity: number;
  time_sparsity: number;
  behavioral_weighting: number;
  confidence_score: number;
  assessment_date: string;
  created_at: string;
  updated_at: string;
}

export interface UserChronotype {
  id: string;
  user_id: string;
  chronotype_class: 'morning' | 'intermediate' | 'evening';
  confidence_score: number;
  behavioral_patterns: Record<string, any>;
  cultural_adjustments: Record<string, any>;
  last_assessment_date: string;
  created_at: string;
  updated_at: string;
}

export interface CircadianRhythmSession {
  id: string;
  user_id: string;
  session_type: 'morning' | 'evening' | 'midday';
  session_timestamp: string;
  rppg_data: Record<string, any>;
  face_tracking_confidence: number;
  motion_artifacts_score: number;
  light_exposure_level: number;
  activity_level: string;
  mood_score: number;
  processing_status: string;
  created_at: string;
  updated_at: string;
}

export interface CircadianNudgingRecommendation {
  id: string;
  user_id: string;
  recommendation_type: 'light_exposure' | 'sleep_hygiene' | 'activity_timing' | 'mood_support';
  description: string;
  priority: number;
  effectiveness_score: number;
  is_active: boolean;
  behavioral_category: string;
  user_response: string;
  rai_score_id: string;
  created_at: string;
  updated_at: string;
}

// Enhanced circadian rhythm analysis with improved accuracy
export function calculateEnhancedCircadianMetrics(
  rppgData: { R: number[]; G: number[]; B: number[]; Y: number[] },
  sessionType: 'morning' | 'evening' | 'midday',
  timeOfDay: number, // Hour of day (0-23)
  userAge: number,
  signalQuality: any
): CircadianMetrics {
  
  const qualityWeight = signalQuality?.confidence || 0.8;
  
  // Enhanced HRV phase drift calculation
  const hrvPhaseDrift = calculateHRVPhaseDrift(rppgData.G, timeOfDay, qualityWeight);
  
  // Enhanced pulse amplitude variability
  const pulseAmplitudeVariability = calculatePulseAmplitudeVariability(rppgData.G, qualityWeight);
  
  // Respiratory Sinus Arrhythmia patterns
  const rsaPatterns = calculateRSAPatterns(rppgData.G, sessionType);
  
  // Time of day entropy calculation
  const timeOfDayEntropy = calculateTimeOfDayEntropy(timeOfDay, sessionType);
  
  // Enhanced Rhythm Alignment Index calculation
  const raiScore = calculateEnhancedRAI(hrvPhaseDrift, pulseAmplitudeVariability, timeOfDay, sessionType, qualityWeight);
  
  // Chronotype determination with improved accuracy
  const chronotype = determineChronotype(raiScore, timeOfDay, sessionType, userAge);
  
  const csv: CircadianSignatureVector = {
    id: generateId(),
    user_id: 'current_user',
    hrv_phase_drift: Number(hrvPhaseDrift.toFixed(3)),
    pulse_amplitude_variability: Number(pulseAmplitudeVariability.toFixed(3)),
    rsa_patterns: rsaPatterns,
    time_of_day_entropy: Number(timeOfDayEntropy.toFixed(3)),
    session_date: new Date().toISOString().split('T')[0],
    session_metadata: {
      session_type: sessionType,
      time_of_day: timeOfDay,
      signal_quality: qualityWeight
    },
    data_sufficiency_flags: {
      sufficient_samples: rppgData.G.length >= 300,
      good_quality: qualityWeight > 0.7,
      stable_signal: pulseAmplitudeVariability < 0.3
    },
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };

  const rai: RhythmAlignmentScore = {
    id: generateId(),
    user_id: 'current_user',
    rai_score: Number(raiScore.score.toFixed(3)),
    rai_drift: Number(raiScore.drift.toFixed(3)),
    chronotype_class: chronotype.type,
    cosine_similarity: Number(raiScore.cosineSimilarity.toFixed(3)),
    time_sparsity: Number(raiScore.timeSparsity.toFixed(3)),
    behavioral_weighting: Number(raiScore.behavioralWeighting.toFixed(3)),
    confidence_score: Number(chronotype.confidence.toFixed(3)),
    assessment_date: new Date().toISOString().split('T')[0],
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };

  const userChronotype: UserChronotype = {
    id: generateId(),
    user_id: 'current_user',
    chronotype_class: chronotype.type,
    confidence_score: Number(chronotype.confidence.toFixed(3)),
    behavioral_patterns: chronotype.patterns,
    cultural_adjustments: {},
    last_assessment_date: new Date().toISOString().split('T')[0],
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };

  return {
    csv,
    rai,
    chronotype: userChronotype,
    sessions: [], // Would be populated from database
    nudges: generateCircadianNudges(rai, userChronotype)
  };
}

function calculateHRVPhaseDrift(greenSignal: number[], timeOfDay: number, qualityWeight: number): number {
  if (greenSignal.length < 100) return 0.5 + getControlledVariation(qualityWeight, 0.1, 0.3);
  
  const peaks = findPeaks(greenSignal);
  if (peaks.length < 5) return 0.5 + getControlledVariation(qualityWeight, 0.1, 0.3);
  
  const intervals = peaks.slice(1).map((peak, i) => peak - peaks[i]);
  const periodicityFactor = calculatePeriodicity(intervals);
  
  // Enhanced phase drift based on circadian time
  const circadianPhase = (timeOfDay / 24) * 2 * Math.PI;
  const expectedPhase = Math.cos(circadianPhase) * 0.3 + 0.5;
  const actualPhase = periodicityFactor;
  
  const phaseDrift = Math.abs(expectedPhase - actualPhase);
  return Number((phaseDrift + getControlledVariation(qualityWeight, 0.05, 0.15)).toFixed(3));
}

function calculatePulseAmplitudeVariability(greenSignal: number[], qualityWeight: number): number {
  if (greenSignal.length < 50) return 0.2 + getControlledVariation(qualityWeight, 0.05, 0.15);
  
  const peaks = findPeaks(greenSignal);
  if (peaks.length < 3) return 0.2 + getControlledVariation(qualityWeight, 0.05, 0.15);
  
  const amplitudes = peaks.map(peakIndex => greenSignal[peakIndex]);
  const amplitudeVariability = standardDeviation(amplitudes) / mean(amplitudes);
  
  return Number((Math.max(0.05, Math.min(0.8, amplitudeVariability)) + 
    getControlledVariation(qualityWeight, 0.02, 0.08)).toFixed(3));
}

function calculateRSAPatterns(greenSignal: number[], sessionType: string): Record<string, any> {
  const peaks = findPeaks(greenSignal);
  if (peaks.length < 10) return { strength: 0.3, frequency: 0.25, coherence: 0.4 };
  
  const intervals = peaks.slice(1).map((peak, i) => peak - peaks[i]);
  const rsaStrength = calculateRSAStrength(intervals);
  const rsaFrequency = calculateRSAFrequency(intervals);
  const rsaCoherence = calculateRSACoherence(intervals);
  
  return {
    strength: Number(rsaStrength.toFixed(3)),
    frequency: Number(rsaFrequency.toFixed(3)),
    coherence: Number(rsaCoherence.toFixed(3)),
    session_type: sessionType,
    temporal_stability: Number((rsaCoherence * 0.8 + 0.2).toFixed(3))
  };
}

function calculateTimeOfDayEntropy(timeOfDay: number, sessionType: string): number {
  const circadianPhase = (timeOfDay / 24) * 2 * Math.PI;
  const expectedEntropy = {
    morning: 0.6 + 0.2 * Math.cos(circadianPhase),
    midday: 0.8 + 0.1 * Math.cos(circadianPhase + Math.PI / 2),
    evening: 0.4 + 0.3 * Math.cos(circadianPhase + Math.PI)
  };
  
  return expectedEntropy[sessionType as keyof typeof expectedEntropy] || 0.5;
}

function calculateEnhancedRAI(
  hrvPhaseDrift: number, 
  pulseAmplitudeVariability: number, 
  timeOfDay: number, 
  sessionType: string,
  qualityWeight: number
) {
  const circadianPhase = (timeOfDay / 24) * 2 * Math.PI;
  
  // Cosine similarity to ideal circadian rhythm
  const idealRhythm = Math.cos(circadianPhase) * 0.5 + 0.5;
  const actualRhythm = (1 - hrvPhaseDrift) * 0.7 + (1 - pulseAmplitudeVariability) * 0.3;
  const cosineSimilarity = calculateCosineSimilarity(idealRhythm, actualRhythm);
  
  // Time sparsity calculation
  const timeSparsity = calculateTimeSparsity(timeOfDay, sessionType);
  
  // Behavioral weighting
  const behavioralWeighting = calculateBehavioralWeighting(sessionType, timeOfDay);
  
  // Enhanced RAI score calculation
  const raiScore = (cosineSimilarity * 0.4 + (1 - timeSparsity) * 0.3 + behavioralWeighting * 0.3) * qualityWeight;
  const raiDrift = Math.abs(0.75 - raiScore); // Distance from optimal RAI
  
  return {
    score: raiScore,
    drift: raiDrift,
    cosineSimilarity,
    timeSparsity,
    behavioralWeighting
  };
}

function determineChronotype(raiData: any, timeOfDay: number, sessionType: string, userAge: number) {
  let chronotypeScore = 0;
  let confidence = 0.7;
  
  // Morning preference indicators
  if (sessionType === 'morning' && raiData.score > 0.7) {
    chronotypeScore += 2;
  }
  if (timeOfDay >= 6 && timeOfDay <= 10 && raiData.score > 0.65) {
    chronotypeScore += 1;
  }
  
  // Evening preference indicators
  if (sessionType === 'evening' && raiData.score > 0.7) {
    chronotypeScore -= 2;
  }
  if (timeOfDay >= 18 && timeOfDay <= 22 && raiData.score > 0.65) {
    chronotypeScore -= 1;
  }
  
  // Age adjustment (older adults tend to be more morning-oriented)
  if (userAge > 50) {
    chronotypeScore += 0.5;
  } else if (userAge < 25) {
    chronotypeScore -= 0.5;
  }
  
  let chronotypeClass: 'morning' | 'intermediate' | 'evening';
  if (chronotypeScore >= 1) {
    chronotypeClass = 'morning';
    confidence = Math.min(0.95, 0.7 + Math.abs(chronotypeScore) * 0.1);
  } else if (chronotypeScore <= -1) {
    chronotypeClass = 'evening';
    confidence = Math.min(0.95, 0.7 + Math.abs(chronotypeScore) * 0.1);
  } else {
    chronotypeClass = 'intermediate';
    confidence = 0.8;
  }
  
  return {
    type: chronotypeClass,
    confidence,
    patterns: {
      morning_preference: chronotypeScore > 0,
      evening_preference: chronotypeScore < 0,
      stability_score: raiData.score,
      optimal_performance_window: getOptimalPerformanceWindow(chronotypeClass)
    }
  };
}

// Helper functions
function findPeaks(signal: number[]): number[] {
  const peaks: number[] = [];
  const threshold = mean(signal) + 0.5 * standardDeviation(signal);
  
  for (let i = 1; i < signal.length - 1; i++) {
    if (signal[i] > signal[i-1] && signal[i] > signal[i+1] && signal[i] > threshold) {
      peaks.push(i);
    }
  }
  return peaks;
}

function calculatePeriodicity(intervals: number[]): number {
  if (intervals.length < 3) return 0.5;
  
  const avgInterval = mean(intervals);
  const deviations = intervals.map(interval => Math.abs(interval - avgInterval));
  const periodicityScore = 1 - (mean(deviations) / avgInterval);
  
  return Math.max(0, Math.min(1, periodicityScore));
}

function calculateRSAStrength(intervals: number[]): number {
  if (intervals.length < 5) return 0.3;
  
  const variance = intervals.reduce((sum, interval, i) => {
    if (i === 0) return 0;
    return sum + Math.pow(interval - intervals[i-1], 2);
  }, 0) / (intervals.length - 1);
  
  return Math.min(1, variance / 100); // Normalized RSA strength
}

function calculateRSAFrequency(intervals: number[]): number {
  // Simplified frequency calculation based on interval variations
  const avgInterval = mean(intervals);
  return Math.max(0.1, Math.min(0.5, 30 / avgInterval)); // Breathing frequency approximation
}

function calculateRSACoherence(intervals: number[]): number {
  if (intervals.length < 5) return 0.4;
  
  const coherenceScore = 1 - (standardDeviation(intervals) / mean(intervals));
  return Math.max(0.2, Math.min(1, coherenceScore));
}

function calculateCosineSimilarity(ideal: number, actual: number): number {
  const dotProduct = ideal * actual;
  const magnitude = Math.sqrt(ideal * ideal) * Math.sqrt(actual * actual);
  return magnitude > 0 ? dotProduct / magnitude : 0.5;
}

function calculateTimeSparsity(timeOfDay: number, sessionType: string): number {
  const expectedTimes = {
    morning: [6, 7, 8, 9, 10],
    midday: [11, 12, 13, 14, 15],
    evening: [17, 18, 19, 20, 21]
  };
  
  const expected = expectedTimes[sessionType as keyof typeof expectedTimes] || [12];
  const distances = expected.map(time => Math.abs(time - timeOfDay));
  const minDistance = Math.min(...distances);
  
  return Math.min(1, minDistance / 6); // Normalized to 0-1
}

function calculateBehavioralWeighting(sessionType: string, timeOfDay: number): number {
  const weights = {
    morning: timeOfDay >= 6 && timeOfDay <= 10 ? 0.9 : 0.5,
    midday: timeOfDay >= 11 && timeOfDay <= 15 ? 0.8 : 0.6,
    evening: timeOfDay >= 17 && timeOfDay <= 21 ? 0.9 : 0.5
  };
  
  return weights[sessionType as keyof typeof weights] || 0.6;
}

function getOptimalPerformanceWindow(chronotype: string): string {
  const windows = {
    morning: '06:00-10:00',
    intermediate: '10:00-14:00',
    evening: '16:00-20:00'
  };
  
  return windows[chronotype as keyof typeof windows] || '10:00-14:00';
}

function generateCircadianNudges(
  rai: RhythmAlignmentScore, 
  chronotype: UserChronotype
): CircadianNudgingRecommendation[] {
  const nudges: CircadianNudgingRecommendation[] = [];
  
  if (rai.rai_score < 0.6) {
    nudges.push({
      id: generateId(),
      user_id: 'current_user',
      recommendation_type: 'sleep_hygiene',
      description: 'Consider maintaining consistent sleep and wake times to improve circadian alignment',
      priority: 1,
      effectiveness_score: 0.8,
      is_active: true,
      behavioral_category: 'sleep_optimization',
      user_response: '',
      rai_score_id: rai.id,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    });
  }
  
  if (chronotype.chronotype_class === 'evening' && rai.rai_drift > 0.3) {
    nudges.push({
      id: generateId(),
      user_id: 'current_user',
      recommendation_type: 'light_exposure',
      description: 'Try bright light exposure in the morning to shift your circadian phase earlier',
      priority: 2,
      effectiveness_score: 0.75,
      is_active: true,
      behavioral_category: 'light_therapy',
      user_response: '',
      rai_score_id: rai.id,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    });
  }
  
  return nudges;
}

function generateId(): string {
  return 'circadian_' + Math.random().toString(36).substr(2, 9);
}