export type RespiratoryPanel = 
  | 'patients'           // Patient enrollment (clinicians)
  | 'capture'            // Capture recording (patients + clinicians)
  | 'sessions'           // Session history
  | 'results'            // Results & AI Insights (after physician review)
  | 'physician-review'   // Physician review queue (physicians only)
  | 'cough-intelligence' // Cough classification & morphology
  | 'respiratory-indices'// RDI & Infectious Risk indicators
  | 'longitudinal'       // Timeline & trends
  | 'sharing'            // Caregiver data sharing (clinicians)
  | 'dashboard'          // Overview dashboard
  | 'guide'              // How-to guide
  | 'ml-training'        // ML Training (super user only)
  | 'governance';        // Model governance (super user only)

export interface RespiratoryState {
  activePanel: RespiratoryPanel;
  selectedPatientId: string | null;
}

// Risk level types
export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';

// Cough classification types
export type CoughType = 'dry' | 'wet' | 'barking' | 'paroxysmal' | 'chronic_low_energy';

// Disease pattern types
export type DiseasePattern = 
  | 'wheeze_dominant'    // Asthma/COPD proxy
  | 'crackle_dominant'   // Pneumonia proxy
  | 'tb_risk'            // TB-risk pattern
  | 'pertussis_like'     // Pertussis-like cough
  | 'allergic'           // Allergic pattern
  | 'bronchitis'         // Bronchitis pattern
  | 'post_viral';        // Post-viral pattern

// Respiratory Distress Index
export interface RespiratoryDistressIndex {
  score: number;         // 0-100 normalized
  respiratoryRate: number;
  wheezeLoad: number;
  crackleLoad: number;
  accessoryMuscleUsage: number;
  speechImpairment: number;
  riskLevel: RiskLevel;
}

// Infectious Risk Indicator
export interface InfectiousRiskIndicator {
  pneumoniaProbability: number;
  tbSuspicion: number;
  viralVsBacterial: 'viral' | 'bacterial' | 'unknown';
  geoWeighting: number;
  overallRisk: RiskLevel;
}

// Cough Intelligence
export interface CoughIntelligence {
  morphology: CoughType[];
  wetDryRatio: number;
  frequency: number;       // coughs per hour
  fatigueSlope: number;    // cough fatigue over time
  nocturnalDominance: number;
  dryToWetProgression: boolean;
}

// Longitudinal trends
export interface RespiratoryTrend {
  date: string;
  coughFrequency: number;
  respiratoryRate: number;
  distressIndex: number;
  riskLevel: RiskLevel;
}

// Review status for physician gating
export type ReviewStatus = 'pending' | 'reviewed' | 'flagged';
