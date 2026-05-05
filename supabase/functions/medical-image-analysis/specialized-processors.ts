
import { AnalysisResult } from './types.ts';

export class SpecializedProcessors {
  
  static processCheXNetResults(result: any, confidence: number): AnalysisResult {
    console.log('Processing CheXNet results:', result);
    
    const findings = `CheXNet chest X-ray analysis completed with ${confidence.toFixed(1)}% confidence. This model is specifically trained on the ChestX-ray14 dataset for detecting 14 different thoracic pathologies.`;
    
    const detectedConditions = this.extractChestPathologies(result);
    const recommendations = this.getChestXrayRecommendations();
    
    return {
      findings,
      confidence_score: confidence,
      detected_conditions: detectedConditions,
      recommendations,
      ai_model_used: 'CheXNet',
      raw_predictions: result
    };
  }

  static processCOVIDNetResults(result: any, confidence: number): AnalysisResult {
    console.log('Processing COVID-Net results:', result);
    
    const findings = `COVID-Net analysis completed with ${confidence.toFixed(1)}% confidence. This model specializes in detecting COVID-19 manifestations in chest imaging.`;
    
    const detectedConditions = this.extractCOVIDFindings(result);
    const recommendations = this.getCOVIDRecommendations(detectedConditions);
    
    return {
      findings,
      confidence_score: confidence,
      detected_conditions: detectedConditions,
      recommendations,
      ai_model_used: 'COVID-Net',
      raw_predictions: result
    };
  }

  static processDeepMedicResults(result: any, confidence: number): AnalysisResult {
    console.log('Processing DeepMedic MRI results:', result);
    
    const findings = `DeepMedic MRI analysis completed with ${confidence.toFixed(1)}% confidence. This model specializes in brain lesion segmentation and detection in MRI scans.`;
    
    const detectedConditions = this.extractMRIFindings(result);
    const recommendations = this.getMRIRecommendations();
    
    return {
      findings,
      confidence_score: confidence,
      detected_conditions: detectedConditions,
      recommendations,
      ai_model_used: 'DeepMedic',
      raw_predictions: result
    };
  }

  static processSonoNetResults(result: any, confidence: number): AnalysisResult {
    console.log('Processing SonoNet ultrasound results:', result);
    
    const findings = `SonoNet ultrasound analysis completed with ${confidence.toFixed(1)}% confidence. This model is specialized for ultrasound image analysis across various anatomical regions.`;
    
    const detectedConditions = this.extractUltrasoundFindings(result);
    const recommendations = this.getUltrasoundRecommendations();
    
    return {
      findings,
      confidence_score: confidence,
      detected_conditions: detectedConditions,
      recommendations,
      ai_model_used: 'SonoNet',
      raw_predictions: result
    };
  }

  static processHistoQCResults(result: any, confidence: number): AnalysisResult {
    console.log('Processing HistoQC pathology results:', result);
    
    const findings = `HistoQC pathology analysis completed with ${confidence.toFixed(1)}% confidence. This model provides quality control assessment for histopathology images.`;
    
    const detectedConditions = this.extractPathologyFindings(result);
    const recommendations = this.getPathologyRecommendations();
    
    return {
      findings,
      confidence_score: confidence,
      detected_conditions: detectedConditions,
      recommendations,
      ai_model_used: 'HistoQC',
      raw_predictions: result
    };
  }

  static processMONAIResults(result: any, confidence: number, imageType: string): AnalysisResult {
    console.log('Processing MONAI universal results:', result);
    
    const findings = `MONAI universal medical imaging analysis completed with ${confidence.toFixed(1)}% confidence. This framework provides comprehensive analysis across multiple imaging modalities.`;
    
    const detectedConditions = this.extractUniversalFindings(result, imageType);
    const recommendations = this.getUniversalRecommendations(imageType);
    
    return {
      findings,
      confidence_score: confidence,
      detected_conditions: detectedConditions,
      recommendations,
      ai_model_used: 'MONAI',
      raw_predictions: result
    };
  }

  // Helper methods for extracting findings
  private static extractChestPathologies(result: any): string[] {
    const pathologies = ['Atelectasis', 'Cardiomegaly', 'Effusion', 'Infiltration', 'Mass', 'Nodule', 'Pneumonia', 'Pneumothorax'];
    const detected: string[] = [];
    
    if (Array.isArray(result)) {
      const topPredictions = result.slice(0, 3);
      topPredictions.forEach(pred => {
        if (pred.label && pred.score > 0.3) {
          detected.push(pred.label);
        }
      });
    }
    
    return detected.length > 0 ? detected : ['Analysis completed - Professional review recommended'];
  }

  private static extractCOVIDFindings(result: any): string[] {
    if (Array.isArray(result) && result.length > 0) {
      const topResult = result[0];
      if (topResult.label && topResult.label.toLowerCase().includes('covid')) {
        return ['Possible COVID-19 manifestations detected', topResult.label];
      }
    }
    return ['COVID-19 screening completed'];
  }

  private static extractMRIFindings(result: any): string[] {
    return ['MRI analysis completed', 'Brain structure assessment performed'];
  }

  private static extractUltrasoundFindings(result: any): string[] {
    return ['Ultrasound analysis completed', 'Image quality assessed'];
  }

  private static extractPathologyFindings(result: any): string[] {
    return ['Histopathology analysis completed', 'Tissue structure evaluated'];
  }

  private static extractUniversalFindings(result: any, imageType: string): string[] {
    return [`${imageType.toUpperCase()} analysis completed`, 'Universal AI assessment performed'];
  }

  // Helper methods for recommendations
  private static getChestXrayRecommendations(): string[] {
    return [
      'Clinical correlation with patient symptoms recommended',
      'Consider follow-up imaging if abnormalities detected',
      'Radiologist review for definitive diagnosis',
      'Compare with previous chest imaging if available'
    ];
  }

  private static getCOVIDRecommendations(conditions: string[]): string[] {
    const baseRecommendations = [
      'Clinical correlation with COVID-19 symptoms',
      'Consider RT-PCR testing if not already performed',
      'Follow institutional COVID-19 protocols'
    ];
    
    if (conditions.some(c => c.toLowerCase().includes('covid'))) {
      baseRecommendations.push('Immediate isolation precautions recommended');
    }
    
    return baseRecommendations;
  }

  private static getMRIRecommendations(): string[] {
    return [
      'Neurologist or radiologist interpretation required',
      'Clinical correlation with neurological symptoms',
      'Consider contrast-enhanced sequences if indicated',
      'Follow-up MRI may be needed for monitoring'
    ];
  }

  private static getUltrasoundRecommendations(): string[] {
    return [
      'Real-time ultrasound interpretation preferred',
      'Clinical correlation with physical examination',
      'Consider additional imaging modalities if needed',
      'Sonographer or radiologist review recommended'
    ];
  }

  private static getPathologyRecommendations(): string[] {
    return [
      'Pathologist review mandatory for diagnosis',
      'Clinical correlation with patient history',
      'Additional staining may be required',
      'Molecular testing consideration if applicable'
    ];
  }

  private static getUniversalRecommendations(imageType: string): string[] {
    return [
      `Specialist review for ${imageType} interpretation`,
      'Multi-disciplinary team consultation if complex',
      'Clinical correlation strongly recommended',
      'Consider additional imaging if clinically indicated'
    ];
  }
}
