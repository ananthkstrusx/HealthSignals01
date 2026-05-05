/**
 * AcuVital Database Fallback Hook
 * 
 * Provides persistent data retrieval from acuvital_scans/acuvital_outputs
 * when the in-memory Zustand store is empty (e.g., after page refresh).
 * 
 * Priority Chain:
 * 1. Zustand store (session memory)
 * 2. Database fallback (this hook)
 * 3. Calibration anchors
 */

import { useEffect } from 'react';

/** Normalize legacy 0-100 scale values to 0-1 unit scale */
function normalizeToUnitScale(value: number): number {
  return value > 1 ? value / 100 : value;
}
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAcuVitalDataStore } from '@/stores/acuVitalDataStore';

export interface DatabaseFallbackVitals {
  heartRate: number | null;
  systolicBp: number | null;
  diastolicBp: number | null;
  spo2: number | null;
  respiratoryRate: number | null;
  temperature: number | null;
  hrv: number | null;
}

export interface DatabaseFallbackBiomarkers {
  hemoglobin: number | null;
  glucose: number | null;
  hba1c: number | null;
  cholesterol: number | null;
}

export interface DatabaseFallbackResult {
  vitals: DatabaseFallbackVitals | null;
  biomarkers: DatabaseFallbackBiomarkers | null;
  signalQuality: number;
  timestamp: Date | null;
  isLoading: boolean;
  scanId: string | null;
}

/**
 * Maps acuvital_outputs metric_type to our vitals/biomarkers keys
 */
const METRIC_TYPE_MAP: Record<string, { category: 'vitals' | 'biomarkers'; key: string }> = {
  heart_rate: { category: 'vitals', key: 'heartRate' },
  systolic_bp: { category: 'vitals', key: 'systolicBp' },
  diastolic_bp: { category: 'vitals', key: 'diastolicBp' },
  spo2: { category: 'vitals', key: 'spo2' },
  respiratory_rate: { category: 'vitals', key: 'respiratoryRate' },
  temperature: { category: 'vitals', key: 'temperature' },
  hrv: { category: 'vitals', key: 'hrv' },
  hrv_sdnn: { category: 'vitals', key: 'hrv' },
  hrv_rmssd: { category: 'vitals', key: 'hrv' },
  hemoglobin: { category: 'biomarkers', key: 'hemoglobin' },
  glucose: { category: 'biomarkers', key: 'glucose' },
  hba1c: { category: 'biomarkers', key: 'hba1c' },
  cholesterol: { category: 'biomarkers', key: 'cholesterol' },
  cholesterol_total: { category: 'biomarkers', key: 'cholesterol' },
};

/**
 * Physiological bounds for rejecting impossible values from historical data
 */
const PHYSIOLOGICAL_BOUNDS: Record<string, { min: number; max: number }> = {
  heartRate: { min: 30, max: 220 },
  systolicBp: { min: 60, max: 250 },
  diastolicBp: { min: 30, max: 150 },
  spo2: { min: 70, max: 100 },
  respiratoryRate: { min: 4, max: 60 },
  temperature: { min: 32, max: 42 }, // Celsius
  hrv: { min: 5, max: 300 },
  hemoglobin: { min: 5, max: 22 },
  glucose: { min: 30, max: 400 }, // Medical max, but we clamp UI to 250
  hba1c: { min: 3, max: 15 },
  cholesterol: { min: 50, max: 400 },
};

/**
 * Check if a value is within physiological bounds
 */
function isWithinBounds(key: string, value: number): boolean {
  const bounds = PHYSIOLOGICAL_BOUNDS[key];
  if (!bounds) return true; // No bounds defined, allow
  return value >= bounds.min && value <= bounds.max;
}

export function useAcuVitalDatabaseFallback(userId: string | undefined): DatabaseFallbackResult {
  // Check if Zustand store already has data
  const storeVitals = useAcuVitalDataStore((state) => state.latestScan?.vitals);
  const storeBiomarkers = useAcuVitalDataStore((state) => state.latestScan?.biomarkers);
  const storeTimestamp = useAcuVitalDataStore((state) => state.latestScan?.timestamp);
  const setLatestScan = useAcuVitalDataStore((state) => state.setLatestScan);
  
  // Store has data only if it has valid vitals
  const storeHasData = !!(storeVitals?.heartRate && storeVitals.heartRate > 0);

  const { data, isLoading } = useQuery({
    queryKey: ['acuvital-db-fallback', userId],
    queryFn: async () => {
      if (!userId) return null;

      console.log('🔍 AcuVital DB Fallback: Querying database for user', userId);

      // Query latest scans with valid outputs (last 5) - HARDENED: exclude legacy artifacts
      const { data: scans, error: scanError } = await supabase
        .from('acuvital_scans')
        .select('id, scan_timestamp, signal_quality_score')
        .eq('user_id', userId)
        .eq('sqi_threshold_passed', true)
        .gt('frames_captured', 0)
        .neq('convergence_status', 'legacy_import')
        .order('scan_timestamp', { ascending: false })
        .limit(5);

      if (scanError) {
        console.error('❌ AcuVital DB Fallback: Scan query error', scanError);
        return null;
      }

      if (!scans?.length) {
        console.log('📭 AcuVital DB Fallback: No scans found for user');
        return null;
      }

      // Find first scan with non-suppressed, non-null outputs
      for (const scan of scans) {
        const { data: outputs, error: outputError } = await supabase
          .from('acuvital_outputs')
          .select('metric_type, value, domain, confidence_score')
          .eq('scan_id', scan.id)
          .eq('is_suppressed', false)
          .not('value', 'is', null);

        if (outputError) {
          console.error('❌ AcuVital DB Fallback: Output query error', outputError);
          continue;
        }

        if (outputs?.length) {
          // Initialize result objects
          const vitals: DatabaseFallbackVitals = {
            heartRate: null,
            systolicBp: null,
            diastolicBp: null,
            spo2: null,
            respiratoryRate: null,
            temperature: null,
            hrv: null,
          };

          const biomarkers: DatabaseFallbackBiomarkers = {
            hemoglobin: null,
            glucose: null,
            hba1c: null,
            cholesterol: null,
          };

          // Map outputs to our structure with physiological bounds validation
          for (const output of outputs) {
            const mapping = METRIC_TYPE_MAP[output.metric_type];
            if (!mapping) continue;

            // VALIDATE: Reject values outside physiological bounds
            if (output.value !== null && !isWithinBounds(mapping.key, output.value)) {
              console.warn(`⚠️ AcuVital DB Fallback: Rejecting ${mapping.key}=${output.value} (out of bounds)`);
              continue;
            }

            if (mapping.category === 'vitals') {
              (vitals as any)[mapping.key] = output.value;
            } else if (mapping.category === 'biomarkers') {
              (biomarkers as any)[mapping.key] = output.value;
            }
          }

          // STRICT GLUCOSE FILTER: Estimation engine caps at 250, reject historical artifacts
          if (biomarkers.glucose && biomarkers.glucose > 250) {
            console.warn(`⚠️ AcuVital DB Fallback: Clamping glucose from ${biomarkers.glucose} to null (historical artifact)`);
            biomarkers.glucose = null;
          }

          // Check if we have meaningful data
          const hasVitals = vitals.heartRate && vitals.heartRate > 0;
          const hasBiomarkers = biomarkers.hemoglobin || biomarkers.glucose || biomarkers.hba1c || biomarkers.cholesterol;

          if (hasVitals || hasBiomarkers) {
            console.log('✅ AcuVital DB Fallback: Found valid data', {
              scanId: scan.id,
              timestamp: scan.scan_timestamp,
              vitals,
              biomarkers,
            });

            return {
              vitals: hasVitals ? vitals : null,
              biomarkers: hasBiomarkers ? biomarkers : null,
              signalQuality: normalizeToUnitScale(scan.signal_quality_score || 0),
              timestamp: new Date(scan.scan_timestamp),
              scanId: scan.id,
            };
          }
        }
      }

      console.log('📭 AcuVital DB Fallback: No valid outputs found in recent scans');
      return null;
    },
    // ALWAYS run the query to check for newer data
    // Compare timestamps to decide which source to use
    enabled: !!userId,
    staleTime: 30000, // 30 seconds cache
    gcTime: 60000, // 1 minute garbage collection
    refetchOnWindowFocus: true, // Refetch on focus to catch new scans
    refetchOnMount: true, // Always refetch on mount
    retry: 1,
  });

  // CRITICAL FIX: Sync Zustand store if database has newer data
  // This prevents "stuck" values when store has stale session data
  // BUT: Skip sync if store was populated recently (active session is authoritative)
  useEffect(() => {
    if (!data?.vitals || !data?.timestamp) return;
    
    const dbTimestamp = data.timestamp.getTime();
    const storeTs = storeTimestamp ? new Date(storeTimestamp).getTime() : 0;
    
    // GUARD: Don't overwrite store if it was populated within last 60 seconds
    // This prevents navigation from overwriting fresh scan results with jittered DB data
    const storeAge = storeTs ? Date.now() - storeTs : Infinity;
    const isStoreFresh = storeAge < 60000; // 60 seconds
    
    // If database has newer data than store AND store is not fresh, update the store
    if (dbTimestamp > storeTs && !isStoreFresh) {
      console.log('🔄 AcuVital DB Fallback: Database has newer data, syncing to store', {
        dbTimestamp: data.timestamp,
        storeTimestamp: storeTimestamp,
        dbVitals: data.vitals,
      });
      
      // Update the Zustand store with the fresh database data
      setLatestScan({
        scanId: data.scanId || '',
        userId: userId || '',
        timestamp: data.timestamp,
        signalQualityScore: data.signalQuality,
        source: 'acuvital_one', // Keep source type consistent
        vitals: {
          heartRate: data.vitals.heartRate,
          systolicBp: data.vitals.systolicBp,
          diastolicBp: data.vitals.diastolicBp,
          spo2: data.vitals.spo2,
          respiratoryRate: data.vitals.respiratoryRate,
          hrv: data.vitals.hrv,
          temperature: data.vitals.temperature,
        },
        biomarkers: {
          hemoglobin: data.biomarkers?.hemoglobin || null,
          glucose: data.biomarkers?.glucose || null,
          hba1c: data.biomarkers?.hba1c || null,
          cholesterol: data.biomarkers?.cholesterol || null,
        },
      });
    } else if (isStoreFresh) {
      console.log('⏸️ AcuVital DB Fallback: Store is fresh (recent scan), skipping sync to preserve panel values');
    }
  }, [data, storeTimestamp, setLatestScan, userId]);

  return {
    vitals: data?.vitals ?? null,
    biomarkers: data?.biomarkers ?? null,
    signalQuality: data?.signalQuality ?? 0,
    timestamp: data?.timestamp ?? null,
    isLoading,
    scanId: data?.scanId ?? null,
  };
}
