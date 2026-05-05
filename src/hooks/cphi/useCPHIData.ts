/**
 * CPHI React Hooks — Real data with demo fallback
 * Integrates: AcuVital Store, Longitudinal Baseline, PhysioTrace
 */

import { useState, useEffect } from 'react';
import { runCPHIPipeline, CPHIPipelineResult } from '@/services/cphi';
import {
  getLatestUserCPHI,
  getRecentPatientScans,
  getPopulationCPHI,
  getWorkforceCPHI,
  CPHIPatientRecord,
  CPHIWorkerRecord,
} from '@/services/cphi/cphiDataService';
import { LongitudinalBaselineResult } from '@/services/vitals/longitudinalBaselineEngine';
import { PTIState, getDefaultPTIState } from '@/services/pti/ptiReasoningEngine';

// ── Demo fallback generators ──

function getDemoPatientResult(): CPHIPipelineResult {
  return runCPHIPipeline({
    heartRate: 74, hrvSDNN: 52, hrvRMSSD: 38,
    respirationRate: 16, pulseAmplitude: 2.1,
    perfusionIndex: 0.9, baselineDeviationMagnitude: 0.12,
  });
}

function getDemoPatientRecords(): CPHIPatientRecord[] {
  const demoVitals = [
    { hr: 78, hrv: 48, rr: 17, amp: 1.8, pi: 0.8 },
    { hr: 92, hrv: 28, rr: 22, amp: 1.2, pi: 0.5 },
    { hr: 68, hrv: 65, rr: 14, amp: 2.5, pi: 1.1 },
    { hr: 88, hrv: 22, rr: 20, amp: 1.0, pi: 0.4 },
    { hr: 65, hrv: 72, rr: 15, amp: 2.8, pi: 1.3 },
  ];
  return demoVitals.map((v, i) => ({
    userId: `demo-${i + 1}`,
    scanId: `demo-scan-${i + 1}`,
    scanTimestamp: new Date(Date.now() - i * 3600000).toISOString(),
    pipelineResult: runCPHIPipeline({
      heartRate: v.hr, hrvSDNN: v.hrv, hrvRMSSD: v.hrv * 0.7,
      respirationRate: v.rr, pulseAmplitude: v.amp, perfusionIndex: v.pi,
    }),
  }));
}

function getDemoPopulation(): CPHIPipelineResult[] {
  const results: CPHIPipelineResult[] = [];
  for (let i = 0; i < 200; i++) {
    const hr = 55 + Math.random() * 45;
    const sdnn = 15 + Math.random() * 80;
    results.push(runCPHIPipeline({
      heartRate: hr, hrvSDNN: sdnn, hrvRMSSD: sdnn * 0.7,
      respirationRate: 10 + Math.random() * 16,
      pulseAmplitude: 0.5 + Math.random() * 3,
      perfusionIndex: 0.3 + Math.random() * 1.5,
    }));
  }
  return results;
}

function getDemoWorkers(): CPHIWorkerRecord[] {
  const roles = ['Transport', 'Industrial', 'Elder Care'];
  const shifts = ['Morning', 'Day', 'Night', 'Afternoon'];
  return getDemoPatientRecords().map((r, i) => ({
    ...r,
    role: roles[i % 3],
    shift: shifts[i % 4],
    cleared: r.pipelineResult.cphi.score >= 55,
  }));
}

// ── Hooks ──

export function usePatientCPHI(userId?: string) {
  const [result, setResult] = useState<CPHIPipelineResult | null>(null);
  const [longitudinalBaseline, setLongitudinalBaseline] = useState<LongitudinalBaselineResult | undefined>();
  const [physioTraceState, setPhysioTraceState] = useState<PTIState | undefined>();
  const [isLoading, setIsLoading] = useState(true);
  const [isDemoMode, setIsDemoMode] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setIsLoading(true);
      if (userId) {
        const real = await getLatestUserCPHI(userId);
        if (!cancelled) {
          if (real) {
            setResult(real.pipelineResult);
            setLongitudinalBaseline(real.longitudinalBaseline);
            setPhysioTraceState(real.physioTraceState);
            setIsDemoMode(false);
          } else {
            setResult(getDemoPatientResult());
            setLongitudinalBaseline(undefined);
            setPhysioTraceState(getDefaultPTIState());
            setIsDemoMode(true);
          }
        }
      } else {
        setResult(getDemoPatientResult());
        setLongitudinalBaseline(undefined);
        setPhysioTraceState(getDefaultPTIState());
        setIsDemoMode(true);
      }
      if (!cancelled) setIsLoading(false);
    })();
    return () => { cancelled = true; };
  }, [userId]);

  return { result, longitudinalBaseline, physioTraceState, isLoading, isDemoMode };
}

export function useClinicianPatients() {
  const [patients, setPatients] = useState<CPHIPatientRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDemoMode, setIsDemoMode] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setIsLoading(true);
      const real = await getRecentPatientScans(20);
      if (!cancelled) {
        if (real.length > 0) {
          setPatients(real);
          setIsDemoMode(false);
        } else {
          setPatients(getDemoPatientRecords());
          setIsDemoMode(true);
        }
        setIsLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  return { patients, isLoading, isDemoMode };
}

export function usePopulationCPHI() {
  const [population, setPopulation] = useState<CPHIPipelineResult[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDemoMode, setIsDemoMode] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setIsLoading(true);
      const real = await getPopulationCPHI(500);
      if (!cancelled) {
        if (real.length > 0) {
          setPopulation(real);
          setIsDemoMode(false);
        } else {
          setPopulation(getDemoPopulation());
          setIsDemoMode(true);
        }
        setIsLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  return { population, isLoading, isDemoMode };
}

export function useWorkforceCPHI() {
  const [workers, setWorkers] = useState<CPHIWorkerRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDemoMode, setIsDemoMode] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setIsLoading(true);
      const real = await getWorkforceCPHI(50);
      if (!cancelled) {
        if (real.length > 0) {
          setWorkers(real);
          setIsDemoMode(false);
        } else {
          setWorkers(getDemoWorkers());
          setIsDemoMode(true);
        }
        setIsLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  return { workers, isLoading, isDemoMode };
}
