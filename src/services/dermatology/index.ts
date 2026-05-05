// On-device skin analysis services
export {
  loadSkinAnalysisModel,
  analyzeImageOnDevice,
  isModelReady,
  getLoadingProgress,
  type SkinClassificationResult,
  type OnDeviceAnalysisResult,
  type ProgressCallback
} from './onDeviceSkinAnalysis';

export {
  mapToSkinConditions,
  CONDITION_TAXONOMY,
  type MappedCondition,
  type ConditionMappingResult
} from './skinConditionMapper';

export {
  generateAnalysisResults,
  type DermatologyDiagnosis,
  type GeneratedAnalysisResults
} from './analysisResultsGenerator';

// Main analysis function that combines all steps
import { analyzeImageOnDevice, ProgressCallback } from './onDeviceSkinAnalysis';
import { mapToSkinConditions } from './skinConditionMapper';
import { generateAnalysisResults, GeneratedAnalysisResults } from './analysisResultsGenerator';

export interface FullAnalysisParams {
  imageSource: string | File;
  bodyLocation: string;
  metadata?: {
    patientAge?: string;
    patientGender?: string;
    fitzpatrickType?: string;
    symptoms?: string;
    knownAllergies?: string;
  };
  onProgress?: ProgressCallback;
}

/**
 * Perform complete on-device skin analysis
 * This is the main entry point for skin analysis
 */
export async function performOnDeviceSkinAnalysis(
  params: FullAnalysisParams
): Promise<GeneratedAnalysisResults> {
  const { imageSource, bodyLocation, metadata, onProgress } = params;

  // Step 1: Run image classification
  const classificationResult = await analyzeImageOnDevice(imageSource, onProgress);

  // Step 2: Map classifications to skin conditions
  const conditionMapping = mapToSkinConditions(
    classificationResult.classifications,
    bodyLocation,
    metadata?.symptoms
  );

  // Step 3: Generate comprehensive results
  const analysisResults = generateAnalysisResults(
    classificationResult,
    conditionMapping,
    bodyLocation,
    metadata
  );

  return analysisResults;
}
