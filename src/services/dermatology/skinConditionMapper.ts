import { SkinClassificationResult } from './onDeviceSkinAnalysis';

// Skin condition taxonomy for mapping vision model outputs
export const CONDITION_TAXONOMY = {
  inflammatory: {
    name: 'Inflammatory Conditions',
    conditions: ['eczema', 'psoriasis', 'dermatitis', 'rosacea', 'acne'],
    keywords: ['red', 'inflamed', 'rash', 'irritation', 'swelling']
  },
  pigmented: {
    name: 'Pigmented Lesions',
    conditions: ['melanoma', 'nevus', 'lentigo', 'seborrheic keratosis', 'hyperpigmentation'],
    keywords: ['dark', 'brown', 'black', 'spot', 'mole', 'pigment']
  },
  infectious: {
    name: 'Infectious Conditions',
    conditions: ['fungal infection', 'bacterial infection', 'viral warts', 'herpes', 'impetigo'],
    keywords: ['infection', 'fungal', 'bacterial', 'viral', 'contagious']
  },
  allergic: {
    name: 'Allergic Reactions',
    conditions: ['urticaria', 'contact dermatitis', 'drug eruption', 'angioedema'],
    keywords: ['allergic', 'hives', 'reaction', 'itchy', 'swollen']
  },
  vascular: {
    name: 'Vascular Conditions',
    conditions: ['hemangioma', 'telangiectasia', 'purpura', 'vasculitis'],
    keywords: ['blood', 'vessel', 'vascular', 'purple', 'bruise']
  },
  benign: {
    name: 'Benign Growths',
    conditions: ['sebaceous cyst', 'lipoma', 'skin tag', 'dermatofibroma'],
    keywords: ['growth', 'lump', 'bump', 'cyst', 'benign']
  },
  normal: {
    name: 'Normal Skin',
    conditions: ['healthy skin', 'normal variation'],
    keywords: ['normal', 'healthy', 'clear']
  }
};

// Body location specific condition likelihood
const BODY_LOCATION_WEIGHTS: Record<string, Record<string, number>> = {
  face: { inflammatory: 1.3, pigmented: 1.2, allergic: 1.1 },
  scalp: { inflammatory: 1.4, infectious: 1.3 },
  neck: { pigmented: 1.2, allergic: 1.1 },
  chest: { inflammatory: 1.2, pigmented: 1.1 },
  back: { inflammatory: 1.3, pigmented: 1.2 },
  arms: { inflammatory: 1.2, allergic: 1.3 },
  hands: { inflammatory: 1.4, infectious: 1.2, allergic: 1.3 },
  legs: { vascular: 1.3, inflammatory: 1.1 },
  feet: { infectious: 1.4, inflammatory: 1.2 },
  groin: { infectious: 1.4, inflammatory: 1.2 },
  abdomen: { allergic: 1.2, inflammatory: 1.1 }
};

export interface MappedCondition {
  category: string;
  categoryName: string;
  possibleConditions: string[];
  confidence: number;
  urgencyLevel: 'low' | 'moderate' | 'high' | 'urgent';
  description: string;
}

export interface ConditionMappingResult {
  primaryCondition: MappedCondition;
  differentialDiagnoses: MappedCondition[];
  overallConfidence: number;
  requiresProfessionalReview: boolean;
}

/**
 * Map vision model classifications to dermatology conditions
 */
export function mapToSkinConditions(
  classifications: SkinClassificationResult[],
  bodyLocation: string,
  symptoms?: string
): ConditionMappingResult {
  // Analyze the classification labels for skin-related keywords
  const categoryScores = calculateCategoryScores(classifications, bodyLocation, symptoms);
  
  // Sort categories by score
  const sortedCategories = Object.entries(categoryScores)
    .sort(([, a], [, b]) => b - a);

  // Create primary condition
  const primaryCategory = sortedCategories[0];
  const taxonomy = CONDITION_TAXONOMY[primaryCategory[0] as keyof typeof CONDITION_TAXONOMY];
  
  const primaryCondition: MappedCondition = {
    category: primaryCategory[0],
    categoryName: taxonomy?.name || 'Unknown Category',
    possibleConditions: taxonomy?.conditions.slice(0, 3) || [],
    confidence: Math.min(primaryCategory[1], 0.95),
    urgencyLevel: determineUrgency(primaryCategory[0], primaryCategory[1]),
    description: generateDescription(primaryCategory[0], bodyLocation)
  };

  // Create differential diagnoses from other categories
  const differentialDiagnoses: MappedCondition[] = sortedCategories
    .slice(1, 4)
    .filter(([, score]) => score > 0.1)
    .map(([category, score]) => {
      const catTaxonomy = CONDITION_TAXONOMY[category as keyof typeof CONDITION_TAXONOMY];
      return {
        category,
        categoryName: catTaxonomy?.name || 'Unknown',
        possibleConditions: catTaxonomy?.conditions.slice(0, 2) || [],
        confidence: Math.min(score, 0.85),
        urgencyLevel: determineUrgency(category, score),
        description: generateDescription(category, bodyLocation)
      };
    });

  // Calculate overall confidence
  const overallConfidence = Math.min(
    primaryCondition.confidence * 0.7 + 
    (differentialDiagnoses[0]?.confidence || 0) * 0.2 +
    0.1,
    0.92
  );

  // Determine if professional review is needed
  const requiresProfessionalReview = 
    primaryCondition.urgencyLevel === 'urgent' ||
    primaryCondition.urgencyLevel === 'high' ||
    overallConfidence < 0.5 ||
    primaryCategory[0] === 'pigmented';

  return {
    primaryCondition,
    differentialDiagnoses,
    overallConfidence,
    requiresProfessionalReview
  };
}

/**
 * Calculate category scores based on classifications
 */
function calculateCategoryScores(
  classifications: SkinClassificationResult[],
  bodyLocation: string,
  symptoms?: string
): Record<string, number> {
  const scores: Record<string, number> = {
    inflammatory: 0.15,
    pigmented: 0.1,
    infectious: 0.1,
    allergic: 0.1,
    vascular: 0.05,
    benign: 0.1,
    normal: 0.2
  };

  // Analyze classification labels for keywords
  for (const classification of classifications) {
    const label = classification.label.toLowerCase();
    const score = classification.score;

    for (const [category, taxonomy] of Object.entries(CONDITION_TAXONOMY)) {
      for (const keyword of taxonomy.keywords) {
        if (label.includes(keyword)) {
          scores[category] += score * 0.5;
        }
      }
    }
  }

  // Apply body location weights
  const locationKey = bodyLocation.toLowerCase();
  const locationWeights = BODY_LOCATION_WEIGHTS[locationKey] || {};
  for (const [category, weight] of Object.entries(locationWeights)) {
    if (scores[category]) {
      scores[category] *= weight;
    }
  }

  // Apply symptom-based adjustments
  if (symptoms) {
    const symptomsLower = symptoms.toLowerCase();
    if (symptomsLower.includes('itch')) scores.allergic *= 1.3;
    if (symptomsLower.includes('pain')) scores.inflammatory *= 1.2;
    if (symptomsLower.includes('spread')) scores.infectious *= 1.3;
    if (symptomsLower.includes('bleed')) scores.pigmented *= 1.4;
    if (symptomsLower.includes('growing')) scores.pigmented *= 1.3;
  }

  // Normalize scores
  const total = Object.values(scores).reduce((a, b) => a + b, 0);
  for (const key of Object.keys(scores)) {
    scores[key] = scores[key] / total;
  }

  return scores;
}

/**
 * Determine urgency level based on category and confidence
 */
function determineUrgency(
  category: string,
  confidence: number
): 'low' | 'moderate' | 'high' | 'urgent' {
  // Pigmented lesions with high confidence need urgent review
  if (category === 'pigmented' && confidence > 0.6) return 'urgent';
  if (category === 'pigmented') return 'high';
  
  // Infectious conditions need timely treatment
  if (category === 'infectious' && confidence > 0.5) return 'high';
  if (category === 'infectious') return 'moderate';
  
  // Inflammatory with high confidence
  if (category === 'inflammatory' && confidence > 0.7) return 'moderate';
  
  // Allergic reactions can be urgent
  if (category === 'allergic' && confidence > 0.7) return 'high';
  if (category === 'allergic') return 'moderate';
  
  // Normal and benign are low priority
  if (category === 'normal' || category === 'benign') return 'low';
  
  return 'moderate';
}

/**
 * Generate description for a category
 */
function generateDescription(category: string, bodyLocation: string): string {
  const descriptions: Record<string, string> = {
    inflammatory: `Inflammatory skin changes observed on the ${bodyLocation}. These may include redness, swelling, or irritation patterns.`,
    pigmented: `Pigmented lesion detected on the ${bodyLocation}. Professional evaluation recommended to rule out concerning changes.`,
    infectious: `Possible infectious skin condition on the ${bodyLocation}. May require antimicrobial treatment.`,
    allergic: `Signs consistent with allergic skin reaction on the ${bodyLocation}. Consider recent exposures or triggers.`,
    vascular: `Vascular skin changes noted on the ${bodyLocation}. May be related to blood vessel changes.`,
    benign: `Benign skin finding on the ${bodyLocation}. Typically does not require immediate intervention.`,
    normal: `Skin appears within normal limits on the ${bodyLocation}. No concerning features identified.`
  };

  return descriptions[category] || `Skin analysis completed for ${bodyLocation} area.`;
}
