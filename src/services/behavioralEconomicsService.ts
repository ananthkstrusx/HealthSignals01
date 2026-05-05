
// Main export file for behavioral economics functionality
export type { BehavioralNudge, BehavioralResponse, TeamReward } from './behavioral-economics/types';
export { FoggBehaviorModel } from './behavioral-economics/foggBehaviorModel';
export { BehavioralNudgeGenerator } from './behavioral-economics/nudgeGenerator';
export {
  createBehavioralNudge,
  recordBehavioralResponse,
  createTeamReward,
  calculateNudgeEffectiveness
} from './behavioral-economics/databaseService';
