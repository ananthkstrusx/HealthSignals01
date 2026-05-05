/**
 * VitalFusion AI - Optical Enhancement Suite
 * Entry point for all optical and image boosting functionality
 */

export {
  enhanceOpticalSignal,
  applyDynamicExposure,
  applyAdaptiveWhiteBalance,
  applySpatialDenoising,
  applyFitzpatrickNormalization,
  calculateEnhancedLQI,
  type OpticalMetrics,
  type EnhancementParams
} from './imageEnhancement';

export {
  extractFacialROI,
  extractROIPixels,
  calculateROIAverage,
  createSkinMask,
  applyMaskToROI,
  type FacialROI,
  type ROICoordinates
} from './roiExtractor';

export {
  applyTemporalFiltering,
  applyMovingAverage,
  applyBandpassFilter,
  calculateSNR,
  removeOutliers
} from './temporalFilter';

export {
  applySkinToneNormalization,
  applySingleChannelNormalization,
  estimateSkinProfile,
  type SkinToneProfile
} from './skinToneNormalization';

export {
  detectFlickerFrequency,
  applyNotchFilter,
  applyFlickerRejection,
  applyTemporalNormalization
} from './flickerRejection';

export {
  applyWaveletDenoising,
  computeNoiseReduction
} from './signalDenoising';

export {
  AdaptiveROIScorer,
  type ROIScore,
  type ROISignal
} from './adaptiveROIScoring';

export {
  diagnoseCameraQuality,
  requestOptimalCameraStream,
  type CameraQualityResult
} from './cameraQualityDiagnostic';

export {
  selectPerfusionPixels,
  extractSelectedPixels,
  type PerfusionSelectionResult
} from './perfusionPixelSelector';

export {
  TemporalColorBuffer,
  amplifyTemporalColor,
  type AmplificationResult
} from './temporalColorAmplification';

export {
  applyEulerianMagnification,
  type MagnificationResult
} from './eulerianMagnification';

export {
  applyLMSNoiseCancellation,
  extractGlobalBrightness,
  type LMSResult
} from './adaptiveNoiseCancellation';

export {
  evaluateFrameQuality,
  type FrameQualityResult
} from './frameQualityGate';

export {
  KalmanHRTracker,
  type KalmanState
} from './kalmanHRTracker';

export {
  applyAdaptiveBandpass,
  type AdaptiveBandpassResult
} from './adaptiveBandpass';

export {
  applySpatiotemporalSSP,
  type SSPResult
} from './subspaceProjection';

export {
  applyPixelCoherenceWeighting,
  type CoherenceWeightingResult
} from './pixelCoherenceWeighting';

export {
  normalizeFrameChannels,
  normalizeFrameSequence,
  createChannelNormalizationState,
  type ChannelNormalizationState,
  type NormalizedFrame
} from './channelNormalization';

export {
  EnsembleSignalStabilizer,
  type EnsembleResult,
  type CandidateSignal,
  type HRVMetrics
} from './ensembleSignalStabilizer';

export {
  SpatialPulseMapper,
  type PulseBlock,
  type PulseMapResult
} from './spatialPulseMapping';

export {
  MicroMotionStabilizer,
  type MotionVector,
  type StabilizedROI,
  type Landmark
} from './microMotionStabilizer';

export {
  PhysiologicalWaveformModel,
  generateReferenceTemplate,
  extractWaveformFeatures,
  type WaveformAnalysisResult,
  type WaveformFeatures,
  type CalibrationParams
} from './physiologicalWaveformModel';
