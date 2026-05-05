
export function calculateBlandAltmanMetrics(predictions: number[], references: number[]) {
  if (predictions.length !== references.length || predictions.length === 0) {
    throw new Error('Predictions and reference arrays must have the same non-zero length');
  }

  const n = predictions.length;
  const differences = predictions.map((pred, i) => pred - references[i]);
  const means = predictions.map((pred, i) => (pred + references[i]) / 2);
  
  // Calculate mean difference (bias)
  const mean_difference = differences.reduce((sum, diff) => sum + diff, 0) / n;
  
  // Calculate standard deviation of differences
  const variance = differences.reduce((sum, diff) => sum + Math.pow(diff - mean_difference, 2), 0) / (n - 1);
  const std_difference = Math.sqrt(variance);
  
  // Calculate limits of agreement (LoA)
  const upper_loa = mean_difference + 1.96 * std_difference;
  const lower_loa = mean_difference - 1.96 * std_difference;
  
  // Calculate correlation coefficient
  const pred_mean = predictions.reduce((sum, val) => sum + val, 0) / n;
  const ref_mean = references.reduce((sum, val) => sum + val, 0) / n;
  
  const numerator = predictions.reduce((sum, pred, i) => 
    sum + (pred - pred_mean) * (references[i] - ref_mean), 0);
  const pred_ss = predictions.reduce((sum, pred) => sum + Math.pow(pred - pred_mean, 2), 0);
  const ref_ss = references.reduce((sum, ref) => sum + Math.pow(ref - ref_mean, 2), 0);
  
  const correlation_coefficient = numerator / Math.sqrt(pred_ss * ref_ss);

  return {
    mean_difference,
    std_difference,
    upper_loa,
    lower_loa,
    correlation_coefficient,
    sample_size: n,
    plot_data: means.map((mean, i) => ({
      mean,
      difference: differences[i]
    }))
  };
}
