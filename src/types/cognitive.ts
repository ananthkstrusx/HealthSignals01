
export interface CognitiveQuestion {
  id: string;
  question: string;
  type: 'multiple_choice' | 'text' | 'gaze_cognitive_load' | 'gaze_attention' | 'file_upload';
  options?: string[];
  modality?: 'audio' | 'video' | 'gaze' | 'multimodal';
  required?: boolean;
  placeholder?: string;
  acceptedFileTypes?: string[];
  maxFileSize?: number;
  instructions?: string;
}

export interface AssessmentResponse {
  questionId: string;
  value: string | File | null;
  timestamp: number;
}

export interface GazeTrackingData {
  x: number;
  y: number;
  timestamp: number;
  fixationDuration?: number;
  saccadeVelocity?: number;
}

export interface GazeAnalysisResult {
  cognitiveLoad: number;
  attentionScore: number;
  fixationPattern: string;
  scanPath: GazeTrackingData[];
  overallMetrics: {
    averageFixationDuration: number;
    saccadeCount: number;
    blinkRate: number;
  };
}
