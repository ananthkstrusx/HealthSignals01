import { ConditionMappingResult, MappedCondition } from './skinConditionMapper';
import { OnDeviceAnalysisResult } from './onDeviceSkinAnalysis';

export interface DermatologyDiagnosis {
  condition: string;
  confidence: number;
  description: string;
  urgency: string;
  recommendations: string[];
}

export interface GeneratedAnalysisResults {
  primaryDiagnosis: DermatologyDiagnosis;
  differentialDiagnoses: DermatologyDiagnosis[];
  overallConfidence: number;
  skinCondition: string;
  clinicalNotes: string;
  recommendations: string[];
  followUpActions: string[];
  requiresProfessionalReview: boolean;
  aiModel: string;
  processingMetadata: {
    analysisType: string;
    processingTimeMs: number;
    modelConfidence: number;
    onDevice: boolean;
  };
}

/**
 * Generate comprehensive analysis results from on-device analysis
 */
export function generateAnalysisResults(
  onDeviceResult: OnDeviceAnalysisResult,
  conditionMapping: ConditionMappingResult,
  bodyLocation: string,
  metadata?: {
    patientAge?: string;
    patientGender?: string;
    fitzpatrickType?: string;
    symptoms?: string;
    knownAllergies?: string;
  }
): GeneratedAnalysisResults {
  const { primaryCondition, differentialDiagnoses, overallConfidence, requiresProfessionalReview } = conditionMapping;

  // Generate primary diagnosis
  const primaryDiagnosis = createDiagnosis(primaryCondition, bodyLocation);

  // Generate differential diagnoses
  const diffDiagnoses = differentialDiagnoses.map(d => createDiagnosis(d, bodyLocation));

  // Generate clinical notes
  const clinicalNotes = generateClinicalNotes(
    primaryCondition,
    bodyLocation,
    metadata
  );

  // Generate recommendations
  const recommendations = generateRecommendations(
    primaryCondition,
    requiresProfessionalReview,
    metadata
  );

  // Generate follow-up actions
  const followUpActions = generateFollowUpActions(
    primaryCondition,
    requiresProfessionalReview
  );

  return {
    primaryDiagnosis,
    differentialDiagnoses: diffDiagnoses,
    overallConfidence,
    skinCondition: primaryCondition.possibleConditions[0] || primaryCondition.categoryName,
    clinicalNotes,
    recommendations,
    followUpActions,
    requiresProfessionalReview,
    aiModel: 'Forecura Skin AI (On-Device)',
    processingMetadata: {
      analysisType: 'on-device-vision-classification',
      processingTimeMs: onDeviceResult.processingTimeMs,
      modelConfidence: onDeviceResult.confidence,
      onDevice: true
    }
  };
}

/**
 * Create a diagnosis object from mapped condition
 */
function createDiagnosis(condition: MappedCondition, bodyLocation: string): DermatologyDiagnosis {
  const urgencyMap = {
    low: 'Low - Monitor',
    moderate: 'Moderate - Evaluate',
    high: 'High - Prompt Attention',
    urgent: 'Urgent - Immediate Review'
  };

  return {
    condition: condition.possibleConditions[0] || condition.categoryName,
    confidence: Math.round(condition.confidence * 100),
    description: condition.description,
    urgency: urgencyMap[condition.urgencyLevel],
    recommendations: getConditionRecommendations(condition.category, bodyLocation)
  };
}

/**
 * Get recommendations for a specific condition category
 */
function getConditionRecommendations(category: string, bodyLocation: string): string[] {
  const baseRecs: Record<string, string[]> = {
    inflammatory: [
      'Keep the affected area clean and dry',
      'Avoid irritants and harsh soaps',
      'Consider over-the-counter anti-inflammatory creams',
      'Monitor for changes in size or appearance'
    ],
    pigmented: [
      'Do not scratch or pick at the lesion',
      'Protect from sun exposure',
      'Schedule dermatologist evaluation',
      'Document with photos to track changes'
    ],
    infectious: [
      'Avoid touching or spreading to other areas',
      'Maintain good hygiene',
      'Consider antifungal or antibacterial treatment',
      'Consult healthcare provider if spreading'
    ],
    allergic: [
      'Identify and avoid potential triggers',
      'Apply cool compresses for relief',
      'Consider antihistamines for itching',
      'Seek medical attention if severe'
    ],
    vascular: [
      'Avoid trauma to the affected area',
      'Monitor for changes',
      'Consult dermatologist for evaluation',
      'Document progression with photos'
    ],
    benign: [
      'No immediate action required',
      'Monitor for any changes',
      'Routine dermatology check-up recommended',
      'Protect from sun exposure'
    ],
    normal: [
      'Continue regular skincare routine',
      'Use sun protection daily',
      'Stay hydrated',
      'Annual skin check recommended'
    ]
  };

  return baseRecs[category] || baseRecs.normal;
}

/**
 * Generate clinical notes based on analysis
 */
function generateClinicalNotes(
  condition: MappedCondition,
  bodyLocation: string,
  metadata?: {
    patientAge?: string;
    patientGender?: string;
    fitzpatrickType?: string;
    symptoms?: string;
    knownAllergies?: string;
  }
): string {
  let notes = `AI-assisted dermatology analysis performed on ${bodyLocation} region. `;
  notes += `Primary assessment suggests ${condition.categoryName.toLowerCase()}. `;
  notes += `Confidence level: ${Math.round(condition.confidence * 100)}%. `;

  if (metadata?.symptoms) {
    notes += `Patient-reported symptoms: ${metadata.symptoms}. `;
  }

  if (metadata?.patientAge) {
    notes += `Patient age: ${metadata.patientAge}. `;
  }

  if (metadata?.fitzpatrickType) {
    notes += `Fitzpatrick skin type: ${metadata.fitzpatrickType}. `;
  }

  if (metadata?.knownAllergies) {
    notes += `Known allergies: ${metadata.knownAllergies}. `;
  }

  notes += condition.urgencyLevel === 'urgent' || condition.urgencyLevel === 'high'
    ? 'Professional dermatology consultation recommended.'
    : 'Continue monitoring and follow general skincare guidelines.';

  return notes;
}

/**
 * Generate recommendations based on analysis
 */
function generateRecommendations(
  condition: MappedCondition,
  requiresProfessionalReview: boolean,
  metadata?: {
    knownAllergies?: string;
  }
): string[] {
  const recs: string[] = [];

  if (requiresProfessionalReview) {
    recs.push('Schedule appointment with a dermatologist for professional evaluation');
  }

  recs.push(...getConditionRecommendations(condition.category, ''));

  if (metadata?.knownAllergies) {
    recs.push(`Be mindful of known allergies: ${metadata.knownAllergies}`);
  }

  if (condition.urgencyLevel === 'urgent') {
    recs.unshift('⚠️ Seek medical attention within 24-48 hours');
  }

  return [...new Set(recs)]; // Remove duplicates
}

/**
 * Generate follow-up actions
 */
function generateFollowUpActions(
  condition: MappedCondition,
  requiresProfessionalReview: boolean
): string[] {
  const actions: string[] = [];

  if (requiresProfessionalReview) {
    actions.push('Book dermatologist appointment');
  }

  if (condition.urgencyLevel === 'urgent' || condition.urgencyLevel === 'high') {
    actions.push('Take follow-up photos in 3-5 days to track changes');
  } else {
    actions.push('Take follow-up photos in 1-2 weeks if condition persists');
  }

  actions.push('Save this analysis for your medical records');
  
  if (condition.category === 'pigmented') {
    actions.push('Consider full body skin check');
  }

  return actions;
}
