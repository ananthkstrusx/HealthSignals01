/**
 * QA Twin Automated Testing System
 * Central export for all QA Twin services
 */

export * from './qaTwinTypes';
export { qaTwinDiscoveryService, QATwinDiscoveryService } from './qaTwinDiscoveryService';
export { qaTwinTestGeneratorService, QATwinTestGeneratorService } from './qaTwinTestGeneratorService';
export { qaTwinExecutorService, QATwinExecutorService } from './qaTwinExecutorService';

// Performance Contract System
export { PERFORMANCE_CONTRACT, getContractForParameter, validateContractIntegrity } from './performanceContract';
export type { PerformanceContractEntry, EngineOwner, AutoCorrectionPermissions } from './performanceContract';
export { runEvaluationCycle, classifyStatus } from './qaEvaluationLoop';
export type { EvaluationCycleResult, ParameterEvaluationResult, EvaluationStatus } from './qaEvaluationLoop';
export { attemptAutoCorrection, isForbiddenAction } from './qaAutoCorrection';
export { detectDrift, detectMultiParameterDrift } from './qaDriftDetector';
export { generateMachineReport, generateHumanReport } from './qaReportingService';
