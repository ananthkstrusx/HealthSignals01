// Patient Monitoring Services - Barrel Export

export * from './patientMonitoringService';
export * from './medicationService';
export * from './icd10Service';
export * from './loincParameterService';
export * from './deviceCatalogService';
export * from './patientActionsService';
export * from './careTasksService';
export * from './clinicalNotesService';

// Aliases for cleaner imports
export { fetchPatientAdmissions as getPatientAdmissions } from './patientMonitoringService';
export { fetchPatientAdmission as getPatientAdmission } from './patientMonitoringService';
export { fetchPatientDevices as getPatientDevices } from './patientMonitoringService';
export { fetchCareTeam as getDutyAssignments } from './patientMonitoringService';
export { fetchPatientActions as getPatientActions } from './patientActionsService';
export { fetchPatientTasks as getPatientTasks } from './careTasksService';
export { fetchPatientNotes as getPatientNotes } from './clinicalNotesService';
