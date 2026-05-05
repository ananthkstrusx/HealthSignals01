/**
 * Calculate the impact of lighting conditions on biomarker accuracy
 */

export interface BiomarkerImpact {
  biomarker: string;
  baseConfidence: number;
  luxAdjustedConfidence: number;
  impactLevel: 'none' | 'low' | 'moderate' | 'high' | 'severe';
  impactDescription: string;
  recommendRetake: boolean;
}

export interface LightingImpactReport {
  overallImpact: 'minimal' | 'low' | 'moderate' | 'significant' | 'severe';
  averageConfidenceReduction: number;
  biomarkerImpacts: BiomarkerImpact[];
  recommendation: string;
  shouldRetakeScan: boolean;
}

/**
 * Biomarker sensitivity to lighting conditions
 * Higher values = more sensitive to poor lighting
 */
const BIOMARKER_LIGHT_SENSITIVITY = {
  // Highly light-sensitive (require 300+ lux)
  hemoglobin: 0.85,
  hbA1c: 0.80,
  bilirubin: 0.90,
  
  // Moderately light-sensitive (work with 200+ lux)
  total_cholesterol: 0.60,
  glucose: 0.65,
  hdl: 0.55,
  ldl: 0.55,
  triglycerides: 0.50,
  
  // Less light-sensitive (tolerate 100+ lux)
  heart_rate: 0.30,
  hrv: 0.32,
  blood_pressure: 0.35,
  systolic_bp: 0.35,
  diastolic_bp: 0.35,
  spo2: 0.40,
  oxygen_saturation: 0.40,
  respiration_rate: 0.35,
  respiratory_rate: 0.35,
  temperature: 0.28,
  
  // Research biomarkers (moderate sensitivity)
  stpi: 0.65,
  albumin: 0.60,
  creatinine: 0.70,
  urea: 0.65
};

/**
 * Calculate confidence adjustment based on lux value
 */
function calculateConfidenceMultiplier(lux: number): number {
  if (lux >= 800) return 1.0;      // Excellent - no reduction
  if (lux >= 500) return 0.98;     // Very Good - 2% reduction
  if (lux >= 300) return 0.95;     // Good - 5% reduction
  if (lux >= 200) return 0.85;     // Moderate - 15% reduction
  if (lux >= 100) return 0.70;     // Low - 30% reduction
  return 0.50;                      // Poor - 50% reduction
}

/**
 * Calculate impact level based on confidence reduction
 */
function getImpactLevel(confidenceReduction: number): BiomarkerImpact['impactLevel'] {
  if (confidenceReduction <= 2) return 'none';
  if (confidenceReduction <= 10) return 'low';
  if (confidenceReduction <= 20) return 'moderate';
  if (confidenceReduction <= 35) return 'high';
  return 'severe';
}

/**
 * Get impact description
 */
function getImpactDescription(impactLevel: BiomarkerImpact['impactLevel'], biomarker: string): string {
  switch (impactLevel) {
    case 'none':
      return 'Minimal lighting impact - reading is reliable';
    case 'low':
      return 'Slight lighting impact - reading is generally reliable';
    case 'moderate':
      return 'Moderate lighting impact - reading may have reduced accuracy';
    case 'high':
      return `Significant lighting impact - ${biomarker} reading may be less accurate`;
    case 'severe':
      return `Severe lighting impact - ${biomarker} reading reliability is compromised`;
  }
}

/**
 * Calculate lighting impact on all biomarkers
 */
export function calculateLightingImpact(
  lux: number,
  biomarkers: Record<string, any>,
  baseConfidence: number = 95
): LightingImpactReport {
  const luxMultiplier = calculateConfidenceMultiplier(lux);
  const biomarkerImpacts: BiomarkerImpact[] = [];
  
  let totalConfidenceReduction = 0;
  let highImpactCount = 0;

  // Calculate impact for each biomarker
  Object.keys(biomarkers).forEach(key => {
    const sensitivity = BIOMARKER_LIGHT_SENSITIVITY[key] || 0.5;
    
    // Calculate adjusted confidence for this biomarker
    const confidenceReduction = (1 - luxMultiplier) * sensitivity * 100;
    const adjustedConfidence = Math.max(50, baseConfidence - confidenceReduction);
    
    const impactLevel = getImpactLevel(confidenceReduction);
    
    if (impactLevel === 'high' || impactLevel === 'severe') {
      highImpactCount++;
    }
    
    totalConfidenceReduction += confidenceReduction;
    
    biomarkerImpacts.push({
      biomarker: key,
      baseConfidence,
      luxAdjustedConfidence: Math.round(adjustedConfidence),
      impactLevel,
      impactDescription: getImpactDescription(impactLevel, key),
      recommendRetake: impactLevel === 'high' || impactLevel === 'severe'
    });
  });

  const avgConfidenceReduction = totalConfidenceReduction / Object.keys(biomarkers).length;
  
  // Determine overall impact
  let overallImpact: LightingImpactReport['overallImpact'];
  if (avgConfidenceReduction <= 5) overallImpact = 'minimal';
  else if (avgConfidenceReduction <= 15) overallImpact = 'low';
  else if (avgConfidenceReduction <= 25) overallImpact = 'moderate';
  else if (avgConfidenceReduction <= 40) overallImpact = 'significant';
  else overallImpact = 'severe';

  // Generate recommendation
  let recommendation: string;
  if (lux < 200) {
    recommendation = `Critical: Lighting is too low (${lux} lux). Move to a brighter area with at least 300 lux for accurate biomarker measurements.`;
  } else if (lux < 300) {
    recommendation = `Warning: Lighting is below optimal (${lux} lux). For best accuracy, especially for Hb/HbA1c/Bilirubin, use 300+ lux lighting.`;
  } else if (lux < 500) {
    recommendation = `Good: Lighting is acceptable (${lux} lux). Results are reliable for most biomarkers.`;
  } else if (lux <= 1000) {
    recommendation = `Excellent: Lighting is optimal (${lux} lux). All biomarkers measured with high accuracy.`;
  } else {
    recommendation = `Caution: Lighting may be too bright (${lux} lux). Risk of reflections and artifacts. Consider adjusting angle or reducing lighting.`;
  }

  return {
    overallImpact,
    averageConfidenceReduction: Math.round(avgConfidenceReduction),
    biomarkerImpacts: biomarkerImpacts.sort((a, b) => 
      b.luxAdjustedConfidence - a.luxAdjustedConfidence
    ),
    recommendation,
    shouldRetakeScan: highImpactCount >= 2 || lux < 200
  };
}

/**
 * Get display color for impact level
 */
export function getImpactColor(impactLevel: BiomarkerImpact['impactLevel']): string {
  switch (impactLevel) {
    case 'none': return 'text-green-600';
    case 'low': return 'text-blue-600';
    case 'moderate': return 'text-yellow-600';
    case 'high': return 'text-orange-600';
    case 'severe': return 'text-red-600';
  }
}
