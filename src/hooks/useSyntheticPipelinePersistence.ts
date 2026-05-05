/**
 * Custom hook for Synthetic Pipeline Persistence
 * Manages loading and saving pipeline state to database
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { fetchWithTimeout } from '@/utils/fetchWithTimeout';
import { 
  SyntheticPipelinePersistenceService as PersistenceService,
  PipelineRun,
  ModuleStatusRecord,
  PipelineDataCounts,
  PERSISTENCE_BATCH_SIZE
} from '@/services/acuvital/syntheticPipeline/SyntheticPipelinePersistenceService';
import { 
  SyntheticIndividual, 
  ECGGroundTruth, 
  ECGDerivedLabels, 
  RPPGSynthesisOutput,
  FairnessReport,
  PipelineValidationResult
} from '@/types/syntheticPipelineTypes';
import { BPVascularOutput } from '@/components/acuvital/synthetic/panels/BPVascularPanel';
import { CircadianTimeSeriesOutput } from '@/components/acuvital/synthetic/panels/CircadianTimeSeriesPanel';

interface PipelineState {
  individuals: SyntheticIndividual[];
  ecgData: ECGGroundTruth[];
  ecgLabels: ECGDerivedLabels[];
  rppgData: RPPGSynthesisOutput[];
  bpData: BPVascularOutput[];
  circadianData: CircadianTimeSeriesOutput[];
  fairnessReport: FairnessReport | null;
  validationResult: PipelineValidationResult | null;
  schemaLocked: boolean;
}

interface UseSyntheticPipelinePersistenceReturn {
  // Run state
  currentRun: PipelineRun | null;
  runId: string | null;
  isLoading: boolean;
  hasExistingRun: boolean;
  dataCounts: PipelineDataCounts | null;
  
  // Actions
  createNewRun: (runName: string, seed: number, targetCount: number) => Promise<string | null>;
  loadExistingRun: () => Promise<PipelineState | null>;
  resumeRun: (runId: string) => Promise<PipelineState | null>;
  
  // Save operations
  savePopulationBatch: (batchIndex: number, individuals: SyntheticIndividual[]) => Promise<boolean>;
  saveECGBatch: (batchIndex: number, ecgData: ECGGroundTruth[], labels: ECGDerivedLabels[]) => Promise<boolean>;
  saveRPPGBatch: (batchIndex: number, rppgData: RPPGSynthesisOutput[], overrideRunId?: string) => Promise<boolean>;
  saveBPBatch: (batchIndex: number, bpData: BPVascularOutput[]) => Promise<boolean>;
  saveNCEBatch: (batchIndex: number, nceData: any[]) => Promise<boolean>;
  
  // Streaming operations for large datasets
  getPopulationBatchCount: () => Promise<number>;
  loadPopulationBatch: (batchIndex: number) => Promise<SyntheticIndividual[]>;
  getECGBatchCount: () => Promise<number>;
  loadECGBatch: (batchIndex: number) => Promise<{ ecgData: ECGGroundTruth[]; labels: ECGDerivedLabels[] }>;
  getRPPGBatchCount: () => Promise<number>;
  loadRPPGBatch: (batchIndex: number) => Promise<RPPGSynthesisOutput[]>;
  getBPBatchCount: () => Promise<number>;
  loadBPBatch: (batchIndex: number) => Promise<BPVascularOutput[]>;
  getNCEBatchCount: () => Promise<number>;
  loadNCEBatch: (batchIndex: number) => Promise<any[]>;
  saveCircadianBatch: (batchIndex: number, circadianData: CircadianTimeSeriesOutput[]) => Promise<boolean>;
  
  // Resume support
  getLastRPPGBatchIndex: (overrideRunId?: string) => Promise<number>;
  getRPPGRecordCount: (overrideRunId?: string) => Promise<number>;
  refreshDataCounts: (overrideRunId?: string) => Promise<void>;
  getLastCircadianBatchIndex: () => Promise<number>;
  getLastBPBatchIndex: () => Promise<number>;
  getLastPopulationBatchIndex: () => Promise<number>;
  getLastECGBatchIndex: () => Promise<number>;
  getLastNCEBatchIndex: () => Promise<number>;
  
  // Module data clearing for regeneration (with optional progress callback)
  clearModuleData: (module: 'population' | 'ecg' | 'rppg' | 'bp' | 'circadian' | 'nce', onProgress?: (progress: number) => void) => Promise<boolean>;
  
  // Status updates
  updateModuleStatuses: (statuses: ModuleStatusRecord[]) => Promise<boolean>;
  saveFairnessReport: (report: FairnessReport) => Promise<boolean>;
  saveValidationResult: (result: PipelineValidationResult) => Promise<boolean>;
  updateSchemaLock: (locked: boolean) => Promise<boolean>;
  
  // Cleanup
  clearAndRestart: () => Promise<void>;
  
  // Utility
  batchSize: number;
}

export function useSyntheticPipelinePersistence(): UseSyntheticPipelinePersistenceReturn {
  const { user } = useAuth();
  const [currentRun, setCurrentRun] = useState<PipelineRun | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [dataCounts, setDataCounts] = useState<PipelineDataCounts | null>(null);

  const runId = currentRun?.id || null;
  const hasExistingRun = currentRun !== null;

  // Load active run on mount
  useEffect(() => {
    const loadActiveRun = async () => {
      if (!user?.id) {
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      try {
        const run = await fetchWithTimeout(
          PersistenceService.getActivePipelineRun(user.id),
          5000,
          null
        );
        if (run) {
          setCurrentRun(run);
          const counts = await fetchWithTimeout(
            PersistenceService.getDataCounts(run.id),
            5000,
            null
          );
          setDataCounts(counts);
        }
      } catch (err) {
        console.error('Error loading active run:', err);
      } finally {
        setIsLoading(false);
      }
    };

    loadActiveRun();
  }, [user?.id]);

  // Create new run
  const createNewRun = useCallback(async (
    runName: string,
    seed: number,
    targetCount: number
  ): Promise<string | null> => {
    if (!user?.id) return null;

    // Deactivate current run if exists
    if (currentRun) {
      await PersistenceService.deactivatePipelineRun(currentRun.id);
    }

    const newRunId = await PersistenceService.createPipelineRun(user.id, runName, seed, targetCount);
    
    if (newRunId) {
      const newRun = await PersistenceService.getActivePipelineRun(user.id);
      setCurrentRun(newRun);
      setDataCounts({ population: 0, ecg: 0, rppg: 0, bp: 0, circadian: 0, nce: 0 });
    }

    return newRunId;
  }, [user?.id, currentRun]);

  // Load existing run data
  const loadExistingRun = useCallback(async (): Promise<PipelineState | null> => {
    if (!runId) return null;

    try {
      const [
        individuals,
        { ecgData, labels: ecgLabels },
        rppgData,
        bpData,
        circadianData,
      ] = await Promise.all([
        PersistenceService.loadPopulationData(runId),
        PersistenceService.loadECGData(runId),
        PersistenceService.loadRPPGData(runId),
        PersistenceService.loadBPData(runId),
        PersistenceService.loadCircadianData(runId),
      ]);

      return {
        individuals,
        ecgData,
        ecgLabels,
        rppgData,
        bpData,
        circadianData,
        fairnessReport: currentRun?.fairness_report || null,
        validationResult: currentRun?.validation_result || null,
        schemaLocked: currentRun?.schema_locked || false,
      };
    } catch (err) {
      console.error('Error loading run data:', err);
      return null;
    }
  }, [runId, currentRun]);

  // Resume a specific run
  const resumeRun = useCallback(async (targetRunId: string): Promise<PipelineState | null> => {
    if (!user?.id) return null;

    try {
      const [
        individuals,
        { ecgData, labels: ecgLabels },
        rppgData,
        bpData,
        circadianData,
      ] = await Promise.all([
        PersistenceService.loadPopulationData(targetRunId),
        PersistenceService.loadECGData(targetRunId),
        PersistenceService.loadRPPGData(targetRunId),
        PersistenceService.loadBPData(targetRunId),
        PersistenceService.loadCircadianData(targetRunId),
      ]);

      // Get run details
      const run = await PersistenceService.getActivePipelineRun(user.id);
      
      return {
        individuals,
        ecgData,
        ecgLabels,
        rppgData,
        bpData,
        circadianData,
        fairnessReport: run?.fairness_report || null,
        validationResult: run?.validation_result || null,
        schemaLocked: run?.schema_locked || false,
      };
    } catch (err) {
      console.error('Error resuming run:', err);
      return null;
    }
  }, [user?.id]);

  // Batch save operations
  const savePopulationBatch = useCallback(async (
    batchIndex: number,
    individuals: SyntheticIndividual[]
  ): Promise<boolean> => {
    if (!runId) return false;
    const success = await PersistenceService.savePopulationBatch(runId, batchIndex, individuals);
    if (success) {
      setDataCounts(prev => prev ? { ...prev, population: prev.population + individuals.length } : null);
    }
    return success;
  }, [runId]);

  const saveECGBatch = useCallback(async (
    batchIndex: number,
    ecgData: ECGGroundTruth[],
    labels: ECGDerivedLabels[]
  ): Promise<boolean> => {
    if (!runId) return false;
    const success = await PersistenceService.saveECGBatch(runId, batchIndex, ecgData, labels);
    if (success) {
      setDataCounts(prev => prev ? { ...prev, ecg: prev.ecg + ecgData.length } : null);
    }
    return success;
  }, [runId]);

  // Track save count for periodic DB refresh — must be a real ref to survive re-renders
  const rppgSaveCountRef = useRef(0);
  // Keep runId in a ref so the saveRPPGBatch callback always sees the latest value
  const runIdRef = useRef(runId);
  useEffect(() => { runIdRef.current = runId; }, [runId]);

  const saveRPPGBatch = useCallback(async (
    batchIndex: number,
    rppgData: RPPGSynthesisOutput[],
    overrideRunId?: string
  ): Promise<boolean> => {
    // CRITICAL: Use overrideRunId (frozen at generation start) if provided,
    // otherwise fall back to ref (which tracks hook state)
    const targetRunId = overrideRunId || runIdRef.current;
    if (!targetRunId) {
      console.warn(`[saveRPPGBatch] No runId available — save skipped for batch ${batchIndex} (override=${overrideRunId}, ref=${runIdRef.current})`);
      return false;
    }
    const success = await PersistenceService.saveRPPGBatch(targetRunId, batchIndex, rppgData);
    if (success) {
      rppgSaveCountRef.current++;
      // Every 5 successful saves, refresh count from actual DB to prevent drift
      if (rppgSaveCountRef.current % 5 === 0) {
        try {
          const actualCount = await PersistenceService.getRPPGRecordCount(targetRunId);
          // MONOTONIC: never regress — only update if DB count is higher than current
          setDataCounts(prev => prev ? { ...prev, rppg: Math.max(prev.rppg, actualCount) } : null);
        } catch {
          // Fallback to incremental update
          setDataCounts(prev => prev ? { ...prev, rppg: prev.rppg + rppgData.length } : null);
        }
      } else {
        setDataCounts(prev => prev ? { ...prev, rppg: prev.rppg + rppgData.length } : null);
      }
    }
    return success;
  }, []); // Uses overrideRunId or runIdRef — stable across re-renders

  const saveBPBatch = useCallback(async (
    batchIndex: number,
    bpData: BPVascularOutput[]
  ): Promise<boolean> => {
    if (!runId) return false;
    const success = await PersistenceService.saveBPBatch(runId, batchIndex, bpData);
    if (success) {
      setDataCounts(prev => prev ? { ...prev, bp: prev.bp + bpData.length } : null);
    }
    return success;
  }, [runId]);

  const saveCircadianBatch = useCallback(async (
    batchIndex: number,
    circadianData: CircadianTimeSeriesOutput[]
  ): Promise<boolean> => {
    if (!runId) return false;
    const success = await PersistenceService.saveCircadianBatch(runId, batchIndex, circadianData);
    if (success) {
      setDataCounts(prev => prev ? { ...prev, circadian: prev.circadian + circadianData.length } : null);
    }
    return success;
  }, [runId]);

  // Status updates
  const updateModuleStatuses = useCallback(async (statuses: ModuleStatusRecord[]): Promise<boolean> => {
    if (!runId) return false;
    return PersistenceService.updateModuleStatuses(runId, statuses);
  }, [runId]);

  const saveFairnessReport = useCallback(async (report: FairnessReport): Promise<boolean> => {
    if (!runId) return false;
    return PersistenceService.saveFairnessReport(runId, report);
  }, [runId]);

  const saveValidationResult = useCallback(async (result: PipelineValidationResult): Promise<boolean> => {
    if (!runId) return false;
    return PersistenceService.saveValidationResult(runId, result);
  }, [runId]);

  const updateSchemaLock = useCallback(async (locked: boolean): Promise<boolean> => {
    if (!runId) return false;
    return PersistenceService.updateSchemaLock(runId, locked);
  }, [runId]);

  // Clear and restart
  const clearAndRestart = useCallback(async (): Promise<void> => {
    if (currentRun) {
      await PersistenceService.deactivatePipelineRun(currentRun.id);
    }
    setCurrentRun(null);
    setDataCounts(null);
  }, [currentRun]);

  // Streaming operations for large datasets
  const getPopulationBatchCount = useCallback(async (): Promise<number> => {
    if (!runId) return 0;
    return PersistenceService.getPopulationBatchCount(runId);
  }, [runId]);

  const loadPopulationBatch = useCallback(async (batchIndex: number): Promise<SyntheticIndividual[]> => {
    if (!runId) return [];
    return PersistenceService.loadPopulationBatch(runId, batchIndex);
  }, [runId]);

  const getECGBatchCount = useCallback(async (): Promise<number> => {
    if (!runId) return 0;
    return PersistenceService.getECGBatchCount(runId);
  }, [runId]);

  const loadECGBatch = useCallback(async (batchIndex: number): Promise<{ ecgData: ECGGroundTruth[]; labels: ECGDerivedLabels[] }> => {
    if (!runId) return { ecgData: [], labels: [] };
    return PersistenceService.loadECGBatch(runId, batchIndex);
  }, [runId]);

  const getRPPGBatchCount = useCallback(async (): Promise<number> => {
    if (!runId) return 0;
    return PersistenceService.getRPPGBatchCount(runId);
  }, [runId]);

  const loadRPPGBatch = useCallback(async (batchIndex: number): Promise<RPPGSynthesisOutput[]> => {
    if (!runId) return [];
    return PersistenceService.loadRPPGBatch(runId, batchIndex);
  }, [runId]);

  const getBPBatchCount = useCallback(async (): Promise<number> => {
    if (!runId) return 0;
    return PersistenceService.getBPBatchCount(runId);
  }, [runId]);

  const loadBPBatch = useCallback(async (batchIndex: number): Promise<BPVascularOutput[]> => {
    if (!runId) return [];
    return PersistenceService.loadBPBatch(runId, batchIndex);
  }, [runId]);

  // Get accurate rPPG record count for resume
  const getRPPGRecordCount = useCallback(async (overrideRunId?: string): Promise<number> => {
    const effectiveRunId = overrideRunId || runId;
    if (!effectiveRunId) return 0;
    return PersistenceService.getRPPGRecordCount(effectiveRunId);
  }, [runId]);

  // Refresh data counts from DB — accepts optional overrideRunId for post-generation refresh
  const refreshDataCounts = useCallback(async (overrideRunId?: string): Promise<void> => {
    const targetRunId = overrideRunId || runId;
    if (!targetRunId) return;
    const counts = await PersistenceService.getDataCounts(targetRunId);
    // MONOTONIC: never regress rPPG count
    setDataCounts(prev => {
      if (!prev) return counts;
      return { ...counts, rppg: Math.max(counts.rppg, prev.rppg) };
    });
  }, [runId]);

  // Resume support - get last saved batch index for each data type
  // overrideRunId allows using a fresh runId after ensureRunExists returns
  const getLastRPPGBatchIndex = useCallback(async (overrideRunId?: string): Promise<number> => {
    const effectiveRunId = overrideRunId || runId;
    if (!effectiveRunId) return -1;
    return PersistenceService.getLastRPPGBatchIndex(effectiveRunId);
  }, [runId]);

  const getLastCircadianBatchIndex = useCallback(async (): Promise<number> => {
    if (!runId) return -1;
    return PersistenceService.getLastCircadianBatchIndex(runId);
  }, [runId]);

  const getLastBPBatchIndex = useCallback(async (): Promise<number> => {
    if (!runId) return -1;
    return PersistenceService.getLastBPBatchIndex(runId);
  }, [runId]);

  const getLastPopulationBatchIndex = useCallback(async (): Promise<number> => {
    if (!runId) return -1;
    return PersistenceService.getLastPopulationBatchIndex(runId);
  }, [runId]);

  const getLastECGBatchIndex = useCallback(async (): Promise<number> => {
    if (!runId) return -1;
    return PersistenceService.getLastECGBatchIndex(runId);
  }, [runId]);

  // Module data clearing for regeneration (with optional progress callback)
  const clearModuleData = useCallback(async (
    module: 'population' | 'ecg' | 'rppg' | 'bp' | 'circadian' | 'nce',
    onProgress?: (progress: number) => void
  ): Promise<boolean> => {
    if (!runId) return false;
    const success = await PersistenceService.clearModuleData(runId, module, onProgress);
    if (success) {
      // Refresh data counts after clearing
      const counts = await PersistenceService.getDataCounts(runId);
      setDataCounts(counts);
    }
    return success;
  }, [runId]);

  // NCE persistence
  const saveNCEBatch = useCallback(async (
    batchIndex: number,
    nceData: any[]
  ): Promise<boolean> => {
    if (!runId) return false;
    const success = await PersistenceService.saveNCEBatch(runId, batchIndex, nceData);
    if (success) {
      setDataCounts(prev => prev ? { ...prev, nce: prev.nce + nceData.length } : null);
    }
    return success;
  }, [runId]);

  const getNCEBatchCount = useCallback(async (): Promise<number> => {
    if (!runId) return 0;
    return PersistenceService.getNCEBatchCount(runId);
  }, [runId]);

  const loadNCEBatch = useCallback(async (batchIndex: number): Promise<any[]> => {
    if (!runId) return [];
    return PersistenceService.loadNCEBatch(runId, batchIndex);
  }, [runId]);

  const getLastNCEBatchIndex = useCallback(async (): Promise<number> => {
    if (!runId) return -1;
    return PersistenceService.getLastNCEBatchIndex(runId);
  }, [runId]);

  return {
    currentRun,
    runId,
    isLoading,
    hasExistingRun,
    dataCounts,
    createNewRun,
    loadExistingRun,
    resumeRun,
    savePopulationBatch,
    saveECGBatch,
    saveRPPGBatch,
    saveBPBatch,
    saveCircadianBatch,
    saveNCEBatch,
    // Resume support
    getLastRPPGBatchIndex,
    getRPPGRecordCount,
    refreshDataCounts,
    getLastCircadianBatchIndex,
    getLastBPBatchIndex,
    getLastPopulationBatchIndex,
    getLastECGBatchIndex,
    getLastNCEBatchIndex,
    // Module data clearing
    clearModuleData,
    updateModuleStatuses,
    saveFairnessReport,
    saveValidationResult,
    updateSchemaLock,
    clearAndRestart,
    getPopulationBatchCount,
    loadPopulationBatch,
    getECGBatchCount,
    loadECGBatch,
    getRPPGBatchCount,
    loadRPPGBatch,
    getBPBatchCount,
    loadBPBatch,
    getNCEBatchCount,
    loadNCEBatch,
    batchSize: PERSISTENCE_BATCH_SIZE,
  };
}
