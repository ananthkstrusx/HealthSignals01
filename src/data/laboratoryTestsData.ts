
// Laboratory tests organized by categories and groups
export const laboratoryTestCategories = {
  // Hematology
  hematology: {
    name: "Hematology",
    groups: [
      {
        name: "Complete Blood Count (CBC)",
        tests: ["RBC", "WBC", "Hemoglobin", "Hematocrit", "Platelets", "MCV", "MCH", "MCHC"]
      },
      {
        name: "Peripheral Blood Smear",
        tests: ["Peripheral Blood Smear"]
      },
      {
        name: "Erythrocyte Sedimentation Rate",
        tests: ["ESR"]
      }
    ]
  },
  
  // Electrolytes (dedicated category)
  electrolytes: {
    name: "Electrolytes",
    groups: [
      {
        name: "Serum Electrolytes",
        tests: [
          "Sodium (Na)",
          "Potassium (K)",
          "Chloride (Cl)",
          "Bicarbonate (HCO3)",
          "Carbon Dioxide (CO2)",
          "Magnesium (Mg)",
          "Calcium (Ca)",
          "Phosphorus (P)",
          "Ionized Calcium (iCa)",
          "Anion Gap (AG)"
        ]
      }
    ]
  },

  // Biochemistry / Metabolic Panel
  biochemistry: {
    name: "Biochemistry / Metabolic Panel",
    groups: [
      {
        name: "Basic Metabolic Panel (BMP)",
        tests: ["Glucose", "BUN", "Creatinine", "Calcium"]
      },
      {
        name: "Comprehensive Metabolic Panel (CMP)",
        tests: ["BMP", "Liver enzymes", "Albumin", "Bilirubin", "Total Protein"]
      },
      {
        name: "Lipid Panel",
        tests: ["Cholesterol", "LDL", "HDL", "Triglycerides"]
      },
      {
        name: "Liver Function Tests (LFTs)",
        tests: ["ALT", "AST", "ALP", "GGT", "Bilirubin", "Albumin"]
      },
      {
        name: "Renal Function Tests (RFTs)",
        tests: ["Creatinine", "BUN", "eGFR"]
      }
    ]
  },

  // Pathogen Markers
  pathogens: {
    name: "Pathogen Markers",
    groups: [
      {
        name: "Viral Markers",
        tests: [
          "Hepatitis A IgM",
          "Hepatitis B Surface Antigen (HBsAg)",
          "Hepatitis B Core Antibody (Anti-HBc)",
          "Hepatitis C Antibody (Anti-HCV)",
          "HIV 1 & 2 (ELISA)",
          "HIV 1 & 2 (Rapid Test)",
          "HIV 1 & 2 (Western Blot)",
          "COVID-19 RT-PCR",
          "COVID-19 Antigen",
          "COVID-19 Antibody IgG",
          "COVID-19 Antibody IgM",
          "Epstein-Barr Virus VCA IgM",
          "Epstein-Barr Virus VCA IgG",
          "Cytomegalovirus IgM",
          "Cytomegalovirus IgG",
          "Dengue NS1 Antigen",
          "Dengue IgM",
          "Dengue IgG",
          "Zika Virus Antibodies",
          "Chikungunya IgM",
          "Chikungunya IgG",
          "Influenza A",
          "Influenza B",
          "Varicella Zoster Virus IgM",
          "Varicella Zoster Virus IgG",
          "Measles IgM/IgG",
          "Mumps IgM/IgG",
          "Rubella IgM/IgG"
        ]
      },
      {
        name: "Bacterial Markers",
        tests: [
          "Tuberculosis Mantoux Test",
          "Tuberculosis IGRA",
          "Tuberculosis PCR",
          "Tuberculosis AFB Smear",
          "Typhoid Widal Test",
          "Typhoid Typhidot",
          "Blood Culture",
          "Leptospirosis IgM",
          "Syphilis VDRL",
          "Syphilis RPR",
          "Syphilis TPHA",
          "Streptococcus Antigen",
          "ASO Titre"
        ]
      },
      {
        name: "Parasitic Markers",
        tests: [
          "Malaria Antigen",
          "Malaria Smear",
          "Entamoeba histolytica Antigen",
          "Toxoplasma IgM",
          "Toxoplasma IgG"
        ]
      }
    ]
  },

  // Microbiology
  microbiology: {
    name: "Microbiology",
    groups: [
      {
        name: "Culture Tests",
        tests: [
          "Blood Culture",
          "Urine Culture",
          "Sputum Culture",
          "Stool Culture",
          "Wound Swab Culture",
          "Pus Culture"
        ]
      }
    ]
  },

  // Urinalysis
  urinalysis: {
    name: "Urinalysis",
    groups: [
      {
        name: "Routine Urine Test",
        tests: [
          "Urine pH",
          "Urine Protein",
          "Urine Glucose",
          "Urine Ketones",
          "Urine WBCs",
          "Urine RBCs",
          "Urine Casts"
        ]
      }
    ]
  },

  // Stool Examination
  stool: {
    name: "Stool Examination",
    groups: [
      {
        name: "Stool Tests",
        tests: [
          "Occult Blood",
          "Ova and Parasites",
          "Stool pH",
          "Reducing Substances"
        ]
      }
    ]
  },

  // Endocrinology
  endocrinology: {
    name: "Endocrinology",
    groups: [
      {
        name: "Thyroid Profile",
        tests: [
          "TSH",
          "Free T3",
          "Free T4"
        ]
      },
      {
        name: "Diabetes Tests",
        tests: [
          "HbA1c",
          "Fasting Glucose",
          "Postprandial Glucose",
          "Insulin Levels"
        ]
      },
      {
        name: "Other Hormones",
        tests: [
          "Cortisol (AM)",
          "Cortisol (PM)"
        ]
      }
    ]
  },

  // Tumor Markers
  tumorMarkers: {
    name: "Tumor Markers",
    groups: [
      {
        name: "Cancer Markers",
        tests: [
          "PSA (Prostate Specific Antigen)",
          "CA-125 (Ovarian Cancer)",
          "CEA (Carcinoembryonic Antigen)",
          "CA 19-9 (Pancreatic Cancer)",
          "AFP (Alpha-Fetoprotein)",
          "Beta-hCG",
          "CA 15-3 (Breast Cancer)",
          "CA 27.29 (Breast Cancer)",
          "Calcitonin",
          "Thyroglobulin"
        ]
      }
    ]
  }
};

// Comprehensive cancer marker categories organized by clinical use
export const cancerMarkerCategories = [
  // 1. Screening (Selective Use) Category
  {
    name: "Screening",
    description: "Used cautiously due to low specificity/sensitivity; generally not for population-wide screening",
    markers: [
      "PSA (Prostate)",
      "AFP (Hepatocellular Carcinoma)",
      "PIVKA-II (Hepatocellular Carcinoma)",
      "CA 125 (Ovarian)",
      "HE4 (Ovarian)",
      "CEA (Colorectal)",
      "FIT-DNA (Colorectal)",
      "Septin9 (Colorectal)",
      "Galleri (Multi-Cancer cfDNA methylation)"
    ]
  },
  
  // 2. Diagnosis & Prognosis Category
  {
    name: "Diagnosis & Prognosis",
    description: "Helpful in confirming cancer subtype, aggressiveness, or baseline burden",
    markers: [
      "AFP (Testicular Germ Cell)",
      "β-hCG (Testicular Germ Cell)",
      "LDH (Testicular Germ Cell)",
      "Calcitonin (Thyroid Medullary)",
      "CEA (Thyroid Medullary)",
      "Thyroglobulin (Differentiated Thyroid)",
      "HER2 (Breast)",
      "ER (Breast)",
      "PR (Breast)",
      "Ki-67 (Breast)",
      "CEA (Colorectal)",
      "MSI/dMMR (Colorectal)",
      "KRAS/NRAS (Colorectal)",
      "LDH (Lymphoma)",
      "B2M (Lymphoma/Myeloma)",
      "CA 19-9 (Pancreatic)",
      "LDH (Melanoma)",
      "S-100 (Melanoma)",
      "BRAF V600E (Melanoma)"
    ]
  },
  
  // 3. Monitoring Therapy Response Category
  {
    name: "Monitoring Therapy Response",
    description: "Used to evaluate if treatment is effective",
    markers: [
      "CA 125 (Ovarian)",
      "HE4 (Ovarian)",
      "CA 15-3 (Breast)",
      "CA 27.29 (Breast)",
      "HER2 (Breast)",
      "CA 19-9 (Pancreatic)",
      "CEA (Colorectal)",
      "PSA (Prostate)",
      "AFP (Testicular)",
      "β-hCG (Testicular)",
      "LDH (Testicular)",
      "Thyroglobulin (Differentiated Thyroid)",
      "M-protein (Multiple Myeloma)",
      "Light Chains (Multiple Myeloma)",
      "B2M (Multiple Myeloma)",
      "NSE (Lung SCLC)",
      "ProGRP (Lung SCLC)"
    ]
  },
  
  // 4. Detecting Recurrence / Surveillance Category
  {
    name: "Recurrence & Surveillance",
    description: "Used post-treatment to monitor for relapse",
    markers: [
      "CA 125 (Ovarian)",
      "CEA (Colorectal)",
      "CA 15-3 (Breast)",
      "CA 27.29 (Breast)",
      "PSA (Prostate)",
      "Thyroglobulin (Differentiated Thyroid)",
      "AFP (Testicular)",
      "β-hCG (Testicular)",
      "S-100 (Melanoma)",
      "LDH (Melanoma)",
      "AFP (Hepatocellular Carcinoma)",
      "PIVKA-II (Hepatocellular Carcinoma)"
    ]
  },
  
  // 5. Predictive Markers for Targeted Therapy Category
  {
    name: "Predictive Markers",
    description: "Not classic tumor markers, but crucial for modern oncology",
    markers: [
      "ER (Breast - Hormonal therapy)",
      "PR (Breast - Hormonal therapy)",
      "HER2 (Breast/Gastric - HER2-directed therapy)",
      "BRCA1/2 (Ovarian/Breast - PARP inhibitors)",
      "EGFR mutations (Lung/Colorectal - EGFR inhibitors)",
      "PD-L1 (Various - Immunotherapy)",
      "MSI/dMMR (Various - Immunotherapy)",
      "BRAF V600E (Melanoma/Thyroid/Colorectal - BRAF inhibitors)"
    ]
  }
];

// Valid result types for pathogen and viral markers
export const testResultTypes = [
  "Positive",
  "Negative",
  "Inconclusive",
  "Unable to measure"
];
