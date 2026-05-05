
export const PARAMETER_OPTIONS = {
  vital_signs: [
    'heart_rate',
    'blood_pressure_systolic',
    'blood_pressure_diastolic',
    'respiratory_rate',
    'oxygen_saturation',
    'body_temperature',
    'pulse_pressure'
  ],
  measurements: [
    'weight',
    'height',
    'bmi',
    'waist_circumference',
    'hip_circumference',
    'body_fat_percentage'
  ],
  cardiac: [
    'ejection_fraction',
    'cardiac_output',
    'stroke_volume',
    'heart_rate_variability',
    'qrs_duration',
    'qt_interval'
  ],
  metabolic: [
    'resting_metabolic_rate',
    'vo2_max',
    'lactate_threshold',
    'respiratory_exchange_ratio'
  ],
  neurological: [
    'reaction_time',
    'cognitive_score',
    'balance_score',
    'gait_speed'
  ]
};

export const BLOOD_WORK_CATEGORIES = [
  {
    key: 'electrolytes',
    name: 'Electrolytes',
    groups: [
      {
        name: 'Serum Electrolytes',
        tests: ['Sodium', 'Potassium', 'Chloride', 'Bicarbonate', 'CO2', 'Magnesium', 'Calcium', 'Phosphorus', 'Ionized Calcium', 'Anion Gap']
      }
    ]
  },
  {
    key: 'basic_metabolic',
    name: 'Basic Metabolic Panel',
    groups: [
      {
        name: 'Kidney Function',
        tests: ['BUN', 'Creatinine', 'eGFR']
      },
      {
        name: 'Blood Sugar',
        tests: ['Glucose']
      }
    ]
  },
  {
    key: 'lipid_panel',
    name: 'Lipid Panel',
    groups: [
      {
        name: 'Cholesterol',
        tests: ['Total Cholesterol', 'HDL Cholesterol', 'LDL Cholesterol', 'Non-HDL Cholesterol']
      },
      {
        name: 'Triglycerides',
        tests: ['Triglycerides']
      }
    ]
  },
  {
    key: 'complete_blood_count',
    name: 'Complete Blood Count (CBC)',
    groups: [
      {
        name: 'Red Blood Cells',
        tests: ['RBC Count', 'Hemoglobin', 'Hematocrit', 'MCV', 'MCH', 'MCHC']
      },
      {
        name: 'White Blood Cells',
        tests: ['WBC Count', 'Neutrophils', 'Lymphocytes', 'Monocytes', 'Eosinophils', 'Basophils']
      },
      {
        name: 'Platelets',
        tests: ['Platelet Count', 'MPV']
      }
    ]
  },
  {
    key: 'liver_function',
    name: 'Liver Function Tests',
    groups: [
      {
        name: 'Liver Enzymes',
        tests: ['ALT (SGPT)', 'AST (SGOT)', 'ALP', 'GGT']
      },
      {
        name: 'Liver Proteins',
        tests: ['Total Protein', 'Albumin', 'Globulin']
      },
      {
        name: 'Bilirubin',
        tests: ['Total Bilirubin', 'Direct Bilirubin', 'Indirect Bilirubin']
      }
    ]
  },
  {
    key: 'thyroid_function',
    name: 'Thyroid Function Tests',
    groups: [
      {
        name: 'Thyroid Hormones',
        tests: ['TSH', 'Free T4', 'Free T3', 'Total T4', 'Total T3']
      },
      {
        name: 'Thyroid Antibodies',
        tests: ['Anti-TPO', 'Anti-Thyroglobulin', 'TSI']
      }
    ]
  },
  {
    key: 'cardiac_markers',
    name: 'Cardiac Markers',
    groups: [
      {
        name: 'Heart Attack Markers',
        tests: ['Troponin I', 'Troponin T', 'CK-MB']
      },
      {
        name: 'Heart Failure Markers',
        tests: ['BNP', 'NT-proBNP']
      }
    ]
  }
];
