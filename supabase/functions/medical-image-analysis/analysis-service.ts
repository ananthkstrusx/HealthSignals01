
import { GeminiVisionClient } from './gemini-vision-client.ts';
import { MedgemmaClient } from './medgemma-client.ts';
import { ResultProcessor } from './result-processor.ts';
import { AnalysisRequest, AnalysisResult } from './types.ts';
import { ModelRegistry } from './model-registry.ts';

export class AnalysisService {
  private geminiApiKey?: string;
  private huggingFaceApiKey?: string;
  private huggingFaceUserId?: string;
  private huggingFacePassword?: string;

  constructor(geminiApiKey?: string, huggingFaceApiKey?: string, huggingFaceUserId?: string, huggingFacePassword?: string) {
    this.geminiApiKey = geminiApiKey;
    this.huggingFaceApiKey = huggingFaceApiKey;
    this.huggingFaceUserId = huggingFaceUserId;
    this.huggingFacePassword = huggingFacePassword;
  }

  async analyze(request: AnalysisRequest): Promise<AnalysisResult> {
    console.log(`Processing medical image analysis for ${request.imageType} of ${request.bodyPart} using ${request.aiModel}`);
    
    try {
      // Get the best model for this analysis
      const modelInfo = this.getSelectedModelInfo(
        request.aiModel, 
        request.imageType, 
        request.bodyPart
      );
      
      console.log(`Selected model: ${modelInfo.name} (${modelInfo.framework})`);
      console.log(`Model description: ${modelInfo.description}`);
      console.log(`Medgemma: ${modelInfo.isMedgemma || false}, Gemini Vision: ${modelInfo.isGeminiVision || false}, Independent API: ${!modelInfo.isGeminiVision && !modelInfo.isMedgemma}`);

      let result;
      
      if (modelInfo.isMedgemma && this.huggingFaceApiKey) {
        console.log('Using Medgemma via HuggingFace for analysis with enhanced authentication');
        const medgemmaClient = new MedgemmaClient(
          this.huggingFaceApiKey, 
          this.huggingFaceUserId, 
          this.huggingFacePassword
        );
        result = await medgemmaClient.analyzeImage(request.imageUrl, request.imageType, request.bodyPart);
      } else if (modelInfo.isGeminiVision && this.geminiApiKey) {
        console.log('Using Gemini Vision API for analysis');
        const geminiClient = new GeminiVisionClient(this.geminiApiKey);
        result = await geminiClient.analyzeImage(request.imageUrl, request.imageType, request.bodyPart);
      } else {
        // Handle independent medical AI APIs
        result = await this.callIndependentMedicalAPI(request.imageUrl, modelInfo);
      }
      
      // Process results using specialized processors
      return ResultProcessor.processResults(
        result, 
        request.aiModel, 
        request.imageType, 
        request.bodyPart, 
        modelInfo
      );
    } catch (error) {
      console.error(`Error in ${request.imageType} analysis:`, error);
      throw error;
    }
  }

  private async callIndependentMedicalAPI(imageUrl: string, modelInfo: any): Promise<any> {
    console.log(`Calling independent medical AI API: ${modelInfo.name} at ${modelInfo.endpoint}`);
    
    try {
      const response = await fetch(modelInfo.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          image_url: imageUrl,
          model: modelInfo.name,
          analysis_type: 'medical_imaging'
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`${modelInfo.name} API error:`, errorText);
        throw new Error(`${modelInfo.name} API error: ${response.statusText}`);
      }

      const result = await response.json();
      console.log(`${modelInfo.name} API response:`, result);
      
      return result;
    } catch (error) {
      console.error(`Error calling ${modelInfo.name} API:`, error);
      throw error;
    }
  }

  private getSelectedModelInfo(aiModel: string, imageType: string, bodyPart: string) {
    return ModelRegistry.getBestModel(imageType, bodyPart, aiModel);
  }
}
