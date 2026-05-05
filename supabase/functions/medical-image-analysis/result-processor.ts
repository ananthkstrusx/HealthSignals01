
import { AnalysisResult } from './types.ts';
import { SpecializedProcessors } from './specialized-processors.ts';

export class ResultProcessor {
  static processResults(result: any, aiModel: string, imageType: string, bodyPart: string, modelInfo: any): AnalysisResult {
    console.log(`Processing results for model: ${modelInfo.name}, type: ${imageType}, part: ${bodyPart}`);
    
    // Extract confidence from results
    const confidence = this.extractConfidence(result);
    
    // Route to specialized processors based on model
    switch (modelInfo.name) {
      case 'CheXNet':
        return SpecializedProcessors.processCheXNetResults(result, confidence);
      
      case 'COVID-Net':
        return SpecializedProcessors.processCOVIDNetResults(result, confidence);
      
      case 'DeepMedic':
        return SpecializedProcessors.processDeepMedicResults(result, confidence);
      
      case 'SonoNet':
        return SpecializedProcessors.processSonoNetResults(result, confidence);
      
      case 'HistoQC':
        return SpecializedProcessors.processHistoQCResults(result, confidence);
      
      case 'MONAI':
        return SpecializedProcessors.processMONAIResults(result, confidence, imageType);
      
      case 'Clara/TAO':
        return this.processClaraTAOResults(result, confidence, imageType);
      
      default:
        // Handle legacy models and fallbacks
        if (imageType === 'x-ray' && bodyPart.toLowerCase().includes('chest')) {
          return this.processChestXrayResults(result, aiModel);
        } else {
          return this.processGeneralMedicalResults(result, imageType, bodyPart, aiModel);
        }
    }
  }

  private static extractConfidence(result: any): number {
    if (Array.isArray(result) && result.length > 0 && result[0].score) {
      return result[0].score * 100;
    }
    return 75; // Default confidence for successful analysis
  }

  private static processClaraTAOResults(result: any, confidence: number, imageType: string): AnalysisResult {
    return {
      findings: `NVIDIA Clara/TAO analysis completed with ${confidence.toFixed(1)}% confidence. This comprehensive AI framework provides advanced medical imaging analysis across multiple modalities.`,
      confidence_score: confidence,
      detected_conditions: [`${imageType.toUpperCase()} analysis completed`, 'Clara/TAO comprehensive assessment'],
      recommendations: [
        'Specialist interpretation recommended',
        'Clinical correlation with patient history',
        'Consider multi-modal imaging approach',
        'Follow-up as clinically indicated'
      ],
      ai_model_used: 'Clara/TAO',
      raw_predictions: result
    };
  }

  static processChestXrayResults(result: any, aiModel: string): AnalysisResult {
    console.log('Processing chest X-ray results:', result);
    
    // Handle different response formats
    let predictions: any[] = [];
    
    if (Array.isArray(result)) {
      predictions = result;
    } else if (result && typeof result === 'object') {
      // Handle single prediction or nested object
      if (result.label && typeof result.score !== 'undefined') {
        predictions = [result];
      } else if (result.predictions && Array.isArray(result.predictions)) {
        predictions = result.predictions;
      } else {
        console.log('Unexpected result format, creating fallback response');
        return this.createFallbackResult(aiModel, 'chest X-ray', result);
      }
    } else {
      console.log('No valid predictions found, creating fallback response');
      return this.createFallbackResult(aiModel, 'chest X-ray', result);
    }

    if (predictions.length === 0) {
      return this.createFallbackResult(aiModel, 'chest X-ray', result);
    }

    // Sort predictions by confidence
    predictions.sort((a, b) => (b.score || 0) - (a.score || 0));
    const topPrediction = predictions[0];

    // Look for medical-related terms in the predictions
    const medicalTerms = ['normal', 'abnormal', 'pneumonia', 'lung', 'chest', 'respiratory', 'disease', 'healthy'];
    const medicalPrediction = predictions.find(p => 
      medicalTerms.some(term => p.label && p.label.toLowerCase().includes(term))
    ) || topPrediction;

    const confidence = medicalPrediction.score * 100;
    
    let findings = '';
    const detectedConditions: string[] = [];
    const recommendations: string[] = [];

    // Analyze the prediction label for medical insights
    const label = medicalPrediction.label.toLowerCase();
    
    if (label.includes('normal') || label.includes('healthy')) {
      findings = `Chest X-ray analysis completed with ${confidence.toFixed(1)}% confidence. The image appears to show normal chest anatomy with no obvious abnormalities detected by the AI model.`;
      detectedConditions.push('Normal Chest X-ray');
      recommendations.push('Continue routine healthcare monitoring', 'Maintain healthy lifestyle habits');
    } else if (label.includes('pneumonia') || label.includes('lung') || label.includes('respiratory')) {
      findings = `Chest X-ray analysis detected potential respiratory-related findings with ${confidence.toFixed(1)}% confidence. The AI identified patterns that may warrant further clinical evaluation.`;
      detectedConditions.push('Potential Respiratory Findings');
      recommendations.push('Clinical correlation recommended', 'Consider consultation with healthcare provider', 'Follow-up imaging may be indicated');
    } else {
      findings = `Chest X-ray analysis completed with ${confidence.toFixed(1)}% confidence. The AI model classified the image as: ${medicalPrediction.label}. Clinical interpretation by a qualified radiologist is recommended.`;
      detectedConditions.push(medicalPrediction.label);
      recommendations.push('Professional medical interpretation required', 'Clinical correlation advised', 'Consider additional imaging if clinically indicated');
    }

    return {
      findings,
      confidence_score: confidence,
      detected_conditions: detectedConditions,
      recommendations,
      ai_model_used: aiModel,
      raw_predictions: predictions.slice(0, 5) // Top 5 predictions
    };
  }

  static processGeneralMedicalResults(result: any, imageType: string, bodyPart: string, aiModel: string): AnalysisResult {
    console.log('Processing general medical results:', result);
    
    if (Array.isArray(result) && result.length > 0) {
      // Sort by confidence
      result.sort((a, b) => (b.score || 0) - (a.score || 0));
      const topPrediction = result[0];
      const confidence = topPrediction.score * 100;

      return {
        findings: `${imageType} analysis of ${bodyPart} completed using ${aiModel}. Top classification: ${topPrediction.label} with ${confidence.toFixed(1)}% confidence. This is a general image classification analysis and should be interpreted by a qualified medical professional.`,
        confidence_score: confidence,
        detected_conditions: [topPrediction.label],
        recommendations: [
          'Clinical correlation strongly recommended',
          'Consult with appropriate medical specialist',
          'Professional medical interpretation required',
          'Consider additional imaging if clinically indicated'
        ],
        ai_model_used: aiModel,
        raw_predictions: result.slice(0, 5) // Top 5 predictions
      };
    }

    return this.createFallbackResult(aiModel, `${imageType} of ${bodyPart}`, result);
  }

  private static createFallbackResult(aiModel: string, analysisType: string, rawResult: any): AnalysisResult {
    return {
      findings: `${analysisType} analysis attempted using ${aiModel}. The AI model processed the image but the results require professional medical interpretation. Please consult with a qualified healthcare provider for proper diagnosis.`,
      confidence_score: 50,
      detected_conditions: ['Analysis Completed - Professional Review Needed'],
      recommendations: [
        'Professional medical interpretation required',
        'Clinical correlation strongly recommended',
        'Consult with qualified healthcare provider',
        'Consider additional imaging if clinically indicated'
      ],
      ai_model_used: aiModel,
      raw_predictions: rawResult
    };
  }
}
