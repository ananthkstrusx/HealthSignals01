
export interface ResearchBiomarkers {
  // Inferred from Multimodal Fusion
  bilirubin?: number;
  hdcrp_inflammation?: number;
  urea?: number;
  creatinine?: number;
  calcium?: number;
  kalium?: number;
  sodium?: number;
  stress_fatigue?: number;

  // Inferred Composite Indices
  thermoregulatory_stress_index?: number;
  cardiometabolic_risk_score?: number;
  inflammatory_load_index?: number;
  recovery_index?: number;
  frailty_fall_risk_index?: number;
  renal_stress_index?: number;
  electrolyte_balance_index?: number;
  hepatic_stress_index?: number;
}

export interface ResearchBiomarkerReference {
  name: string;
  unit: string;
  normalRange: { min: number; max: number };
  description: string;
  useCase: string;
  category: 'multimodal_fusion' | 'composite_indices';
}

export const RESEARCH_BIOMARKER_REFERENCES: Record<string, ResearchBiomarkerReference> = {
  bilirubin: {
    name: 'Bilirubin',
    unit: 'mg/dL',
    normalRange: { min: 0.3, max: 1.2 },
    description: 'Liver function and red blood cell metabolism marker',
    useCase: 'Liver health and hemolytic disorder assessment',
    category: 'multimodal_fusion'
  },
  hdcrp_inflammation: {
    name: 'HDCRP / Inflammation',
    unit: 'mg/L',
    normalRange: { min: 0, max: 3.0 },
    description: 'Composite model for systemic inflammation',
    useCase: 'Systemic inflammation monitoring',
    category: 'multimodal_fusion'
  },
  urea: {
    name: 'Urea',
    unit: 'mg/dL',
    normalRange: { min: 7, max: 20 },
    description: 'Renal function proxy',
    useCase: 'Kidney function assessment',
    category: 'multimodal_fusion'
  },
  creatinine: {
    name: 'Creatinine',
    unit: 'mg/dL',
    normalRange: { min: 0.6, max: 1.2 },
    description: 'Renal function marker',
    useCase: 'Kidney health monitoring',
    category: 'multimodal_fusion'
  },
  calcium: {
    name: 'Calcium',
    unit: 'mg/dL',
    normalRange: { min: 8.5, max: 10.5 },
    description: 'Electrolyte balance modeling',
    useCase: 'Bone and metabolic health',
    category: 'multimodal_fusion'
  },
  kalium: {
    name: 'Kalium',
    unit: 'mEq/L',
    normalRange: { min: 3.5, max: 5.0 },
    description: 'Potassium electrolyte balance',
    useCase: 'Cardiac and muscle function',
    category: 'multimodal_fusion'
  },
  sodium: {
    name: 'Sodium',
    unit: 'mEq/L',
    normalRange: { min: 135, max: 145 },
    description: 'Sodium electrolyte balance',
    useCase: 'Fluid balance monitoring',
    category: 'multimodal_fusion'
  },
  stress_fatigue: {
    name: 'Stress / Fatigue',
    unit: 'Index',
    normalRange: { min: 0, max: 30 },
    description: 'Behavioral + autonomic fusion',
    useCase: 'Stress and fatigue assessment',
    category: 'multimodal_fusion'
  },
  thermoregulatory_stress_index: {
    name: 'Thermoregulatory Stress Index (TSI)',
    unit: 'Index',
    normalRange: { min: 0, max: 25 },
    description: 'Detect fever, dehydration, heat stress',
    useCase: 'Thermal regulation monitoring',
    category: 'composite_indices'
  },
  cardiometabolic_risk_score: {
    name: 'Cardiometabolic Risk Score (CMRS)',
    unit: 'Score',
    normalRange: { min: 0, max: 20 },
    description: 'Preventive health and triage',
    useCase: 'Cardiovascular risk assessment',
    category: 'composite_indices'
  },
  inflammatory_load_index: {
    name: 'Inflammatory Load Index (ILI)',
    unit: 'Index',
    normalRange: { min: 0, max: 15 },
    description: 'Chronic disease monitoring',
    useCase: 'Inflammation tracking',
    category: 'composite_indices'
  },
  recovery_index: {
    name: 'Recovery Index',
    unit: 'Index',
    normalRange: { min: 60, max: 100 },
    description: 'Post-op or illness tracking',
    useCase: 'Recovery monitoring',
    category: 'composite_indices'
  },
  frailty_fall_risk_index: {
    name: 'Frailty / Fall Risk Index',
    unit: 'Index',
    normalRange: { min: 0, max: 30 },
    description: 'Geriatric care and remote triage',
    useCase: 'Fall risk assessment',
    category: 'composite_indices'
  },
  renal_stress_index: {
    name: 'Renal Stress Index (RSI)',
    unit: 'Index',
    normalRange: { min: 0, max: 20 },
    description: 'Kidney health monitoring',
    useCase: 'Renal function assessment',
    category: 'composite_indices'
  },
  electrolyte_balance_index: {
    name: 'Electrolyte Balance Index (EBI)',
    unit: 'Index',
    normalRange: { min: 0, max: 25 },
    description: 'Detect imbalance and dehydration',
    useCase: 'Electrolyte monitoring',
    category: 'composite_indices'
  },
  hepatic_stress_index: {
    name: 'Hepatic Stress Index (HSI)',
    unit: 'Index',
    normalRange: { min: 0, max: 20 },
    description: 'Liver health and toxicity watch',
    useCase: 'Liver function monitoring',
    category: 'composite_indices'
  }
};
