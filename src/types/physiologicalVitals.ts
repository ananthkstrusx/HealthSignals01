/**
 * Canonical Physiological Vitals Interface
 * Single source of truth for vitals data shared across CPHI, AcuVital One, and PhysioTrace.
 * No module should redefine these fields — import from here.
 */

export interface PhysiologicalVitals {
  heartRate: number;
  hrvSDNN: number;
  hrvRMSSD: number;
  respirationRate: number;
  pulseAmplitude: number;
  perfusionIndex?: number;
  lfPower?: number;
  hfPower?: number;
  spo2?: number;
  systolicBp?: number;
  diastolicBp?: number;
  respirationCouplingScore?: number;
}
