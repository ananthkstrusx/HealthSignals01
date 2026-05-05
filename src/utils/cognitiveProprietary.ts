
// Proprietary cognitive scoring utilities (CPI and Decline Velocity)
// Reuses existing assessment data and does NOT modify other modules.

export type DomainScores = {
  memory?: number | null;
  attention?: number | null;
  executive?: number | null;
  language?: number | null;
  visuospatial?: number | null;
  processing_speed?: number | null;
};

export interface CPIWeights {
  memory: number;
  attention: number;
  executive: number;
  language: number;
  visuospatial: number;
  processing_speed: number;
}

export const DEFAULT_CPI_WEIGHTS: CPIWeights = {
  memory: 0.25,
  attention: 0.20,
  executive: 0.20,
  language: 0.15,
  visuospatial: 0.10,
  processing_speed: 0.10,
};

// Baseline drift correction using last up-to-3 prior tests
export function computeBaselineAdjustedScores(
  current: DomainScores,
  history: Array<DomainScores>,
): DomainScores {
  const recent = history.slice(-3);
  const avg = (arr: number[]) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0);

  const adjust = (val?: number | null, key?: keyof DomainScores): number | undefined => {
    if (val == null || key == null) return undefined;
    const series = recent
      .map((h) => h[key] ?? undefined)
      .filter((x): x is number => typeof x === 'number');
    if (!series.length) return val;
    const baseline = avg(series);
    // Simple drift: pull 10% toward baseline
    return Number((val * 0.9 + baseline * 0.1).toFixed(2));
  };

  return {
    memory: adjust(current.memory, 'memory'),
    attention: adjust(current.attention, 'attention'),
    executive: adjust(current.executive, 'executive'),
    language: adjust(current.language, 'language'),
    visuospatial: adjust(current.visuospatial, 'visuospatial'),
    processing_speed: adjust(current.processing_speed, 'processing_speed'),
  };
}

export function computeCPI(
  scores: DomainScores,
  weights: CPIWeights = DEFAULT_CPI_WEIGHTS,
): number {
  const entries: Array<[keyof DomainScores, number]> = [
    ['memory', scores.memory ?? 0],
    ['attention', scores.attention ?? 0],
    ['executive', scores.executive ?? 0],
    ['language', scores.language ?? 0],
    ['visuospatial', scores.visuospatial ?? 0],
    ['processing_speed', scores.processing_speed ?? 0],
  ];
  let num = 0;
  let den = 0;
  for (const [k, v] of entries) {
    const w = (weights as any)[k] ?? 0;
    num += w * v;
    den += w;
  }
  return den > 0 ? Number((num / den).toFixed(2)) : 0;
}

// Decline Velocity: ΔCPI / ΔT (months)
export function computeDeclineVelocity(
  currentCPI: number,
  priorCPI: number,
  deltaMonths: number,
): number {
  if (!deltaMonths || deltaMonths === 0) return 0;
  return Number(((currentCPI - priorCPI) / deltaMonths).toFixed(3));
}

