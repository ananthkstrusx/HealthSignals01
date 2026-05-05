/**
 * CLM: Coefficient Lifecycle Management — Barrel Export
 */

export { coefficientResolver } from './coefficientResolver';
export type { EffectiveCoefficient, ResolvedCoefficientMap } from './coefficientResolver';

export { driftMonitorService } from './driftMonitorService';
export type { DriftResult, DriftCheckReport } from './driftMonitorService';

export { coefficientAuditService } from './coefficientAuditService';
export type { AuditEntry } from './coefficientAuditService';

export { coefficientLearningService } from './coefficientLearningService';
export type { LearningParams } from './coefficientLearningService';
