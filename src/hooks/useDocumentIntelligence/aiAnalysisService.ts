
import { extractDates, extractMeasurements, extractNames } from './textUtils';
import {
  analyzeVaccinationRecord,
  analyzeLabReport,
  analyzePrescription,
  analyzeMedicalRecord,
  analyzeImagingReport,
  analyzeGenericDocument
} from './documentAnalyzers';

interface DocumentMetadata {
  documentType: string;
  description: string;
  priority: 'low' | 'medium' | 'high';
  category: string;
}

export const performAIAnalysis = async (ocrResult: any, metadata: DocumentMetadata): Promise<any> => {
  const startTime = Date.now();
  
  const documentAnalysis = analyzeDocumentContent(ocrResult.text, metadata.documentType);
  const dates = extractDates(ocrResult.text);
  const measurements = extractMeasurements(ocrResult.text);
  const names = extractNames(ocrResult.text);
  
  const processingTime = Date.now() - startTime;
  
  return {
    classification: {
      documentType: metadata.documentType,
      category: metadata.category,
      confidence: documentAnalysis.confidence
    },
    clinicalTerms: documentAnalysis.clinicalTerms,
    entities: {
      names,
      dates,
      measurements: documentAnalysis.measurements || measurements
    },
    documentSpecificData: documentAnalysis.specificData,
    processingTime,
    // Include actual counts from OCR
    wordCount: ocrResult.wordCount,
    pageCount: ocrResult.estimatedPages
  };
};

export const analyzeDocumentContent = (text: string, documentType: string) => {
  const lowerText = text.toLowerCase();
  
  switch (documentType) {
    case 'immunization':
    case 'vaccination':
      return analyzeVaccinationRecord(text, lowerText);
    case 'lab_report':
      return analyzeLabReport(text, lowerText);
    case 'prescription':
      return analyzePrescription(text, lowerText);
    case 'medical_record':
      return analyzeMedicalRecord(text, lowerText);
    case 'imaging_report':
      return analyzeImagingReport(text, lowerText);
    default:
      return analyzeGenericDocument(text, lowerText);
  }
};

export const extractStructuredData = async (analysisResult: any): Promise<any> => {
  const documentType = analysisResult.classification.documentType;
  
  const baseData = {
    textContent: {
      confidence: analysisResult.classification.confidence,
      pages: analysisResult.pageCount || 1,
      words: analysisResult.wordCount || 0,
      fullText: analysisResult.entities.measurements?.map((m: any) => m.value).join('\n') || ''
    },
    documentType,
    extractedEntities: {
      names: analysisResult.entities.names,
      dates: analysisResult.entities.dates,
      measurements: analysisResult.entities.measurements
    },
    clinicalTerms: analysisResult.clinicalTerms,
    recommendations: getDocumentTypeRecommendations(documentType),
    structuredData: analysisResult.documentSpecificData || {}
  };

  return baseData;
};

export const getDocumentTypeRecommendations = (documentType: string) => {
  switch (documentType) {
    case 'immunization':
    case 'vaccination':
      return [
        "Verify vaccination dates and schedule follow-ups if needed",
        "Add to immunization record",
        "Check for any adverse reactions noted"
      ];
    case 'lab_report':
      return [
        "Review extracted lab values for accuracy",
        "Compare with reference ranges",
        "Consider follow-up based on results"
      ];
    case 'prescription':
      return [
        "Verify medication names and dosages",
        "Check for drug interactions",
        "Add to medication list"
      ];
    default:
      return [
        "Review extracted data for accuracy",
        "Verify patient information",
        "File in appropriate medical record section"
      ];
  }
};
