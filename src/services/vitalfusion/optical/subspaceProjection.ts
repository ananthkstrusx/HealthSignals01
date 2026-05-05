/**
 * VitalFusion AI - Spatiotemporal Signal Subspace Projection (SSP)
 * Isolates physiological signal components from structured noise by projecting
 * the pixel-signal matrix onto a cardiac-frequency subspace.
 *
 * Pipeline position: after ROI/pixel selection, before temporal filtering.
 */

const CARDIAC_LOW_HZ = 0.7;
const CARDIAC_HIGH_HZ = 4.0;
const MAX_COMPONENTS = 3;
const POWER_ITERATION_STEPS = 20;

export interface SSPResult {
  signal: number[];
  confidence: number;
  selectedComponents: number;
  totalComponents: number;
}

/**
 * Apply Spatiotemporal Subspace Projection.
 *
 * @param pixelMatrix - N pixels × T frames matrix (row-major: pixelMatrix[pixel][frame])
 * @param fps - capture frame rate
 * @returns cleaned pulse signal and quality metrics
 */
export function applySpatiotemporalSSP(
  pixelMatrix: number[][],
  fps: number = 30
): SSPResult {
  const N = pixelMatrix.length;  // pixels
  const T = pixelMatrix[0]?.length ?? 0; // frames

  if (N < 3 || T < fps) {
    // Not enough data — return mean signal
    const meanSig = new Array(T).fill(0);
    for (let t = 0; t < T; t++) {
      for (let p = 0; p < N; p++) meanSig[t] += pixelMatrix[p][t];
      meanSig[t] /= N;
    }
    return { signal: meanSig, confidence: 0, selectedComponents: 0, totalComponents: 0 };
  }

  // Step 1: Zero-mean normalize each pixel trace
  const X: number[][] = new Array(N);
  for (let p = 0; p < N; p++) {
    let mean = 0;
    for (let t = 0; t < T; t++) mean += pixelMatrix[p][t];
    mean /= T;

    let std = 0;
    for (let t = 0; t < T; t++) std += (pixelMatrix[p][t] - mean) ** 2;
    std = Math.sqrt(std / T);
    if (std < 1e-8) std = 1;

    X[p] = new Array(T);
    for (let t = 0; t < T; t++) {
      X[p][t] = (pixelMatrix[p][t] - mean) / std;
    }
  }

  // Step 2: Compute temporal covariance C = Xᵀ X / N  (T × T would be huge)
  // Instead use spatial covariance C = X Xᵀ / T  (N × N, typically small)
  // Then temporal components = Xᵀ * eigenvectors_of_C
  const numComp = Math.min(MAX_COMPONENTS, N, T);
  const components = extractComponents(X, N, T, numComp);

  // Step 3: Score each component by cardiac-band energy
  const scored: { idx: number; cardiacRatio: number; component: number[] }[] = [];
  for (let c = 0; c < components.length; c++) {
    const cardiacRatio = computeCardiacEnergy(components[c], fps);
    scored.push({ idx: c, cardiacRatio, component: components[c] });
  }

  // Select components with significant cardiac energy (>30% of total)
  const selected = scored.filter(s => s.cardiacRatio > 0.3);

  if (selected.length === 0) {
    // No clear cardiac component — return first component as fallback
    return {
      signal: components[0],
      confidence: scored[0]?.cardiacRatio ?? 0,
      selectedComponents: 0,
      totalComponents: numComp
    };
  }

  // Step 4: Reconstruct signal from selected components (weighted by cardiac ratio)
  const result = new Array(T).fill(0);
  let totalWeight = 0;
  for (const s of selected) {
    for (let t = 0; t < T; t++) {
      result[t] += s.component[t] * s.cardiacRatio;
    }
    totalWeight += s.cardiacRatio;
  }
  if (totalWeight > 0) {
    for (let t = 0; t < T; t++) result[t] /= totalWeight;
  }

  const avgConfidence = selected.reduce((s, c) => s + c.cardiacRatio, 0) / selected.length;

  console.log('🔬 SSP:', {
    pixels: N,
    frames: T,
    componentsExtracted: numComp,
    cardiacComponents: selected.length,
    confidence: avgConfidence.toFixed(3)
  });

  return {
    signal: result,
    confidence: avgConfidence,
    selectedComponents: selected.length,
    totalComponents: numComp
  };
}

/**
 * Extract principal temporal components using spatial covariance + power iteration.
 */
function extractComponents(X: number[][], N: number, T: number, numComp: number): number[][] {
  // Spatial covariance: C = X Xᵀ / T  (N × N)
  const C: number[][] = new Array(N);
  for (let i = 0; i < N; i++) {
    C[i] = new Array(N).fill(0);
    for (let j = i; j < N; j++) {
      let dot = 0;
      for (let t = 0; t < T; t++) dot += X[i][t] * X[j][t];
      dot /= T;
      C[i][j] = dot;
      C[j][i] = dot;
    }
  }

  const eigenvectors: number[][] = [];
  const deflatedC = C.map(row => [...row]);

  for (let comp = 0; comp < numComp; comp++) {
    // Power iteration
    let v = new Array(N);
    for (let i = 0; i < N; i++) v[i] = Math.random() - 0.5;

    for (let iter = 0; iter < POWER_ITERATION_STEPS; iter++) {
      // w = C * v
      const w = new Array(N).fill(0);
      for (let i = 0; i < N; i++) {
        for (let j = 0; j < N; j++) {
          w[i] += deflatedC[i][j] * v[j];
        }
      }
      // Normalize
      let norm = 0;
      for (let i = 0; i < N; i++) norm += w[i] ** 2;
      norm = Math.sqrt(norm);
      if (norm < 1e-10) break;
      for (let i = 0; i < N; i++) v[i] = w[i] / norm;
    }

    eigenvectors.push(v);

    // Deflate: C = C - λ * v * vᵀ  (λ = vᵀCv)
    let eigenvalue = 0;
    for (let i = 0; i < N; i++) {
      let cv = 0;
      for (let j = 0; j < N; j++) cv += deflatedC[i][j] * v[j];
      eigenvalue += v[i] * cv;
    }
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N; j++) {
        deflatedC[i][j] -= eigenvalue * v[i] * v[j];
      }
    }
  }

  // Convert spatial eigenvectors to temporal components: comp = Xᵀ * eigvec
  const components: number[][] = [];
  for (const ev of eigenvectors) {
    const comp = new Array(T).fill(0);
    for (let t = 0; t < T; t++) {
      for (let p = 0; p < N; p++) {
        comp[t] += X[p][t] * ev[p];
      }
    }
    // Normalize
    let norm = 0;
    for (let t = 0; t < T; t++) norm += comp[t] ** 2;
    norm = Math.sqrt(norm);
    if (norm > 1e-10) {
      for (let t = 0; t < T; t++) comp[t] /= norm;
    }
    components.push(comp);
  }

  return components;
}

/**
 * Compute fraction of signal energy in the cardiac frequency band.
 */
function computeCardiacEnergy(signal: number[], fps: number): number {
  const n = signal.length;
  if (n < 4) return 0;

  // Simple DFT power spectrum (only need magnitude, not phase)
  const halfN = Math.floor(n / 2);
  let totalPower = 0;
  let cardiacPower = 0;

  for (let k = 1; k < halfN; k++) {
    let re = 0, im = 0;
    const freq = (k * fps) / n;

    for (let t = 0; t < n; t++) {
      const angle = (2 * Math.PI * k * t) / n;
      re += signal[t] * Math.cos(angle);
      im -= signal[t] * Math.sin(angle);
    }

    const power = re * re + im * im;
    totalPower += power;

    if (freq >= CARDIAC_LOW_HZ && freq <= CARDIAC_HIGH_HZ) {
      cardiacPower += power;
    }
  }

  return totalPower > 0 ? cardiacPower / totalPower : 0;
}
