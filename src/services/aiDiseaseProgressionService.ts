
// Re-export all services for easier access
export {
  getDiseaseProgressionSettings,
  updateDiseaseProgressionSettings,
  getRiskAssessments
} from './diseaseProgression/baseService';

export { getCVDRiskData } from './diseaseProgression/cvdService';
export { getLiverRiskData } from './diseaseProgression/liverService';
export { getPrediabetesRiskData } from './diseaseProgression/prediabetesService';
export { getCOPDRiskData } from './diseaseProgression/copdService';
export { getCKDRiskData } from './diseaseProgression/ckdService';
