/**
 * PhysioTrace™ Advanced Services
 * 
 * 7 computation services: TCE, PMD, ACI, CLT, RTE, Trajectory Modes, Population Fields.
 * All non-diagnostic, trajectory-first. Zero clinical language.
 */

import { PTIState } from './ptiReasoningEngine';
import { sanitizeNarrative } from './ptiLanguageGuardrails';

// === Trajectory Confidence Envelope (TCE) ===

export type TCEState = 'Wide' | 'Narrowing' | 'Constrained';

export interface TCEResult {
  state: TCEState;
  narrative: string;
}

export function computeTCE(ptiState: PTIState, scanCount: number): TCEResult {
  let state: TCEState;
  
  if (scanCount < 5 || ptiState.velocity === 'slow') {
    state = 'Wide';
  } else if (
    ptiState.direction === 'drifting' &&
    ptiState.velocity === 'accelerating' &&
    ptiState.reversibility === 'closing'
  ) {
    state = 'Constrained';
  } else if (scanCount >= 10 && ptiState.direction !== 'stabilizing') {
    state = 'Narrowing';
  } else if (ptiState.compensation === 'failing') {
    state = 'Constrained';
  } else {
    state = scanCount >= 8 ? 'Narrowing' : 'Wide';
  }

  const narratives: Record<TCEState, string> = {
    Wide: 'The trajectory remains exploratory with multiple viable paths.',
    Narrowing: 'The system is forming directional commitment. Fewer alternative paths remain.',
    Constrained: 'The system is converging toward a constrained direction with limited alternatives.',
  };

  return { state, narrative: sanitizeNarrative(narratives[state]) };
}

// === Physiological Memory Depth (PMD) ===

export type PMDState = 'Shallow' | 'Moderate' | 'Deep';

export interface PMDResult {
  state: PMDState;
  narrative: string;
}

export function computePMD(ptiState: PTIState): PMDResult {
  let state: PMDState;

  if (ptiState.reserveState === 'adequate' && ptiState.adaptationEffort === 'low') {
    state = 'Shallow';
  } else if (ptiState.reserveState === 'depleting' || ptiState.compensation === 'failing') {
    state = 'Deep';
  } else {
    state = 'Moderate';
  }

  const narratives: Record<PMDState, string> = {
    Shallow: 'Recent load has been absorbed efficiently. The system shows minimal accumulated influence.',
    Moderate: 'The system is responding to stress patterns that extend beyond the immediate period. Recovery is ongoing but incomplete.',
    Deep: 'Recent recovery has not yet offset accumulated load. The system carries influence from sustained prior demands.',
  };

  return { state, narrative: sanitizeNarrative(narratives[state]) };
}

// === Adaptive Cost Index (ACI) ===

export type ACIState = 'Low Adaptive Cost' | 'Rising Adaptive Cost' | 'High Adaptive Cost';

export interface ACIResult {
  state: ACIState;
  narrative: string;
}

export function computeACI(ptiState: PTIState): ACIResult {
  let state: ACIState;

  if (ptiState.adaptationEffort === 'low' && ptiState.compensation === 'stable') {
    state = 'Low Adaptive Cost';
  } else if (ptiState.adaptationEffort === 'high' || ptiState.compensation === 'failing') {
    state = 'High Adaptive Cost';
  } else {
    state = 'Rising Adaptive Cost';
  }

  const narratives: Record<ACIState, string> = {
    'Low Adaptive Cost': 'Adaptation remains efficient and low-effort. The system maintains stability with minimal resource expenditure.',
    'Rising Adaptive Cost': 'Stability is being maintained with increasing physiological cost. The system is compensating but effort is rising.',
    'High Adaptive Cost': 'The system is committing significant resources to maintain current function. Sustained high adaptive cost may narrow future options.',
  };

  return { state, narrative: sanitizeNarrative(narratives[state]) };
}

// === Cross-System Load Translation (CLT) ===

export interface CLTVector {
  fromDomain: string;
  toDomain: string;
  intensity: 'low' | 'moderate' | 'high';
  narrative: string;
}

export interface CLTResult {
  vectors: CLTVector[];
  summary: string;
}

export function computeCLT(ptiState: PTIState): CLTResult {
  const vectors: CLTVector[] = [];

  if (ptiState.compensation === 'strained' || ptiState.compensation === 'failing') {
    vectors.push({
      fromDomain: 'Recovery',
      toDomain: 'Autonomic Regulation',
      intensity: ptiState.compensation === 'failing' ? 'high' : 'moderate',
      narrative: 'Recovery limitation is increasing compensation demand in autonomic regulation.',
    });
  }

  if (ptiState.reserveState === 'depleting' && ptiState.velocity !== 'slow') {
    vectors.push({
      fromDomain: 'Reserve Capacity',
      toDomain: 'Adaptive Systems',
      intensity: 'high',
      narrative: 'Depleting reserves are shifting load toward adaptive systems.',
    });
  }

  if (ptiState.adaptationEffort === 'high') {
    vectors.push({
      fromDomain: 'Sustained Load',
      toDomain: 'Circadian Balance',
      intensity: 'moderate',
      narrative: 'Sustained adaptive effort appears to be influencing circadian balance.',
    });
  }

  const summary = vectors.length === 0
    ? 'No significant load redistribution patterns are currently surfacing.'
    : `${vectors.length} load translation vector${vectors.length > 1 ? 's' : ''} detected across physiological domains.`;

  return { vectors: vectors.map(v => ({ ...v, narrative: sanitizeNarrative(v.narrative) })), summary: sanitizeNarrative(summary) };
}

// === Reversibility Threshold Events (RTE) ===

export type RTESeverity = 'minor' | 'moderate' | 'significant';

export interface RTEEvent {
  description: string;
  severity: RTESeverity;
  timestamp: Date;
}

export interface RTEResult {
  events: RTEEvent[];
  summary: string;
}

export function computeRTE(ptiState: PTIState): RTEResult {
  const events: RTEEvent[] = [];
  const now = new Date();

  if (ptiState.reversibility === 'closing') {
    events.push({
      description: 'A sustained pattern has reduced the system\'s reversibility window.',
      severity: 'significant',
      timestamp: now,
    });
  }

  if (ptiState.compensation === 'failing') {
    events.push({
      description: 'Repeated compensation patterns are narrowing available recovery options.',
      severity: 'moderate',
      timestamp: now,
    });
  }

  if (ptiState.reserveState === 'depleting' && ptiState.adaptationEffort === 'high') {
    events.push({
      description: 'Declining reserve responsiveness combined with high adaptive cost.',
      severity: 'moderate',
      timestamp: now,
    });
  }

  if (ptiState.reversibility === 'narrowing') {
    events.push({
      description: 'Recovery options remain available but are narrowing.',
      severity: 'minor',
      timestamp: now,
    });
  }

  const summary = events.length === 0
    ? 'No threshold events have been surfaced. The reversibility window remains open.'
    : `${events.length} threshold event${events.length > 1 ? 's' : ''} surfaced. These are informational, not alerts.`;

  return { events: events.map(e => ({ ...e, description: sanitizeNarrative(e.description) })), summary: sanitizeNarrative(summary) };
}

// === Trajectory Mode States ===

export type TrajectoryMode = 'Exploratory' | 'Compensatory' | 'Committed' | 'Constrained';

export interface TrajectoryModeResult {
  mode: TrajectoryMode;
  narrative: string;
}

export function computeTrajectoryMode(ptiState: PTIState): TrajectoryModeResult {
  let mode: TrajectoryMode;

  if (ptiState.direction === 'stabilizing' && ptiState.compensation === 'stable' && ptiState.reserveState === 'adequate') {
    mode = 'Exploratory';
  } else if (ptiState.compensation === 'strained' || ptiState.adaptationEffort === 'moderate') {
    mode = 'Compensatory';
  } else if (ptiState.direction === 'improving' && ptiState.velocity !== 'slow') {
    mode = 'Committed';
  } else if (ptiState.compensation === 'failing' || ptiState.reversibility === 'closing') {
    mode = 'Constrained';
  } else if (ptiState.direction === 'drifting' && ptiState.velocity === 'accelerating') {
    mode = 'Constrained';
  } else {
    mode = 'Exploratory';
  }

  const narratives: Record<TrajectoryMode, string> = {
    Exploratory: 'The system is in an open state with multiple viable directions. No strong commitment has formed.',
    Compensatory: 'Compensatory mode indicates the system is maintaining stability with increased effort. Trajectory remains flexible.',
    Committed: 'The system shows strong directional commitment. Current trajectory is well-established and momentum is building.',
    Constrained: 'The system has entered a constrained state. Available paths are limited and adaptive resources are concentrated.',
  };

  return { mode, narrative: sanitizeNarrative(narratives[mode]) };
}

// === Population Trajectory Fields ===

export interface PopulationFieldResult {
  cohortNarrative: string;
  systemReadiness: 'High Readiness' | 'Moderate Readiness' | 'Low Readiness';
  aggregationNote: string;
}

export function computePopulationField(ptiState: PTIState): PopulationFieldResult {
  let systemReadiness: PopulationFieldResult['systemReadiness'];

  if (ptiState.reserveState === 'adequate' && ptiState.compensation === 'stable') {
    systemReadiness = 'High Readiness';
  } else if (ptiState.reserveState === 'depleting' || ptiState.compensation === 'failing') {
    systemReadiness = 'Low Readiness';
  } else {
    systemReadiness = 'Moderate Readiness';
  }

  const readinessNarratives: Record<typeof systemReadiness, string> = {
    'High Readiness': 'This cohort maintains strong reserve capacity and stable adaptation patterns.',
    'Moderate Readiness': 'System-wide recovery capacity shows moderate strain. Reserve utilization is elevated.',
    'Low Readiness': 'This cohort shows accelerating reserve depletion. System-wide recovery capacity is narrowing.',
  };

  return {
    cohortNarrative: sanitizeNarrative(readinessNarratives[systemReadiness]),
    systemReadiness,
    aggregationNote: 'Population data is anonymized. No vitals, identifiers, or individual trajectories are included.',
  };
}
