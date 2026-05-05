import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Heart, 
  CircuitBoard, 
  Target, 
  Zap, 
  Activity, 
  Eye, 
  Brain,
  Microscope 
} from 'lucide-react';

interface OrganSystemData {
  name: string;
  icon: React.ReactNode;
  output: string;
  desc: string;
  commonCancers: string[];
  aiModels: string[];
  riskFactors: string[];
}

const systems: OrganSystemData[] = [
  { 
    name: "Breast", 
    icon: <Heart className="h-5 w-5" />,
    output: "BI-RADS Stratification & Tumor Probability", 
    desc: "CNN-based lesion detection with radiomics + contrast-enhanced MRI fusion for comprehensive breast cancer screening.",
    commonCancers: ["Invasive ductal carcinoma", "Invasive lobular carcinoma", "DCIS"],
    aiModels: ["CNN lesion detection", "Radiomics analysis", "MRI fusion"],
    riskFactors: ["Family history", "BRCA mutations", "Age", "Hormonal factors"]
  },
  { 
    name: "Lung", 
    icon: <CircuitBoard className="h-5 w-5" />,
    output: "Lung-RADS Score & Nodule Malignancy Index", 
    desc: "3D CNN + U-Net segmentation with nodule growth tracking for early lung cancer detection and staging.",
    commonCancers: ["NSCLC Adenocarcinoma", "NSCLC Squamous cell", "SCLC"],
    aiModels: ["3D CNN", "U-Net segmentation", "Growth tracking"],
    riskFactors: ["Smoking", "Radon exposure", "Asbestos", "Air pollution"]
  },
  { 
    name: "Colorectal", 
    icon: <Target className="h-5 w-5" />,
    output: "CRC Risk Stratifier & Polyp Heatmap", 
    desc: "Transformer + LSTM fusion with polyp detection CNN for comprehensive colorectal cancer screening.",
    commonCancers: ["Adenocarcinoma", "Carcinoid tumors", "Lymphomas"],
    aiModels: ["Transformer + LSTM fusion", "Polyp detection CNN", "Semantic segmentation"],
    riskFactors: ["Age", "Family history", "IBD", "Diet"]
  },
  { 
    name: "Liver", 
    icon: <Zap className="h-5 w-5" />,
    output: "HCC Probability Index & Staging Predictor", 
    desc: "GAN-assisted anomaly detection with radiomics signatures for hepatocellular carcinoma identification.",
    commonCancers: ["Hepatocellular carcinoma", "Cholangiocarcinoma", "Metastatic disease"],
    aiModels: ["GAN anomaly detection", "Radiomics signatures", "Deep learning classification"],
    riskFactors: ["Hepatitis B/C", "Cirrhosis", "Alcohol", "NAFLD"]
  },
  { 
    name: "Pancreas", 
    icon: <Activity className="h-5 w-5" />,
    output: "PDAC Probability & Resectability Assessment", 
    desc: "Multi-phase CT analysis with texture analysis and deep radiomics for pancreatic cancer detection.",
    commonCancers: ["Pancreatic ductal adenocarcinoma", "Neuroendocrine tumors"],
    aiModels: ["Multi-phase CT analysis", "Texture analysis", "Deep radiomics"],
    riskFactors: ["Smoking", "Diabetes", "Chronic pancreatitis", "Family history"]
  },
  { 
    name: "Prostate", 
    icon: <Target className="h-5 w-5" />,
    output: "PI-RADS Score & Lesion Mapping", 
    desc: "Deep Radiomics + PI-RADS automation with multiparametric MRI analysis for prostate cancer screening.",
    commonCancers: ["Adenocarcinoma", "Neuroendocrine carcinoma"],
    aiModels: ["Deep Radiomics", "PI-RADS automation", "Multiparametric analysis"],
    riskFactors: ["Age", "Race", "Family history", "Genetic factors"]
  },
  { 
    name: "Cervical", 
    icon: <Eye className="h-5 w-5" />,
    output: "FIGO Staging & Malignancy Index", 
    desc: "Hybrid graph networks with temporal tumor progression mapping for cervical cancer detection.",
    commonCancers: ["Squamous cell carcinoma", "Adenocarcinoma"],
    aiModels: ["Hybrid graph networks", "Temporal progression mapping", "Deep learning classification"],
    riskFactors: ["HPV infection", "Smoking", "Immunosuppression"]
  },
  { 
    name: "Ovarian", 
    icon: <Heart className="h-5 w-5" />,
    output: "Ovarian Malignancy Index & FIGO Staging", 
    desc: "Multimodal fusion with radiomics analysis for ovarian cancer detection and risk stratification.",
    commonCancers: ["Serous carcinoma", "Endometrioid carcinoma", "Clear cell carcinoma"],
    aiModels: ["Multimodal fusion", "Radiomics analysis", "Deep learning classification"],
    riskFactors: ["BRCA mutations", "Family history", "Age", "Nulliparity"]
  },
  { 
    name: "Thyroid", 
    icon: <CircuitBoard className="h-5 w-5" />,
    output: "TI-RADS Classification & Risk Stratification", 
    desc: "Multi-scale CNN with attention mechanisms for thyroid nodule classification and cancer detection.",
    commonCancers: ["Papillary thyroid carcinoma", "Follicular carcinoma", "Medullary carcinoma"],
    aiModels: ["Multi-scale CNN with attention", "Nodule classification", "Risk stratification"],
    riskFactors: ["Radiation exposure", "Iodine deficiency", "Genetic syndromes"]
  },
  { 
    name: "Brain", 
    icon: <Brain className="h-5 w-5" />,
    output: "WHO Grade & Molecular Subtype Prediction", 
    desc: "3D U-Net + hybrid radiogenomic mapping for brain tumor detection and molecular characterization.",
    commonCancers: ["Glioblastoma", "Meningioma", "Astrocytoma", "Oligodendroglioma"],
    aiModels: ["3D U-Net", "Hybrid radiogenomic mapping", "Molecular subtype prediction"],
    riskFactors: ["Genetic mutations", "Radiation exposure", "Age", "Immune disorders"]
  },
  { 
    name: "Skin", 
    icon: <Eye className="h-5 w-5" />,
    output: "Melanoma Classification & ABCDE Scoring", 
    desc: "Mobile CNN ensemble classifiers with attention mechanisms for skin cancer detection and staging.",
    commonCancers: ["Melanoma", "Basal cell carcinoma", "Squamous cell carcinoma"],
    aiModels: ["Mobile CNN", "Ensemble classifiers", "Attention mechanisms"],
    riskFactors: ["UV exposure", "Fair skin", "Moles", "Family history"]
  },
  { 
    name: "Hematologic", 
    icon: <Microscope className="h-5 w-5" />,
    output: "AML/Lymphoma Cell Morphology Classifier", 
    desc: "Whole slide image CNNs with cell morphology classifiers for hematologic malignancy detection.",
    commonCancers: ["Acute myeloid leukemia", "Lymphomas", "Multiple myeloma"],
    aiModels: ["Whole slide image CNNs", "Cell morphology classifiers", "Pattern recognition"],
    riskFactors: ["Genetic disorders", "Previous chemotherapy", "Radiation exposure"]
  }
];

const OrganSystemStratification: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="text-center space-y-2">
        <h3 className="text-2xl font-bold">Comprehensive Organ System Analysis</h3>
        <p className="text-muted-foreground">
          AI-powered cancer detection and risk stratification across all major organ systems
        </p>
      </div>
      
      <div className="grid sm:grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        {systems.map((system) => (
          <Card key={system.name} className="hover:shadow-lg transition-all duration-200">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-3 text-lg">
                {system.icon}
                {system.name}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="font-semibold text-sm text-primary mb-1">AI Output:</div>
                <div className="text-sm font-medium">{system.output}</div>
              </div>
              
              <div>
                <div className="text-xs text-muted-foreground">{system.desc}</div>
              </div>
              
              <div className="space-y-2">
                <div className="font-medium text-xs">Common Cancer Types:</div>
                <div className="flex flex-wrap gap-1">
                  {system.commonCancers.slice(0, 2).map((cancer) => (
                    <Badge key={cancer} variant="outline" className="text-xs">
                      {cancer}
                    </Badge>
                  ))}
                </div>
              </div>
              
              <div className="space-y-2">
                <div className="font-medium text-xs">AI Models:</div>
                <div className="flex flex-wrap gap-1">
                  {system.aiModels.slice(0, 2).map((model) => (
                    <Badge key={model} variant="secondary" className="text-xs">
                      {model}
                    </Badge>
                  ))}
                </div>
              </div>
              
              <div className="space-y-2">
                <div className="font-medium text-xs">Key Risk Factors:</div>
                <div className="flex flex-wrap gap-1">
                  {system.riskFactors.slice(0, 3).map((factor) => (
                    <Badge key={factor} variant="destructive" className="text-xs opacity-80">
                      {factor}
                    </Badge>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default OrganSystemStratification;
