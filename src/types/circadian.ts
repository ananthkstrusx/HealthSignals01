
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

export interface CircadianMetrics {
  csv: CircadianSignatureVector | null;
  rai: RhythmAlignmentScore | null;
  chronotype: UserChronotype | null;
  sessions: CircadianRhythmSession[];
  nudges: CircadianNudgingRecommendation[];
}

// ═══════════════════════════════════════════════════════════════════════════════
// 🌙 CIRCADIAN INTELLIGENCE — 7 Authoritative Parameters
// ═══════════════════════════════════════════════════════════════════════════════

/** NRS - Nighttime Recovery Score */
export interface NighttimeRecoveryScore {
  status: 'Complete' | 'Partial' | 'Incomplete' | 'Non-dipping' | 'Insufficient Data';
  recoveryCompletenessInternal: number; // Internal only (0-1)
  dippingDetected: boolean;
  confidence: number;
}

/** NDA - Non-Dipping Awareness */
export interface NonDippingAwareness {
  status: 'Dipping' | 'Non-Dipping' | 'Insufficient Data';
  dippingRatioInternal: number; // Internal only
  confidence: number;
}

/** CRC - Circadian Rhythm Consistency */
export interface CircadianRhythmConsistency {
  status: 'Stable' | 'Moderate' | 'Variable' | 'Insufficient Data';
  entropyInternal: number; // Internal only (0-0.6)
  confidence: number;
}

/** CDS - Circadian Disruption Score (NEW) */
export interface CircadianDisruptionScore {
  status: 'Aligned' | 'Mild Drift' | 'Disrupted' | 'Insufficient Data';
  phaseDriftDaysInternal: number; // Internal only
  confidence: number;
}

/** CRT - Circadian Recovery Timing (NEW) */
export interface CircadianRecoveryTiming {
  status: 'Early' | 'Normal' | 'Delayed' | 'Variable' | 'Insufficient Data';
  typicalOnsetHourInternal: number; // Internal only (e.g., 21.5 = 9:30 PM)
  confidence: number;
}

/** CAR - Circadian Amplitude Ratio (REWORKED for 24h peak-trough) */
export interface CircadianAmplitudeRatio {
  status: 'Strong' | 'Moderate' | 'Flattened' | 'Insufficient Data';
  hrAmplitudeRatioInternal: number; // Internal only
  bpAmplitudeRatioInternal: number; // Internal only
  confidence: number;
}

/** CBI - Circadian Balance Index (COMPOSITE) */
export interface CircadianBalanceIndex {
  status: 'Optimal' | 'Balanced' | 'Moderate' | 'Impaired' | 'Insufficient Data';
  componentWeights: {
    nrs: number;
    nda: number;
    cds: number;
    crc: number;
    car: number;
  };
  confidence: number;
}

/** Data quality tracking for Circadian Intelligence */
export interface CircadianDataQuality {
  totalSessions: number;
  daysWithData: number;
  amSessionCount: number;
  pmSessionCount: number;
  hasMinimumData: boolean; // ≥5 sessions, ≥3 days, AM/PM mix
}

/** Complete Circadian Intelligence Metrics */
export interface CircadianIntelligenceMetrics {
  // Recovery & Dipping
  nrs: NighttimeRecoveryScore;
  nda: NonDippingAwareness;
  
  // Rhythm Patterns
  crc: CircadianRhythmConsistency;
  cds: CircadianDisruptionScore;
  crt: CircadianRecoveryTiming;
  car: CircadianAmplitudeRatio;
  
  // Composite
  cbi: CircadianBalanceIndex;
  
  // Metadata
  dataQuality: CircadianDataQuality;
  lastUpdated: string;
}
