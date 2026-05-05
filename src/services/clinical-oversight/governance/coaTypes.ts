/**
 * COA Governance Types
 * Maps the Clinical Oversight Agent's 3-state validation to the PRD's 4-state governance model.
 */

export type COAStatus = 'APPROVED' | 'CONDITIONAL' | 'DEFERRED' | 'REJECTED';

export interface COADecision {
  status: COAStatus;
  timestamp: string;
  agentVersion: string;
  maskedSystems: string[];
  explanation: string;
}

export type PeriodType = 'latest' | 'date_range';

export interface PeriodSelection {
  type: PeriodType;
  startDate?: Date;
  endDate?: Date;
}

/** Systems in PRD-mandated display order */
export const GOVERNED_SYSTEM_ORDER = [
  'Circadian',
  'Core Vitals',
  'Neuro-Autonomic',
  'Metabolic',
  'Renal & Electrolyte',
  'Respiratory',
  'EBRA',
  'PhysioTrace',
] as const;

export type GovernedSystem = typeof GOVERNED_SYSTEM_ORDER[number];
