/**
 * Simplified Ensemble Methods API
 */

export interface PredictionSource {
  source: string;
  predictions: Record<string, number>;
  weight: number;
}

/**
 * Ensemble predictions from multiple sources (simplified)
 */
export const ensemblePredictions = (sources: PredictionSource[]): Record<string, number> => {
  const result: Record<string, number> = {};
  const biomarkers = new Set<string>();
  
  // Collect all biomarkers
  sources.forEach(source => {
    Object.keys(source.predictions).forEach(key => biomarkers.add(key));
  });
  
  // Weight ed average for each biomarker
  biomarkers.forEach(biomarker => {
    let weightedSum = 0;
    let totalWeight = 0;
    
    sources.forEach(source => {
      if (biomarker in source.predictions) {
        weightedSum += source.predictions[biomarker] * source.weight;
        totalWeight += source.weight;
      }
    });
    
    result[biomarker] = totalWeight > 0 ? weightedSum / totalWeight : 0;
  });
  
  return result;
};
