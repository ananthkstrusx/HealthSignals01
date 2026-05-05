/**
 * Centralized Preamble Definitions for Advanced AI Services
 * Each tab/subtab should have context explaining what it represents and interpretation guidance
 */

export interface PreambleContent {
  title: string;
  description: string;
  details?: string;
  interpretation?: string;
}

// ============= VITALFUSION AI PREAMBLES =============
export const vitalFusionPreambles: Record<string, PreambleContent> = {
  overview: {
    title: "VitalFusion Overview",
    description: "Comprehensive dashboard showing all biomarker categories analyzed through our multi-modal fusion system.",
    details: "VitalFusion AI combines rPPG signals, facial video analysis, and proprietary algorithms to generate over 30 biomarkers from a single facial scan.",
    interpretation: "Use this tab to understand the scope of measurements available and the pipeline architecture powering the analysis."
  },
  scan: {
    title: "Facial Scan Capture",
    description: "Record a 60-second facial video for comprehensive biomarker extraction using remote photoplethysmography (rPPG).",
    details: "Position your face in good lighting, remain still, and follow on-screen guidance. The scan captures subtle skin color variations caused by blood flow.",
    interpretation: "Higher signal quality yields more accurate biomarkers. Aim for 'Good' or 'Excellent' quality scores."
  },
  signalQuality: {
    title: "Signal Quality Index",
    description: "Real-time assessment of your scan signal quality including SNR, motion artifacts, and lighting conditions.",
    details: "Signal-to-Noise Ratio (SNR), motion stability, and ambient lighting all affect biomarker accuracy.",
    interpretation: "Green indicators = optimal conditions. Yellow = acceptable. Red = rescan recommended for better accuracy."
  },
  vitals: {
    title: "Vital Signs Analysis",
    description: "Core cardiovascular metrics derived from rPPG analysis including heart rate, HRV, blood pressure estimation, and SpO2.",
    details: "Heart Rate (HR), Heart Rate Variability (HRV), Blood Pressure (BP), and Oxygen Saturation (SpO2) are extracted from facial blood flow patterns.",
    interpretation: "Values shown with confidence scores. Higher confidence (>80%) indicates reliable measurements. Compare to clinical reference ranges."
  },
  metabolic: {
    title: "Metabolic Biomarkers",
    description: "Blood chemistry estimates including hemoglobin, HbA1c, glucose, and cholesterol derived from spectral analysis.",
    details: "These biomarkers are inferred from skin reflectance patterns correlated with known physiological relationships.",
    interpretation: "Metabolic markers have moderate confidence (60-75%). Use as screening indicators, not diagnostic replacements."
  },
  electrolytes: {
    title: "Electrolyte Panel",
    description: "Estimated electrolyte levels including sodium, potassium, calcium, and magnesium from multimodal analysis.",
    details: "Electrolyte imbalances affect cardiac function and hydration. These estimates use proprietary spectral correlations.",
    interpretation: "Research-grade indicators. Significant deviations warrant clinical laboratory confirmation."
  },
  renalInflammation: {
    title: "Renal Function Markers",
    description: "Kidney function indicators (creatinine, urea/BUN) from integrated SpectraSense analysis.",
    details: "Renal markers indicate kidney filtration efficiency.",
    interpretation: "Elevated values may indicate kidney stress. Consult healthcare provider for persistent abnormalities."
  },
  neurorisk: {
    title: "Neuro & Cognitive Risk Cues",
    description: "Pattern-based neuro risk cues enhanced with respiratory dynamics correlation and longitudinal Twinsphere learning.",
    details: "Combines facial microexpression analysis, cognitive markers, and passive respiratory patterns to generate non-diagnostic risk cues. Respiratory dynamics reinforce or contextualize neuro signals.",
    interpretation: "Risk cues are continuous scores enhanced by respiratory correlation. Confidence increases with session count. These are NOT diagnoses - consult a neurologist for clinical concerns."
  },
  respiratoryRiskCues: {
    title: "Respiratory Risk Cues",
    description: "Functional breathing patterns and autonomic adaptability indicators derived from natural breathing during the scan.",
    details: "Includes respiratory stability, autonomic flexibility, stress load, physiological resilience, and global respiratory risk cues. Derived passively - no breathing control required.",
    interpretation: "These are contextual, non-diagnostic indicators. They help reinforce or contextualize neuro and cognitive signals. Low risk cues indicate stable breathing patterns."
  },
  cognitive: {
    title: "Cognitive Function Assessment",
    description: "Real-time cognitive testing battery measuring attention, memory, language, and executive function domains.",
    details: "Interactive tests assess working memory, sustained attention, verbal fluency, and decision-making speed.",
    interpretation: "Composite Index (0-100): >80 = Excellent, 60-80 = Good, 40-60 = Average, <40 = Below Average. Track trends over time."
  },
  results: {
    title: "Composite Health Scores",
    description: "Aggregated health indices combining multiple biomarkers into actionable composite scores.",
    details: "Cardiometabolic Index, Cognitive Health Index, Stress Recovery Score, and Vascular Age provide holistic health views.",
    interpretation: "Scores are normalized 0-100. Higher is generally better except Vascular Age (lower = younger biological age)."
  },
  aiInterpretation: {
    title: "AI Clinical Interpretation",
    description: "LLM-generated clinical narrative synthesizing all biomarker data into patient-friendly and clinician-grade summaries.",
    details: "Advanced language models analyze your complete biomarker profile to generate personalized insights and recommendations.",
    interpretation: "AI insights are educational, not prescriptive. Always discuss significant findings with healthcare providers."
  },
  consent: {
    title: "Patient Consent Management",
    description: "Manage physician access to your VitalFusion data and review consent history.",
    details: "Control which healthcare providers can view your biomarker results and for how long.",
    interpretation: "Active consents show authorized viewers. Revoke access anytime. Audit trail maintains compliance records."
  },
  // Super User tabs
  pipeline: {
    title: "Processing Pipeline",
    description: "Real-time visualization of the 12-node biomarker processing pipeline from video capture to final fusion.",
    details: "Monitor each processing stage: preprocessing, rPPG extraction, facial analysis, cognitive inference, and multi-modal fusion.",
    interpretation: "Green nodes = complete. Yellow = processing. Red = error. Pipeline typically completes in 15-30 seconds."
  },
  calibrate: {
    title: "Calibration Panel",
    description: "Device and user-specific calibration settings to optimize biomarker accuracy.",
    details: "Calibration compensates for camera characteristics, skin tone (Fitzpatrick scale), and personal baseline physiology.",
    interpretation: "Calibration improves accuracy by 15-25%. Recalibrate when changing devices or lighting environments."
  },
  mltraining: {
    title: "ML Training Dashboard",
    description: "Machine learning model training and performance monitoring for biomarker prediction models.",
    details: "View training metrics, validation accuracy, and model versioning for all VitalFusion AI models.",
    interpretation: "Model accuracy >85% is production-ready. Monitor drift metrics for degradation signals."
  },
  synthetic: {
    title: "Synthetic Data Generator",
    description: "Generate synthetic biomarker datasets for testing, training, and validation purposes.",
    details: "Creates physiologically coherent synthetic data following real-world distributions and correlations.",
    interpretation: "Use synthetic data for development and testing only. Never mix with production patient data."
  },
  llm: {
    title: "LLM Insights Configuration",
    description: "Configure and fine-tune the language model generating clinical interpretations.",
    details: "Adjust temperature, context length, and clinical focus areas for AI-generated insights.",
    interpretation: "Lower temperature = more consistent outputs. Higher temperature = more varied interpretations."
  },
  vfsqi: {
    title: "VF-SQI Dashboard",
    description: "VitalFusion Signal Quality Index monitoring and analytics across all scans.",
    details: "Track signal quality trends, identify common issues, and optimize scan protocols.",
    interpretation: "Target >75% average SQI. Investigate recurring low-quality patterns for environmental or user factors."
  }
};

// ============= AI GENOMICS PREAMBLES =============
export const genomicsPreambles: Record<string, PreambleContent> = {
  dashboard: {
    title: "Genomics Dashboard",
    description: "Overview of your genomic analysis results, risk scores, and personalized insights.",
    details: "Aggregates findings from variant analysis, disease risk prediction, and environmental sensitivity assessments.",
    interpretation: "Green indicators = low risk. Yellow = moderate. Red = elevated risk warranting discussion with genetic counselor."
  },
  ingestion: {
    title: "Genomic Data Ingestion",
    description: "Upload and process your genomic data files (VCF, 23andMe, AncestryDNA, etc.).",
    details: "Supports WGS, WES, SNP arrays, and consumer genomics formats. Secure processing with encryption.",
    interpretation: "Processing time varies by file size. Larger files (WGS) may take 5-15 minutes."
  },
  variants: {
    title: "Variant Annotation",
    description: "Detailed analysis of genetic variants with clinical significance annotations.",
    details: "Variants classified using ClinVar, ACMG guidelines, and population frequency databases.",
    interpretation: "Pathogenic/Likely Pathogenic variants require clinical follow-up. VUS (Uncertain) require monitoring."
  },
  multiDisease: {
    title: "Multi-Disease Risk Prediction",
    description: "Polygenic risk scores for cardiovascular, cancer, diabetes, and autoimmune conditions.",
    details: "Combines multiple genetic variants to estimate lifetime disease risk compared to population averages.",
    interpretation: "Risk percentiles: <25th = low, 25-75th = average, >75th = elevated, >95th = high. Modifiable through lifestyle."
  },
  viral: {
    title: "Viral Susceptibility Analysis",
    description: "Genetic factors affecting susceptibility to viral infections including COVID-19 and influenza.",
    details: "Analyzes HLA types, ACE2 variants, and immune response genes affecting viral infection outcomes.",
    interpretation: "Identifies genetic factors that may increase or decrease infection severity. Informs vaccination and prevention strategies."
  },
  pathogen: {
    title: "Pathogen Proneness Analysis",
    description: "Genetic susceptibility to bacterial, fungal, and parasitic infections.",
    details: "Evaluates immune system genetics, antimicrobial peptide variants, and inflammatory response genes.",
    interpretation: "Higher proneness scores suggest increased vigilance for specific infection types may be beneficial."
  },
  environmental: {
    title: "Environmental Sensitivity",
    description: "Genetic factors affecting response to environmental exposures, toxins, and allergens.",
    details: "Analyzes detoxification genes, oxidative stress response, and hypersensitivity markers.",
    interpretation: "Identifies environmental factors to minimize based on genetic sensitivity profiles."
  },
  population: {
    title: "Population Genetics",
    description: "Ancestry analysis, population-specific variant frequencies, and demographic genetics.",
    details: "Provides ancestry composition and contextualizes risk scores against appropriate population references.",
    interpretation: "Ancestry informs risk score interpretation. Some variants have population-specific significance."
  },
  reporting: {
    title: "Genomic Reports",
    description: "Generate comprehensive genomic reports for personal use or clinical sharing.",
    details: "Customizable reports including variant summaries, risk profiles, and actionable recommendations.",
    interpretation: "Share clinical reports with genetic counselors or physicians for informed medical decisions."
  },
  validation: {
    title: "Cross-Service Validation",
    description: "Validate genomic findings against other Forecura AI services for integrated health insights.",
    details: "Correlates genetic risk with biomarker data, imaging findings, and clinical records.",
    interpretation: "Cross-validation strengthens confidence in findings when multiple data sources align."
  },
  realWorld: {
    title: "Real-World Evidence",
    description: "Integration of real-world health data to contextualize genomic predictions.",
    details: "Combines genomic risks with actual health outcomes data for improved prediction accuracy.",
    interpretation: "Real-world validation improves model performance and prediction reliability over time."
  },
  formulas: {
    title: "Proprietary Formulae",
    description: "Advanced proprietary algorithms combining genetics, demographics, and clinical data.",
    details: "Forecura's patent-pending formulas integrate multiple data modalities for precision medicine insights.",
    interpretation: "Proprietary scores represent cutting-edge integrative analysis not available in standard genomic tests."
  },
  outputs: {
    title: "Formula Outputs",
    description: "Results from proprietary formula calculations with confidence intervals.",
    details: "Displays computed risk scores, health indices, and actionable insights from integrated analysis.",
    interpretation: "Higher confidence scores indicate more reliable predictions. Low confidence suggests more data needed."
  },
  llmTuning: {
    title: "LLM Fine-Tuning",
    description: "Configure and optimize language models for genomic interpretation generation.",
    details: "Adjust model parameters for clinical narrative generation and patient communication.",
    interpretation: "Fine-tuning improves relevance and accuracy of AI-generated genomic explanations."
  },
  advancedLlm: {
    title: "Advanced LLM Configuration",
    description: "Advanced language model settings for research and development purposes.",
    details: "Access experimental features, custom prompts, and research-grade model configurations.",
    interpretation: "Advanced settings for authorized research personnel only. Changes affect system-wide outputs."
  },
  documentation: {
    title: "Technical Documentation",
    description: "Comprehensive documentation for the Forecura AI Genomics platform.",
    details: "API references, methodology papers, and implementation guides for developers and clinicians.",
    interpretation: "Reference documentation for understanding technical implementation and validation studies."
  }
};

// ============= AI CANCER INTELLIGENCE PREAMBLES =============
export const cancerPreambles: Record<string, PreambleContent> = {
  risk: {
    title: "Cancer Risk Analysis",
    description: "Comprehensive cancer risk assessment combining genetic, lifestyle, and biomarker data.",
    details: "Evaluates risk across multiple cancer types using validated polygenic risk scores and clinical factors.",
    interpretation: "Risk levels: Low (<1.5x), Moderate (1.5-3x), High (>3x) compared to population average. Higher risk warrants earlier screening."
  },
  organs: {
    title: "Organ System Stratification",
    description: "Cancer risk breakdown by organ system with targeted screening recommendations.",
    details: "Analyzes organ-specific genetic variants, biomarkers, and risk factors for personalized screening protocols.",
    interpretation: "Focus screening efforts on organs with elevated risk scores. Follow recommended screening intervals."
  },
  imaging: {
    title: "Cancer Imaging Workflow",
    description: "AI-assisted analysis of medical imaging for cancer detection and monitoring.",
    details: "Supports CT, MRI, PET, and mammography analysis with automated lesion detection and characterization.",
    interpretation: "AI findings are assistive. All suspicious findings require radiologist review and clinical correlation."
  },
  carelink: {
    title: "CareLink Integration",
    description: "Coordination hub connecting patients with oncology specialists and care teams.",
    details: "Facilitates referrals, second opinions, and care coordination based on risk assessment findings.",
    interpretation: "Use CareLink to connect with appropriate specialists when risk scores indicate elevated concern."
  },
  formulae: {
    title: "Proprietary Cancer Formulae",
    description: "Advanced proprietary algorithms for integrated cancer risk modeling.",
    details: "Patent-pending formulas combining genomics, imaging, biomarkers, and clinical data for precision oncology.",
    interpretation: "Proprietary scores provide integrative risk assessment beyond standard single-modality tests."
  },
  trends: {
    title: "Cancer Trends & Insights",
    description: "Longitudinal tracking of cancer risk markers and biomarker trends over time.",
    details: "Monitor changes in risk scores, biomarkers, and imaging findings to detect early warning signals.",
    interpretation: "Rising trends in risk markers warrant increased surveillance. Declining trends indicate positive response to interventions."
  },
  pathology: {
    title: "Cancer Pathology Workflow",
    description: "Digital pathology analysis with AI-assisted tissue classification and biomarker detection.",
    details: "Analyzes histopathology images for tumor grading, margin assessment, and molecular marker expression.",
    interpretation: "AI pathology assists pathologists. Final diagnosis requires board-certified pathologist review."
  },
  tuning: {
    title: "LLM & ML Tuning",
    description: "Configure AI models for cancer interpretation and risk communication.",
    details: "Fine-tune language models for patient-appropriate cancer risk communication and clinical summaries.",
    interpretation: "Model tuning affects how findings are communicated. Ensure appropriate clinical context."
  }
};

// ============= AI WELLBEING SCORE PREAMBLES =============
export const wellbeingPreambles: Record<string, PreambleContent> = {
  overview: {
    title: "Wellbeing Score Overview",
    description: "Holistic health assessment combining AI biomarkers with clinical and lifestyle data.",
    details: "The Wellbeing Score integrates data from 16+ AI services weighted by clinical evidence strength.",
    interpretation: "Score 0-100: <40 = Needs Attention, 40-60 = Fair, 60-80 = Good, >80 = Excellent. Focus on low-scoring domains."
  },
  calculator: {
    title: "Score Calculator",
    description: "Calculate your personalized Wellbeing Score based on available health data.",
    details: "Aggregates your latest data from biomarkers, clinical records, imaging, and cognitive assessments.",
    interpretation: "More data sources improve accuracy. Missing data reduces confidence but still provides useful estimates."
  },
  configuration: {
    title: "Weight Configuration",
    description: "Adjust evidence-based weightings for each contributing data source.",
    details: "Modify how strongly each AI service contributes to the overall Wellbeing Score calculation.",
    interpretation: "Higher weights increase influence on final score. Adjust based on data availability and clinical priorities."
  },
  history: {
    title: "Score History",
    description: "Track your Wellbeing Score trends over time to monitor health trajectory.",
    details: "Visualize score changes, identify patterns, and correlate with lifestyle or treatment changes.",
    interpretation: "Upward trends indicate improving health. Downward trends warrant investigation of contributing factors."
  }
};

// ============= HELPER FUNCTION =============
export const getPreamble = (
  module: 'vitalfusion' | 'genomics' | 'cancer' | 'wellbeing',
  tab: string
): PreambleContent | null => {
  const preambles = {
    vitalfusion: vitalFusionPreambles,
    genomics: genomicsPreambles,
    cancer: cancerPreambles,
    wellbeing: wellbeingPreambles
  };
  
  return preambles[module]?.[tab] || null;
};
