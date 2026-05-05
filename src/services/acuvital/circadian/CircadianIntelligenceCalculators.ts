/**
 * Circadian Intelligence Calculators
 * 
 * Authoritative 7-parameter calculation engine for AcuVital One
 * 
 * DESIGN PRINCIPLES:
 * - All parameters derive from HR/BP rhythms (NOT sleep architecture)
 * - No melatonin/cortisol inference
 * - Labels only (no numeric values to UI)
 * - Minimum 5 sessions across 3+ days required
 * - "AI Estimate – Not for Diagnostics" disclaimer required
 */

import type {
  CircadianRhythmSession,
  CircadianIntelligenceMetrics,
  NighttimeRecoveryScore,
  NonDippingAwareness,
  CircadianRhythmConsistency,
  CircadianDisruptionScore,
  CircadianRecoveryTiming,
  CircadianAmplitudeRatio,
  CircadianBalanceIndex,
  CircadianDataQuality,
} from '@/types/circadian';

// ═══════════════════════════════════════════════════════════════════════════════
// DATA SUFFICIENCY GATES
// ═══════════════════════════════════════════════════════════════════════════════

const MINIMUM_SESSIONS = 5;
const MINIMUM_DAYS = 3;
const MINIMUM_AM_SESSIONS = 2;
const MINIMUM_PM_SESSIONS = 2;

/**
 * Calculate data quality metrics
 */
export function calculateDataQuality(sessions: CircadianRhythmSession[]): CircadianDataQuality {
  if (!sessions || sessions.length === 0) {
    return {
      totalSessions: 0,
      daysWithData: 0,
      amSessionCount: 0,
      pmSessionCount: 0,
      hasMinimumData: false,
    };
  }

  const uniqueDays = new Set<string>();
  let amCount = 0;
  let pmCount = 0;

  sessions.forEach((session) => {
    const timestamp = new Date(session.session_timestamp || session.created_at);
    const dateKey = timestamp.toISOString().split('T')[0];
    uniqueDays.add(dateKey);

    const hour = timestamp.getHours();
    if (hour >= 6 && hour < 12) {
      amCount++;
    } else if (hour >= 18 || hour < 6) {
      pmCount++;
    }
  });

  const hasMinimumData =
    sessions.length >= MINIMUM_SESSIONS &&
    uniqueDays.size >= MINIMUM_DAYS &&
    amCount >= MINIMUM_AM_SESSIONS &&
    pmCount >= MINIMUM_PM_SESSIONS;

  return {
    totalSessions: sessions.length,
    daysWithData: uniqueDays.size,
    amSessionCount: amCount,
    pmSessionCount: pmCount,
    hasMinimumData,
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// NRS - Nighttime Recovery Score
// ═══════════════════════════════════════════════════════════════════════════════

export function calculateNRS(sessions: CircadianRhythmSession[]): NighttimeRecoveryScore {
  const dataQuality = calculateDataQuality(sessions);

  if (!dataQuality.hasMinimumData) {
    return {
      status: 'Insufficient Data',
      recoveryCompletenessInternal: 0,
      dippingDetected: false,
      confidence: 0,
    };
  }

  // Get AM and PM sessions for comparison
  const amSessions = sessions.filter((s) => {
    const hour = new Date(s.session_timestamp || s.created_at).getHours();
    return hour >= 6 && hour < 12;
  });

  const pmSessions = sessions.filter((s) => {
    const hour = new Date(s.session_timestamp || s.created_at).getHours();
    return hour >= 18 || hour < 6;
  });

  // Calculate average HR from rppg_data
  const getAvgHR = (sess: CircadianRhythmSession[]): number => {
    const hrs = sess
      .map((s) => {
        const data = s.rppg_data as Record<string, any>;
        return data?.heart_rate || data?.hr || 0;
      })
      .filter((hr) => hr > 0);
    return hrs.length > 0 ? hrs.reduce((a, b) => a + b, 0) / hrs.length : 0;
  };

  const amAvgHR = getAvgHR(amSessions);
  const pmAvgHR = getAvgHR(pmSessions);

  // Recovery = AM HR should be lower than PM HR (nocturnal dipping)
  const recoveryRatio = pmAvgHR > 0 ? (pmAvgHR - amAvgHR) / pmAvgHR : 0;
  const recoveryScore = Math.max(0, Math.min(1, 0.5 + recoveryRatio * 2));

  const dippingDetected = recoveryRatio > 0.05; // >5% dip indicates healthy dipping

  // Determine status label
  let status: NighttimeRecoveryScore['status'] = 'Insufficient Data';
  if (!dippingDetected && recoveryScore < 0.4) {
    status = 'Non-dipping';
  } else if (recoveryScore >= 0.75) {
    status = 'Complete';
  } else if (recoveryScore >= 0.45) {
    status = 'Partial';
  } else {
    status = 'Incomplete';
  }

  return {
    status,
    recoveryCompletenessInternal: recoveryScore,
    dippingDetected,
    confidence: Math.min(0.9, 0.5 + dataQuality.totalSessions * 0.04),
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// NDA - Non-Dipping Awareness
// ═══════════════════════════════════════════════════════════════════════════════

export function calculateNDA(nrs: NighttimeRecoveryScore): NonDippingAwareness {
  if (nrs.status === 'Insufficient Data') {
    return {
      status: 'Insufficient Data',
      dippingRatioInternal: 0,
      confidence: 0,
    };
  }

  return {
    status: nrs.dippingDetected ? 'Dipping' : 'Non-Dipping',
    dippingRatioInternal: nrs.recoveryCompletenessInternal,
    confidence: nrs.confidence,
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// CRC - Circadian Rhythm Consistency
// ═══════════════════════════════════════════════════════════════════════════════

export function calculateCRC(sessions: CircadianRhythmSession[]): CircadianRhythmConsistency {
  const dataQuality = calculateDataQuality(sessions);

  if (!dataQuality.hasMinimumData) {
    return {
      status: 'Insufficient Data',
      entropyInternal: 0.5,
      confidence: 0,
    };
  }

  // Calculate time-of-day entropy (Shannon entropy of session hours)
  const hourCounts: Record<number, number> = {};
  sessions.forEach((s) => {
    const hour = new Date(s.session_timestamp || s.created_at).getHours();
    hourCounts[hour] = (hourCounts[hour] || 0) + 1;
  });

  const total = Object.values(hourCounts).reduce((a, b) => a + b, 0);
  let entropy = 0;
  Object.values(hourCounts).forEach((count) => {
    const p = count / total;
    if (p > 0) entropy -= p * Math.log2(p);
  });

  // Normalize to 0-0.6 range (24 hours = max ~4.58 bits)
  const normalizedEntropy = Math.min(0.6, (entropy / 4.58) * 0.6);

  // Low entropy = high consistency (scans at similar times)
  let status: CircadianRhythmConsistency['status'] = 'Variable';
  if (normalizedEntropy < 0.2) {
    status = 'Stable';
  } else if (normalizedEntropy < 0.4) {
    status = 'Moderate';
  }

  return {
    status,
    entropyInternal: normalizedEntropy,
    confidence: Math.min(0.9, 0.5 + dataQuality.totalSessions * 0.04),
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// CDS - Circadian Disruption Score (NEW)
// ═══════════════════════════════════════════════════════════════════════════════

export function calculateCDS(sessions: CircadianRhythmSession[]): CircadianDisruptionScore {
  const dataQuality = calculateDataQuality(sessions);

  if (!dataQuality.hasMinimumData) {
    return {
      status: 'Insufficient Data',
      phaseDriftDaysInternal: 0,
      confidence: 0,
    };
  }

  // Group sessions by day and calculate average timing per day
  const dayTimings: Record<string, number[]> = {};
  sessions.forEach((s) => {
    const timestamp = new Date(s.session_timestamp || s.created_at);
    const dateKey = timestamp.toISOString().split('T')[0];
    const hour = timestamp.getHours() + timestamp.getMinutes() / 60;
    if (!dayTimings[dateKey]) dayTimings[dateKey] = [];
    dayTimings[dateKey].push(hour);
  });

  // Calculate average session hour per day
  const dailyAverages = Object.values(dayTimings).map(
    (hours) => hours.reduce((a, b) => a + b, 0) / hours.length
  );

  if (dailyAverages.length < 2) {
    return {
      status: 'Insufficient Data',
      phaseDriftDaysInternal: 0,
      confidence: 0,
    };
  }

  // Calculate day-to-day phase drift (variance in timing)
  const avgTiming = dailyAverages.reduce((a, b) => a + b, 0) / dailyAverages.length;
  const variance = dailyAverages.reduce((sum, t) => sum + Math.pow(t - avgTiming, 2), 0) / dailyAverages.length;
  const driftScore = Math.sqrt(variance); // Hours of drift

  // Classify disruption level
  let status: CircadianDisruptionScore['status'] = 'Aligned';
  if (driftScore > 3) {
    status = 'Disrupted';
  } else if (driftScore > 1.5) {
    status = 'Mild Drift';
  }

  return {
    status,
    phaseDriftDaysInternal: driftScore,
    confidence: Math.min(0.9, 0.5 + dataQuality.daysWithData * 0.1),
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// CRT - Circadian Recovery Timing (NEW)
// ═══════════════════════════════════════════════════════════════════════════════

export function calculateCRT(sessions: CircadianRhythmSession[]): CircadianRecoveryTiming {
  const dataQuality = calculateDataQuality(sessions);

  if (!dataQuality.hasMinimumData) {
    return {
      status: 'Insufficient Data',
      typicalOnsetHourInternal: 0,
      confidence: 0,
    };
  }

  // Filter evening sessions (17:00-21:00) to detect recovery onset
  const eveningSessions = sessions.filter((s) => {
    const hour = new Date(s.session_timestamp || s.created_at).getHours();
    return hour >= 17 && hour <= 23;
  });

  if (eveningSessions.length < 2) {
    return {
      status: 'Insufficient Data',
      typicalOnsetHourInternal: 0,
      confidence: 0.3,
    };
  }

  // Calculate average evening session timing
  const eveningHours = eveningSessions.map((s) => {
    const timestamp = new Date(s.session_timestamp || s.created_at);
    return timestamp.getHours() + timestamp.getMinutes() / 60;
  });

  const avgOnsetHour = eveningHours.reduce((a, b) => a + b, 0) / eveningHours.length;
  const variance = eveningHours.reduce((sum, h) => sum + Math.pow(h - avgOnsetHour, 2), 0) / eveningHours.length;

  // High variance = variable timing
  if (Math.sqrt(variance) > 2) {
    return {
      status: 'Variable',
      typicalOnsetHourInternal: avgOnsetHour,
      confidence: 0.4,
    };
  }

  // Classify recovery timing
  let status: CircadianRecoveryTiming['status'] = 'Normal';
  if (avgOnsetHour < 19) {
    status = 'Early';
  } else if (avgOnsetHour > 22) {
    status = 'Delayed';
  }

  return {
    status,
    typicalOnsetHourInternal: avgOnsetHour,
    confidence: Math.min(0.85, 0.5 + eveningSessions.length * 0.05),
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// CAR - Circadian Amplitude Ratio (REWORKED for 24h peak-trough)
// ═══════════════════════════════════════════════════════════════════════════════

export function calculateCAR(sessions: CircadianRhythmSession[]): CircadianAmplitudeRatio {
  const dataQuality = calculateDataQuality(sessions);

  if (!dataQuality.hasMinimumData) {
    return {
      status: 'Insufficient Data',
      hrAmplitudeRatioInternal: 0,
      bpAmplitudeRatioInternal: 0,
      confidence: 0,
    };
  }

  // Group by AM (6-12) and PM (18-24)
  const amSessions = sessions.filter((s) => {
    const hour = new Date(s.session_timestamp || s.created_at).getHours();
    return hour >= 6 && hour < 12;
  });

  const pmSessions = sessions.filter((s) => {
    const hour = new Date(s.session_timestamp || s.created_at).getHours();
    return hour >= 18 || hour < 6;
  });

  if (amSessions.length < 2 || pmSessions.length < 2) {
    return {
      status: 'Insufficient Data',
      hrAmplitudeRatioInternal: 0,
      bpAmplitudeRatioInternal: 0,
      confidence: 0.3,
    };
  }

  // Extract HR values
  const getHR = (s: CircadianRhythmSession): number => {
    const data = s.rppg_data as Record<string, any>;
    return data?.heart_rate || data?.hr || 0;
  };

  const amHRs = amSessions.map(getHR).filter((hr) => hr > 0);
  const pmHRs = pmSessions.map(getHR).filter((hr) => hr > 0);

  if (amHRs.length < 2 || pmHRs.length < 2) {
    return {
      status: 'Insufficient Data',
      hrAmplitudeRatioInternal: 0,
      bpAmplitudeRatioInternal: 0,
      confidence: 0.3,
    };
  }

  // Calculate peak-trough amplitude
  const amMax = Math.max(...amHRs);
  const pmMin = Math.min(...pmHRs);
  const avgHR = [...amHRs, ...pmHRs].reduce((a, b) => a + b, 0) / (amHRs.length + pmHRs.length);

  // HR amplitude ratio: (daytime max - nighttime min) / avgHR
  const hrAmplitudeRatio = avgHR > 0 ? (amMax - pmMin) / avgHR : 0;

  // BP amplitude estimation (simplified - use HR as proxy)
  const bpAmplitudeRatio = hrAmplitudeRatio * 0.8; // Approximate BP follows HR pattern

  // Classify amplitude
  let status: CircadianAmplitudeRatio['status'] = 'Moderate';
  if (hrAmplitudeRatio > 0.15) {
    status = 'Strong';
  } else if (hrAmplitudeRatio < 0.05) {
    status = 'Flattened';
  }

  return {
    status,
    hrAmplitudeRatioInternal: hrAmplitudeRatio,
    bpAmplitudeRatioInternal: bpAmplitudeRatio,
    confidence: Math.min(0.85, 0.5 + dataQuality.totalSessions * 0.03),
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// CBI - Circadian Balance Index (COMPOSITE)
// ═══════════════════════════════════════════════════════════════════════════════

const CBI_WEIGHTS = {
  nrs: 0.25,
  nda: 0.15,
  cds: 0.20,
  crc: 0.20,
  car: 0.20,
};

function getStatusScore(status: string): number {
  const scores: Record<string, number> = {
    // NRS
    Complete: 1.0,
    Partial: 0.6,
    Incomplete: 0.3,
    'Non-dipping': 0.2,
    // NDA
    Dipping: 1.0,
    'Non-Dipping': 0.3,
    // CRC
    Stable: 1.0,
    Moderate: 0.6,
    Variable: 0.3,
    // CDS
    Aligned: 1.0,
    'Mild Drift': 0.5,
    Disrupted: 0.2,
    // CRT
    Normal: 1.0,
    Early: 0.7,
    Delayed: 0.5,
    // CAR
    Strong: 1.0,
    Flattened: 0.3,
    // Default
    'Insufficient Data': 0,
  };
  return scores[status] ?? 0.5;
}

export function calculateCBI(
  nrs: NighttimeRecoveryScore,
  nda: NonDippingAwareness,
  cds: CircadianDisruptionScore,
  crc: CircadianRhythmConsistency,
  car: CircadianAmplitudeRatio
): CircadianBalanceIndex {
  // Check if we have enough data
  const insufficientCount = [nrs, nda, cds, crc, car].filter(
    (m) => m.status === 'Insufficient Data'
  ).length;

  if (insufficientCount >= 3) {
    return {
      status: 'Insufficient Data',
      componentWeights: CBI_WEIGHTS,
      confidence: 0,
    };
  }

  // Calculate weighted composite score
  const nrsScore = getStatusScore(nrs.status) * CBI_WEIGHTS.nrs;
  const ndaScore = getStatusScore(nda.status) * CBI_WEIGHTS.nda;
  const cdsScore = getStatusScore(cds.status) * CBI_WEIGHTS.cds;
  const crcScore = getStatusScore(crc.status) * CBI_WEIGHTS.crc;
  const carScore = getStatusScore(car.status) * CBI_WEIGHTS.car;

  const totalScore = nrsScore + ndaScore + cdsScore + crcScore + carScore;

  // Determine status label
  let status: CircadianBalanceIndex['status'] = 'Moderate';
  if (totalScore >= 0.85) {
    status = 'Optimal';
  } else if (totalScore >= 0.65) {
    status = 'Balanced';
  } else if (totalScore < 0.35) {
    status = 'Impaired';
  }

  // Average confidence from components
  const avgConfidence =
    (nrs.confidence + nda.confidence + cds.confidence + crc.confidence + car.confidence) / 5;

  return {
    status,
    componentWeights: CBI_WEIGHTS,
    confidence: avgConfidence,
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// MASTER CALCULATOR
// ═══════════════════════════════════════════════════════════════════════════════

export function calculateCircadianIntelligence(
  sessions: CircadianRhythmSession[]
): CircadianIntelligenceMetrics {
  const dataQuality = calculateDataQuality(sessions);

  // Calculate all parameters
  const nrs = calculateNRS(sessions);
  const nda = calculateNDA(nrs);
  const crc = calculateCRC(sessions);
  const cds = calculateCDS(sessions);
  const crt = calculateCRT(sessions);
  const car = calculateCAR(sessions);
  const cbi = calculateCBI(nrs, nda, cds, crc, car);

  return {
    nrs,
    nda,
    crc,
    cds,
    crt,
    car,
    cbi,
    dataQuality,
    lastUpdated: new Date().toISOString(),
  };
}
