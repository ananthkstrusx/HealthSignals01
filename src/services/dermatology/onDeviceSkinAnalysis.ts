import { pipeline, env } from '@huggingface/transformers';

// Configure transformers.js
env.allowLocalModels = false;
env.useBrowserCache = true;

// Vision model for image classification
const SKIN_CLASSIFICATION_MODEL = 'Xenova/vit-base-patch16-224';

let classificationPipeline: any = null;
let isModelLoading = false;
let modelLoadingProgress = 0;

export interface SkinClassificationResult {
  label: string;
  score: number;
}

export interface OnDeviceAnalysisResult {
  classifications: SkinClassificationResult[];
  topCondition: string;
  confidence: number;
  processingTimeMs: number;
}

export type ProgressCallback = (progress: number, status: string) => void;

/**
 * Load the skin analysis model with progress tracking
 */
export async function loadSkinAnalysisModel(onProgress?: ProgressCallback): Promise<void> {
  if (classificationPipeline) {
    onProgress?.(100, 'Model ready');
    return;
  }

  if (isModelLoading) {
    // Wait for existing load to complete
    while (isModelLoading) {
      await new Promise(resolve => setTimeout(resolve, 100));
      onProgress?.(modelLoadingProgress, 'Loading model...');
    }
    return;
  }

  isModelLoading = true;
  modelLoadingProgress = 0;

  try {
    onProgress?.(10, 'Initializing AI model...');
    
    classificationPipeline = await pipeline(
      'image-classification',
      SKIN_CLASSIFICATION_MODEL,
      {
        device: 'webgpu',
        progress_callback: (progress: any) => {
          if (progress.status === 'progress' && progress.progress) {
            modelLoadingProgress = Math.round(progress.progress);
            onProgress?.(modelLoadingProgress, `Downloading model: ${modelLoadingProgress}%`);
          }
        }
      }
    );

    modelLoadingProgress = 100;
    onProgress?.(100, 'Model ready');
  } catch (error) {
    console.error('Error loading skin analysis model:', error);
    
    // Fallback to WASM if WebGPU fails
    try {
      onProgress?.(10, 'Trying fallback mode...');
      classificationPipeline = await pipeline(
        'image-classification',
        SKIN_CLASSIFICATION_MODEL,
        {
          device: 'wasm',
          progress_callback: (progress: any) => {
            if (progress.status === 'progress' && progress.progress) {
              modelLoadingProgress = Math.round(progress.progress);
              onProgress?.(modelLoadingProgress, `Downloading model: ${modelLoadingProgress}%`);
            }
          }
        }
      );
      modelLoadingProgress = 100;
      onProgress?.(100, 'Model ready (CPU mode)');
    } catch (fallbackError) {
      console.error('Fallback loading also failed:', fallbackError);
      throw new Error('Failed to load AI model. Please try again.');
    }
  } finally {
    isModelLoading = false;
  }
}

/**
 * Analyze a skin image using on-device ML
 */
export async function analyzeImageOnDevice(
  imageSource: string | File,
  onProgress?: ProgressCallback
): Promise<OnDeviceAnalysisResult> {
  const startTime = performance.now();

  // Ensure model is loaded
  await loadSkinAnalysisModel(onProgress);

  onProgress?.(100, 'Analyzing image...');

  // Convert File to data URL if needed
  let imageData: string;
  if (imageSource instanceof File) {
    imageData = await fileToDataURL(imageSource);
  } else {
    imageData = imageSource;
  }

  // Run classification
  const results = await classificationPipeline(imageData, { topk: 10 });
  
  const processingTimeMs = performance.now() - startTime;

  // Map results to our format
  const classifications: SkinClassificationResult[] = results.map((r: any) => ({
    label: r.label,
    score: r.score
  }));

  return {
    classifications,
    topCondition: classifications[0]?.label || 'Unknown',
    confidence: classifications[0]?.score || 0,
    processingTimeMs
  };
}

/**
 * Check if model is loaded and ready
 */
export function isModelReady(): boolean {
  return classificationPipeline !== null;
}

/**
 * Get current loading progress
 */
export function getLoadingProgress(): number {
  return modelLoadingProgress;
}

/**
 * Convert File to data URL
 */
async function fileToDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
