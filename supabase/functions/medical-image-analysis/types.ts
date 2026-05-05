
export interface AnalysisRequest {
  imageUrl: string;
  imageType: string;
  bodyPart: string;
  aiModel: string;
}

export interface AnalysisResult {
  findings: string;
  confidence_score: number;
  pneumonia_probability?: number;
  normal_probability?: number;
  detected_conditions: string[];
  recommendations: string[];
  ai_model_used: string;
  raw_predictions: any;
}
