/**
 * Intent Drift Index™ (IDI)
 * 
 * Composite signal representing direction + velocity of physiological commitment
 * toward a constrained or adaptive future.
 * 
 * IDI is NEVER shown as a number or percentage.
 */

import { PTIState } from './ptiReasoningEngine';

export type IDIState = 'Stable' | 'Mild Drift' | 'Accelerating Drift' | 'Constrained Drift';

export interface IDIResult {
  state: IDIState;
  narrative: string;
  timeContext: string;
  adaptationContext: string;
  reserveContext: string;
}

export function computeIDI(ptiState: PTIState): IDIResult {
  let state: IDIState;

  if (ptiState.direction === 'stabilizing' && ptiState.reserveState === 'adequate') {
    state = 'Stable';
  } else if (ptiState.direction === 'drifting' && ptiState.velocity === 'accelerating') {
    if (ptiState.reserveState === 'depleting') {
      state = 'Constrained Drift';
    } else {
      state = 'Accelerating Drift';
    }
  } else if (ptiState.direction === 'drifting' || ptiState.compensation === 'strained') {
    state = 'Mild Drift';
  } else {
    state = 'Stable';
  }

  return {
    state,
    narrative: getIDINarrative(state),
    timeContext: getTimeContext(state),
    adaptationContext: getAdaptationContext(ptiState),
    reserveContext: getReserveContext(ptiState),
  };
}

export function getIDINarrative(state: IDIState): string {
  switch (state) {
    case 'Stable':
      return 'The system maintains directional stability. Adaptation effort is balanced with available reserves.';
    case 'Mild Drift':
      return 'The system shows mild directional drift. Adaptation is occurring but requires modest additional effort.';
    case 'Accelerating Drift':
      return 'The system shows accelerating drift, indicating increased effort to maintain stability. The trajectory may benefit from load adjustment.';
    case 'Constrained Drift':
      return 'The system shows constrained drift with reserve commitment. Physiological resources are being allocated at an elevated rate to sustain current function.';
  }
}

function getTimeContext(state: IDIState): string {
  switch (state) {
    case 'Stable':
      return 'This pattern has been consistent over recent observations.';
    case 'Mild Drift':
      return 'This shift has emerged over the most recent observation window.';
    case 'Accelerating Drift':
      return 'The rate of change has increased across successive observation periods.';
    case 'Constrained Drift':
      return 'Reserve commitment has persisted across multiple observation cycles.';
  }
}

function getAdaptationContext(ptiState: PTIState): string {
  switch (ptiState.adaptationEffort) {
    case 'low':
      return 'The system is adapting with minimal effort.';
    case 'moderate':
      return 'The system is adapting with moderate effort expenditure.';
    case 'high':
      return 'The system is adapting with significant effort, drawing on deeper reserves.';
  }
}

function getReserveContext(ptiState: PTIState): string {
  switch (ptiState.reserveState) {
    case 'adequate':
      return 'Physiological reserves remain sufficient for sustained adaptation.';
    case 'strained':
      return 'Reserves are being drawn upon. The balance between load and recovery is tightening.';
    case 'depleting':
      return 'Reserves are being used faster than replenished. This trajectory often stabilizes when recovery exceeds load.';
  }
}
