export type SpectralPanel = 
  | 'spectral-scan'
  | 'past-data'
  | 'visualization'
  | 'ml-training';

export interface SpectralState {
  activePanel: SpectralPanel;
  isScanCompleted: boolean;
  currentODSignals: {
    R: number[];
    G: number[];
    B: number[];
    Y: number[];
  } | null;
  videoRef: React.RefObject<HTMLVideoElement> | null;
}
