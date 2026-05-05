/**
 * Multi-Trajectory Simulation Service
 * 
 * Simulates multiple possible physiological paths based on current trends.
 * These are "possible physiological paths" — never "predictions."
 */

import { PTIState, PTIReversibility } from './ptiReasoningEngine';

export interface TrajectoryPath {
  id: 'continuation' | 'adaptive' | 'constrained';
  label: string;
  direction: 'forward' | 'upward' | 'downward';
  timeHorizon: 'near-term' | 'mid-term';
  reversibility: PTIReversibility;
  narrative: string;
  icon: 'arrow-right' | 'arrow-up-right' | 'arrow-down-right';
  color: 'amber' | 'green' | 'red-orange';
}

export function simulateTrajectories(ptiState: PTIState): TrajectoryPath[] {
  return [
    buildContinuationPath(ptiState),
    buildAdaptivePath(ptiState),
    buildConstrainedPath(ptiState),
  ];
}

function buildContinuationPath(ptiState: PTIState): TrajectoryPath {
  const isFavorable = ptiState.direction === 'improving' || 
    (ptiState.direction === 'stabilizing' && ptiState.reserveState === 'adequate');

  return {
    id: 'continuation',
    label: 'Continuation Path',
    direction: 'forward',
    timeHorizon: 'near-term',
    reversibility: ptiState.reversibility,
    narrative: isFavorable
      ? 'If current conditions persist, the system maintains its present trajectory with stable adaptation effort.'
      : 'If current conditions persist, the system trends toward increased adaptation effort over the coming period.',
    icon: 'arrow-right',
    color: 'amber',
  };
}

function buildAdaptivePath(ptiState: PTIState): TrajectoryPath {
  return {
    id: 'adaptive',
    label: 'Adaptive Path',
    direction: 'upward',
    timeHorizon: ptiState.velocity === 'accelerating' ? 'mid-term' : 'near-term',
    reversibility: 'open',
    narrative: ptiState.reserveState === 'depleting'
      ? 'With successful load reduction and recovery optimization, the system can redirect toward reserve replenishment.'
      : 'With sustained favorable conditions, the system can strengthen its adaptive capacity and widen the reversibility window.',
    icon: 'arrow-up-right',
    color: 'green',
  };
}

function buildConstrainedPath(ptiState: PTIState): TrajectoryPath {
  const isAlreadyConstrained = ptiState.compensation === 'failing' || ptiState.reserveState === 'depleting';

  return {
    id: 'constrained',
    label: 'Constrained Path',
    direction: 'downward',
    timeHorizon: 'mid-term',
    reversibility: isAlreadyConstrained ? 'narrowing' : 'open',
    narrative: isAlreadyConstrained
      ? 'Without adjustment, the system may commit additional reserves to maintain function, narrowing the reversibility window.'
      : 'If load continues to exceed recovery capacity, the system may shift toward constrained adaptation over the coming weeks.',
    icon: 'arrow-down-right',
    color: 'red-orange',
  };
}
