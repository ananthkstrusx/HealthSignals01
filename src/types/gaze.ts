export interface GazeTrackingData {
  timestamp: number;
  x: number;
  y: number;
  fixation?: boolean;
  fixationDuration?: number;
  saccadeVelocity?: number;
}

export interface GazeAnalysisResult {
  gazePoints?: GazeTrackingData[];
  cognitiveLoad?: number;
  attentionScore?: number;
  fixationPattern?: string;
  scanPath?: GazeTrackingData[];
  fixationCount?: number;
  averageFixationDuration?: number;
  scanPathLength?: number;
  timestamp?: number;
  overallMetrics?: {
    averageFixationDuration: number;
    saccadeCount: number;
    blinkRate: number;
  };
}
