
/**
 * Generic signal statistics utilities (mean, skewness, etc)
 */

export function computeSkewness(arr: number[]): number {
  if (!arr.length) return 0;
  const mean = arr.reduce((a, v) => a + v, 0) / arr.length;
  const std = Math.sqrt(arr.reduce((a, v) => a + Math.pow(v - mean, 2), 0) / arr.length);
  if (std === 0) return 0;
  return (
    arr.reduce((a, v) => a + Math.pow((v - mean) / std, 3), 0) /
    arr.length
  );
}

export function mean(arr: number[]): number {
  if (!arr.length) return 0;
  return arr.reduce((a, v) => a + v, 0) / arr.length;
}
