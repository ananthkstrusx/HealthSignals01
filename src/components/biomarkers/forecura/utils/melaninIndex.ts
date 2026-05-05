
/**
 * Melanin Index (MI) calculation utility.
 */

export function computeMI(odR: number[], odB: number[]): number {
  if (!odR.length || !odB.length) return 0;
  let miArr: number[] = [];
  for (let i = 0; i < Math.min(odR.length, odB.length); i++) {
    const r = odR[i];
    const b = odB[i];
    if (r + b > 0.01) {
      miArr.push((r - b) / (r + b));
    }
  }
  if (!miArr.length) return 0;
  return miArr.reduce((a, v) => a + v, 0) / miArr.length;
}
