/**
 * Synthetic Pipeline Layout
 * Master orchestrator for the 14-module ML training pipeline
 * With persistence support for resuming across sessions
 */

import React, { useState, useCallback, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Beaker, X, FileJson, RefreshCw, Database, Loader2 } from 'lucide-react';
import { SyntheticPipelineTileNavigator } from './SyntheticPipelineTileNavigator';
import { PopulationGeneratorPanel } from './panels/PopulationGeneratorPanel';
import { ECGGroundTruthPanel } from './panels/ECGGroundTruthPanel';
import { RPPGSynthesisPanel } from './panels/RPPGSynthesisPanel';
import { FairnessAuditPanel } from './panels/FairnessAuditPanel';
import { PipelineValidationPanel } from './panels/PipelineValidationPanel';
import { BPVascularPanel, BPVascularOutput } from './panels/BPVascularPanel';
import { CircadianTimeSeriesPanel, CircadianTimeSeriesOutput } from './panels/CircadianTimeSeriesPanel';
import { SchemaLockPanel } from './panels/SchemaLockPanel';
import { CoefficientDeploymentPanel } from './panels/CoefficientDeploymentPanel';
import { PostTrainingCalibrationPanel } from './panels/PostTrainingCalibrationPanel';
import { CauseEffectDashboardPanel } from './panels/CauseEffectDashboardPanel';
import { SystemAuthorityPanel } from './panels/SystemAuthorityPanel';
import { MicrovascularEnhancementPanel } from './panels/MicrovascularEnhancementPanel';
import { RespiratoryCardiacCouplingPanel } from './panels/RespiratoryCardiacCouplingPanel';
import { MotionArtifactClassifierPanel } from './panels/MotionArtifactClassifierPanel';
import { CrossSystemLoadPanel } from './panels/CrossSystemLoadPanel';
import { ContextAnchoringPanel } from './panels/ContextAnchoringPanel';
import { SignalReliabilityPanel } from './panels/SignalReliabilityPanel';
import { NCESyntheticTrainingPanel } from './panels/NCESyntheticTrainingPanel';
import { CauseEffectReport } from '@/types/calibrationTypes';
import { useSyntheticPipelinePersistence } from '@/hooks/useSyntheticPipelinePersistence';
import { 
  SyntheticPipelineModule, 
  SyntheticIndividual,
  ECGGroundTruth,
  ECGDerivedLabels,
  RPPGSynthesisOutput,
  FairnessReport,
  PipelineValidationResult,
  NCESyntheticRecord,
} from '@/types/syntheticPipelineTypes';

interface ModuleStatus {
  module: SyntheticPipelineModule;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'locked';
  progress?: number;
  recordsProcessed?: number;
}

export function SyntheticPipelineLayout() {
  const [selectedModule, setSelectedModule] = useState<SyntheticPipelineModule | null>('population');
  const [isRunning, setIsRunning] = useState(false);
  const [showResumeDialog, setShowResumeDialog] = useState(false);
  
  // Persistence hook
  const {
    currentRun,
    runId,
    isLoading: isPersistenceLoading,
    hasExistingRun,
    dataCounts,
    createNewRun,
    loadExistingRun,
    savePopulationBatch,
    saveECGBatch,
    saveRPPGBatch,
    saveBPBatch,
    saveCircadianBatch,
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
    // Resume support
    getLastRPPGBatchIndex,
    getRPPGRecordCount,
    refreshDataCounts,
    getLastCircadianBatchIndex,
    getLastBPBatchIndex,
    // Module data clearing
    clearModuleData,
    // NCE persistence
    saveNCEBatch,
    getNCEBatchCount,
    loadNCEBatch,
    batchSize,
  } = useSyntheticPipelinePersistence();
  
  // Pipeline data state
  const [individuals, setIndividuals] = useState<SyntheticIndividual[]>([]);
  const [ecgData, setEcgData] = useState<ECGGroundTruth[]>([]);
  const [ecgLabels, setEcgLabels] = useState<ECGDerivedLabels[]>([]);
  const [rppgData, setRppgData] = useState<RPPGSynthesisOutput[]>([]);
  const [bpData, setBpData] = useState<BPVascularOutput[]>([]);
  const [circadianData, setCircadianData] = useState<CircadianTimeSeriesOutput[]>([]);
  const [schemaLocked, setSchemaLocked] = useState(false);
  const [fairnessReport, setFairnessReport] = useState<FairnessReport | null>(null);
  const [validationResult, setValidationResult] = useState<PipelineValidationResult | null>(null);
  const [causeEffectReport, setCauseEffectReport] = useState<CauseEffectReport | null>(null);
  const [nceData, setNceData] = useState<NCESyntheticRecord[]>([]);
  
  // Module statuses
  const [moduleStatuses, setModuleStatuses] = useState<ModuleStatus[]>([
    { module: 'population', status: 'pending' },
    { module: 'bmi_composition', status: 'locked' },
    { module: 'clinical_conditions', status: 'locked' },
    { module: 'ecg_ground_truth', status: 'locked' },
    { module: 'ecg_derived_labels', status: 'locked' },
    { module: 'bp_vascular', status: 'locked' },
    { module: 'rppg_synthesis', status: 'locked' },
    { module: 'video_domain', status: 'locked' },
    { module: 'circadian_timeseries', status: 'locked' },
    { module: 'arrhythmia_distortion', status: 'locked' },
    { module: 'fairness_audit', status: 'locked' },
    { module: 'schema_lock', status: 'pending' },
    { module: 'data_split', status: 'locked' },
    { module: 'pipeline_validation', status: 'locked' },
    { module: 'coefficient_deployment', status: 'locked' },
    { module: 'post_training_calibration', status: 'locked' },
    { module: 'cause_effect_dashboard', status: 'locked' },
    { module: 'system_authority', status: 'pending' },
    // PhysioTrace™ Signal Enhancement
    { module: 'microvascular_enhancement', status: 'locked' },
    { module: 'respiratory_cardiac_coupling', status: 'locked' },
    { module: 'motion_artifact_classifier', status: 'locked' },
    { module: 'cross_system_load', status: 'locked' },
    { module: 'context_anchoring', status: 'locked' },
    { module: 'signal_reliability', status: 'locked' },
    // NCE Synthetic Training
    { module: 'nce_synthetic_training', status: 'locked' },
  ]);

  // Check for existing run on mount - auto-update statuses from counts (skip full data load to avoid timeout)
  useEffect(() => {
    const autoInitializeFromCounts = async () => {
      if (!isPersistenceLoading && hasExistingRun && dataCounts) {
        const hasData = dataCounts.population > 0 || dataCounts.ecg > 0 || dataCounts.rppg > 0;
        if (hasData) {
          // Show dialog for user awareness
          setShowResumeDialog(true);
          
          // Update module statuses based on counts (without loading full data)
          // This avoids the timeout when loading 400k+ population records
          setModuleStatuses(prev => {
            const updated = [...prev];
            
            if (dataCounts.population > 0) {
              updateStatusInArray(updated, 'population', 'completed');
              updateStatusInArray(updated, 'bmi_composition', 'completed');
              updateStatusInArray(updated, 'clinical_conditions', 'completed');
              updateStatusInArray(updated, 'ecg_ground_truth', dataCounts.ecg > 0 ? 'completed' : 'pending');
              // NCE can run once population is available
              updateStatusInArray(updated, 'nce_synthetic_training', 'pending');
            }
            
            if (dataCounts.ecg > 0) {
              updateStatusInArray(updated, 'ecg_ground_truth', 'completed');
              updateStatusInArray(updated, 'ecg_derived_labels', 'completed');
              // BP, rPPG, and Circadian can all run in PARALLEL after ECG is complete
              updateStatusInArray(updated, 'bp_vascular', dataCounts.bp > 0 ? 'completed' : 'pending');
              updateStatusInArray(updated, 'rppg_synthesis', dataCounts.rppg > 0 ? 'completed' : 'pending');
            }
            
            if (dataCounts.bp > 0) {
              updateStatusInArray(updated, 'bp_vascular', 'completed');
            }
            
            // FIXED: Circadian now unlocks based on ECG + BP, NOT rPPG
            // Per MODULE_CONFIGS, circadian dependencies are: ecg_derived_labels, bp_vascular
            if (dataCounts.ecg > 0 && dataCounts.bp > 0) {
              updateStatusInArray(updated, 'circadian_timeseries', dataCounts.circadian > 0 ? 'completed' : 'pending');
            }
            
            if (dataCounts.rppg > 0) {
              updateStatusInArray(updated, 'rppg_synthesis', 'completed');
              updateStatusInArray(updated, 'video_domain', 'completed');
              updateStatusInArray(updated, 'arrhythmia_distortion', 'completed');
              updateStatusInArray(updated, 'fairness_audit', 'pending');
            }
            
            if (dataCounts.circadian > 0) {
              updateStatusInArray(updated, 'circadian_timeseries', 'completed');
            }
            
            return updated;
          });
          
          // Load fairness report and validation result from run metadata (small data)
          if (currentRun?.fairness_report) {
            setFairnessReport(currentRun.fairness_report);
          }
          if (currentRun?.validation_result) {
            setValidationResult(currentRun.validation_result);
          }
          if (currentRun?.schema_locked) {
            setSchemaLocked(true);
          }
        }
      }
    };
    
    autoInitializeFromCounts();
  }, [isPersistenceLoading, hasExistingRun, dataCounts, currentRun]);

  // Load existing data when resuming
  const handleResume = useCallback(async () => {
    setShowResumeDialog(false);
    const data = await loadExistingRun();
    if (data) {
      setIndividuals(data.individuals);
      setEcgData(data.ecgData);
      setEcgLabels(data.ecgLabels);
      setRppgData(data.rppgData);
      setBpData(data.bpData);
      setCircadianData(data.circadianData);
      setFairnessReport(data.fairnessReport);
      setValidationResult(data.validationResult);
      setSchemaLocked(data.schemaLocked);
      
      // Update module statuses based on loaded data
      updateStatusesFromData(data);
    }
  }, [loadExistingRun]);

  const updateStatusesFromData = (data: {
    individuals: SyntheticIndividual[];
    ecgData: ECGGroundTruth[];
    ecgLabels: ECGDerivedLabels[];
    rppgData: RPPGSynthesisOutput[];
    bpData: BPVascularOutput[];
    circadianData: CircadianTimeSeriesOutput[];
    fairnessReport: FairnessReport | null;
    validationResult: PipelineValidationResult | null;
    schemaLocked: boolean;
  }) => {
    setModuleStatuses(prev => {
      const updated = [...prev];
      
      // Population completed if we have data
      if (data.individuals.length > 0) {
        updateStatusInArray(updated, 'population', 'completed');
        updateStatusInArray(updated, 'bmi_composition', 'completed');
        updateStatusInArray(updated, 'clinical_conditions', 'completed');
        updateStatusInArray(updated, 'ecg_ground_truth', data.ecgData.length > 0 ? 'completed' : 'pending');
        updateStatusInArray(updated, 'nce_synthetic_training', 'pending');
      }
      
      // ECG
      if (data.ecgData.length > 0) {
        updateStatusInArray(updated, 'ecg_ground_truth', 'completed');
        updateStatusInArray(updated, 'ecg_derived_labels', 'completed');
        updateStatusInArray(updated, 'bp_vascular', data.bpData.length > 0 ? 'completed' : 'pending');
        updateStatusInArray(updated, 'rppg_synthesis', data.rppgData.length > 0 ? 'completed' : 'pending');
      }
      
      // BP
      if (data.bpData.length > 0) {
        updateStatusInArray(updated, 'bp_vascular', 'completed');
      }
      
      // rPPG
      if (data.rppgData.length > 0) {
        updateStatusInArray(updated, 'rppg_synthesis', 'completed');
        updateStatusInArray(updated, 'video_domain', 'completed');
        updateStatusInArray(updated, 'arrhythmia_distortion', 'completed');
        updateStatusInArray(updated, 'fairness_audit', data.fairnessReport ? 'completed' : 'pending');
      }
      
      // FIXED: Circadian unlocks based on ECG + BP, NOT rPPG (can run in parallel)
      if (data.ecgData.length > 0 && data.bpData.length > 0) {
        updateStatusInArray(updated, 'circadian_timeseries', data.circadianData.length > 0 ? 'completed' : 'pending');
      }
      
      // Circadian
      if (data.circadianData.length > 0) {
        updateStatusInArray(updated, 'circadian_timeseries', 'completed');
      }
      
      // Fairness
      if (data.fairnessReport) {
        updateStatusInArray(updated, 'fairness_audit', data.fairnessReport.allDeltasWithinThreshold ? 'completed' : 'failed');
        updateStatusInArray(updated, 'data_split', 'pending');
        updateStatusInArray(updated, 'pipeline_validation', 'pending');
      }
      
      // Schema lock
      if (data.schemaLocked) {
        updateStatusInArray(updated, 'schema_lock', 'completed');
      }
      
      // Validation
      if (data.validationResult) {
        updateStatusInArray(updated, 'data_split', 'completed');
        updateStatusInArray(updated, 'pipeline_validation', data.validationResult.exportAllowed ? 'completed' : 'failed');
        // Unlock calibration tiles when validation passes
        if (data.validationResult.exportAllowed) {
          updateStatusInArray(updated, 'post_training_calibration', 'pending');
          updateStatusInArray(updated, 'cause_effect_dashboard', 'pending');
        }
      }
      
      return updated;
    });
  };

  const updateStatusInArray = (arr: ModuleStatus[], module: SyntheticPipelineModule, status: ModuleStatus['status']) => {
    const idx = arr.findIndex(m => m.module === module);
    if (idx >= 0) arr[idx] = { ...arr[idx], status };
  };

  // Start fresh
  const handleStartFresh = useCallback(async () => {
    setShowResumeDialog(false);
    await clearAndRestart();
    
    // Reset all state
    setIndividuals([]);
    setEcgData([]);
    setEcgLabels([]);
    setRppgData([]);
    setBpData([]);
    setCircadianData([]);
    setFairnessReport(null);
    setValidationResult(null);
    setSchemaLocked(false);
    
    // Reset module statuses
    setModuleStatuses([
      { module: 'population', status: 'pending' },
      { module: 'bmi_composition', status: 'locked' },
      { module: 'clinical_conditions', status: 'locked' },
      { module: 'ecg_ground_truth', status: 'locked' },
      { module: 'ecg_derived_labels', status: 'locked' },
      { module: 'bp_vascular', status: 'locked' },
      { module: 'rppg_synthesis', status: 'locked' },
      { module: 'video_domain', status: 'locked' },
      { module: 'circadian_timeseries', status: 'locked' },
      { module: 'arrhythmia_distortion', status: 'locked' },
      { module: 'fairness_audit', status: 'locked' },
      { module: 'schema_lock', status: 'pending' },
      { module: 'data_split', status: 'locked' },
      { module: 'pipeline_validation', status: 'locked' },
      { module: 'coefficient_deployment', status: 'locked' },
      { module: 'post_training_calibration', status: 'locked' },
      { module: 'cause_effect_dashboard', status: 'locked' },
      { module: 'system_authority', status: 'pending' },
      // PhysioTrace™ Signal Enhancement
      { module: 'microvascular_enhancement', status: 'locked' },
      { module: 'respiratory_cardiac_coupling', status: 'locked' },
      { module: 'motion_artifact_classifier', status: 'locked' },
      { module: 'cross_system_load', status: 'locked' },
      { module: 'context_anchoring', status: 'locked' },
      { module: 'signal_reliability', status: 'locked' },
      // NCE Synthetic Training
      { module: 'nce_synthetic_training', status: 'locked' },
    ]);
  }, [clearAndRestart]);

  const updateModuleStatus = (module: SyntheticPipelineModule, status: ModuleStatus['status']) => {
    setModuleStatuses(prev => {
      const updated = prev.map(m => 
        m.module === module ? { ...m, status } : m
      );
      // Persist to database
      updateModuleStatuses(updated.map(s => ({
        module: s.module,
        status: s.status,
        progress: s.progress,
        recordsProcessed: s.recordsProcessed,
      })));
      return updated;
    });
  };

  // NEW: Auto-create pipeline run before first generation
  const ensureRunExists = useCallback(async (
    targetCount: number = 250000,
    seed: number = 42
  ): Promise<string | null> => {
    // Already have a run, return it
    if (runId) {
      console.log('✅ Using existing pipeline run:', runId);
      return runId;
    }
    
    // Auto-create a new run with timestamp-based name
    const runName = `ML Training Run ${new Date().toISOString().split('T')[0]}`;
    console.log('🔧 Creating new pipeline run:', runName);
    
    const newRunId = await createNewRun(runName, seed, targetCount);
    
    if (newRunId) {
      console.log('✅ Pipeline run created:', newRunId);
    } else {
      console.error('❌ Failed to create pipeline run');
    }
    
    return newRunId;
  }, [runId, createNewRun]);

  const handlePopulationComplete = useCallback((data: SyntheticIndividual[]) => {
    setIndividuals(data);
    updateModuleStatus('population', 'completed');
    updateModuleStatus('bmi_composition', 'completed');
    updateModuleStatus('clinical_conditions', 'completed');
    updateModuleStatus('ecg_ground_truth', 'pending');
    updateModuleStatus('nce_synthetic_training', 'pending');
  }, []);

  const handleECGComplete = useCallback((ecg: ECGGroundTruth[], labels: ECGDerivedLabels[]) => {
    setEcgData(ecg);
    setEcgLabels(labels);
    updateModuleStatus('ecg_ground_truth', 'completed');
    updateModuleStatus('ecg_derived_labels', 'completed');
    // After ECG, BP and rPPG can run in parallel
    updateModuleStatus('bp_vascular', 'pending');
    updateModuleStatus('rppg_synthesis', 'pending');
  }, []);

  const handleBPComplete = useCallback((bp: BPVascularOutput[]) => {
    setBpData(bp);
    updateModuleStatus('bp_vascular', 'completed');
    // After BP + ECG complete, Circadian can run (parallel to rPPG)
    updateModuleStatus('circadian_timeseries', 'pending');
  }, []);

  const handleCircadianComplete = useCallback((data: CircadianTimeSeriesOutput[]) => {
    setCircadianData(data);
    updateModuleStatus('circadian_timeseries', 'completed');
  }, []);

  const handleSchemaLockComplete = useCallback(() => {
    setSchemaLocked(true);
    updateModuleStatus('schema_lock', 'completed');
    if (runId) updateSchemaLock(true);
  }, [runId, updateSchemaLock]);

  const handleRPPGComplete = useCallback((rppg: RPPGSynthesisOutput[]) => {
    setRppgData(rppg);
    updateModuleStatus('rppg_synthesis', 'completed');
    updateModuleStatus('video_domain', 'completed');
    updateModuleStatus('arrhythmia_distortion', 'completed');
    updateModuleStatus('fairness_audit', 'pending');
    // Refresh data counts so next resume attempt has fresh numbers
    refreshDataCounts();
  }, [refreshDataCounts]);

  const handleFairnessComplete = useCallback((report: FairnessReport) => {
    setFairnessReport(report);
    updateModuleStatus('fairness_audit', report.allDeltasWithinThreshold ? 'completed' : 'failed');
    updateModuleStatus('schema_lock', 'completed');
    updateModuleStatus('data_split', 'pending');
    updateModuleStatus('pipeline_validation', 'pending');
    if (runId) saveFairnessReport(report);
  }, [runId, saveFairnessReport]);

  const handleValidationComplete = useCallback((result: PipelineValidationResult) => {
    setValidationResult(result);
    updateModuleStatus('data_split', 'completed');
    updateModuleStatus('pipeline_validation', result.exportAllowed ? 'completed' : 'failed');
    // Unlock deployment and calibration tiles when validation passes
    if (result.exportAllowed) {
      updateModuleStatus('coefficient_deployment', 'pending');
      updateModuleStatus('post_training_calibration', 'pending');
      updateModuleStatus('cause_effect_dashboard', 'pending');
    }
    if (runId) saveValidationResult(result);
  }, [runId, saveValidationResult]);

  const handleCalibrationSimulation = useCallback((report: CauseEffectReport) => {
    setCauseEffectReport(report);
    updateModuleStatus('post_training_calibration', 'completed');
    // Auto-navigate to cause-effect dashboard to see results
    setSelectedModule('cause_effect_dashboard');
  }, []);

  const handleNCEComplete = useCallback((data: NCESyntheticRecord[]) => {
    setNceData(data);
    updateModuleStatus('nce_synthetic_training', 'completed');
  }, []);

  const renderModulePanel = () => {
    switch (selectedModule) {
      case 'population':
      case 'bmi_composition':
      case 'clinical_conditions':
        return (
          <PopulationGeneratorPanel
            onGenerationComplete={handlePopulationComplete}
            isRunning={isRunning}
            setIsRunning={setIsRunning}
            runId={runId}
            savePopulationBatch={savePopulationBatch}
            batchSize={batchSize}
            existingCount={dataCounts?.population || 0}
            ensureRunExists={ensureRunExists}
          />
        );
      case 'ecg_ground_truth':
      case 'ecg_derived_labels':
        return (
          <ECGGroundTruthPanel
            individuals={individuals}
            onGenerationComplete={handleECGComplete}
            isRunning={isRunning}
            setIsRunning={setIsRunning}
            runId={runId}
            saveECGBatch={saveECGBatch}
            batchSize={batchSize}
            existingCount={dataCounts?.ecg || 0}
            existingPopulationCount={dataCounts?.population || 0}
            ensureRunExists={ensureRunExists}
            getPopulationBatchCount={getPopulationBatchCount}
            loadPopulationBatch={loadPopulationBatch}
          />
        );
      case 'bp_vascular':
        return (
          <BPVascularPanel
            individuals={individuals}
            onGenerationComplete={handleBPComplete}
            isRunning={isRunning}
            setIsRunning={setIsRunning}
            runId={runId}
            saveBPBatch={saveBPBatch}
            batchSize={batchSize}
            existingCount={dataCounts?.bp || 0}
            existingPopulationCount={dataCounts?.population || 0}
            ensureRunExists={ensureRunExists}
            getPopulationBatchCount={getPopulationBatchCount}
            loadPopulationBatch={loadPopulationBatch}
          />
        );
      case 'rppg_synthesis':
      case 'video_domain':
      case 'arrhythmia_distortion':
        return (
          <RPPGSynthesisPanel
            individuals={individuals}
            ecgData={ecgData}
            labels={ecgLabels}
            onGenerationComplete={handleRPPGComplete}
            isRunning={isRunning}
            setIsRunning={setIsRunning}
            runId={runId}
            saveRPPGBatch={saveRPPGBatch}
            batchSize={batchSize}
            existingCount={dataCounts?.rppg || 0}
            ensureRunExists={ensureRunExists}
            existingPopulationCount={dataCounts?.population || 0}
            existingECGCount={dataCounts?.ecg || 0}
            getPopulationBatchCount={getPopulationBatchCount}
            loadPopulationBatch={loadPopulationBatch}
            getECGBatchCount={getECGBatchCount}
            loadECGBatch={loadECGBatch}
            getLastRPPGBatchIndex={getLastRPPGBatchIndex}
            getRPPGRecordCount={getRPPGRecordCount}
            clearModuleData={clearModuleData}
          />
        );
      case 'circadian_timeseries':
        return (
          <CircadianTimeSeriesPanel
            individuals={individuals}
            labels={ecgLabels}
            onGenerationComplete={handleCircadianComplete}
            isRunning={isRunning}
            setIsRunning={setIsRunning}
            runId={runId}
            saveCircadianBatch={saveCircadianBatch}
            batchSize={batchSize}
            existingCount={dataCounts?.circadian || 0}
            ensureRunExists={ensureRunExists}
            getLastCircadianBatchIndex={getLastCircadianBatchIndex}
            existingPopulationCount={dataCounts?.population || 0}
            existingECGCount={dataCounts?.ecg || 0}
            getPopulationBatchCount={getPopulationBatchCount}
            loadPopulationBatch={loadPopulationBatch}
            getECGBatchCount={getECGBatchCount}
            loadECGBatch={loadECGBatch}
          />
        );
      case 'schema_lock':
        return (
          <SchemaLockPanel
            onLockComplete={handleSchemaLockComplete}
            isLocked={schemaLocked}
          />
        );
      case 'fairness_audit':
        return (
          <FairnessAuditPanel
            individuals={individuals}
            labels={ecgLabels}
            rppgData={rppgData}
            onAuditComplete={handleFairnessComplete}
            isRunning={isRunning}
            setIsRunning={setIsRunning}
            existingPopulationCount={dataCounts?.population || 0}
            existingRPPGCount={dataCounts?.rppg || 0}
            existingECGCount={dataCounts?.ecg || 0}
            getPopulationBatchCount={getPopulationBatchCount}
            loadPopulationBatch={loadPopulationBatch}
            getRPPGBatchCount={getRPPGBatchCount}
            loadRPPGBatch={loadRPPGBatch}
            getECGBatchCount={getECGBatchCount}
            loadECGBatch={loadECGBatch}
            runId={runId}
          />
        );
      case 'pipeline_validation':
      case 'data_split':
        return (
          <PipelineValidationPanel
            individuals={individuals}
            labels={ecgLabels}
            rppgData={rppgData}
            fairnessReport={fairnessReport}
            onValidationComplete={handleValidationComplete}
            isRunning={isRunning}
            setIsRunning={setIsRunning}
            existingPopulationCount={dataCounts?.population || 0}
            existingRPPGCount={dataCounts?.rppg || 0}
            existingECGCount={dataCounts?.ecg || 0}
            getPopulationBatchCount={getPopulationBatchCount}
            loadPopulationBatch={loadPopulationBatch}
            getRPPGBatchCount={getRPPGBatchCount}
            loadRPPGBatch={loadRPPGBatch}
            getECGBatchCount={getECGBatchCount}
            loadECGBatch={loadECGBatch}
          />
        );
      case 'coefficient_deployment':
        if (!runId || !validationResult?.exportAllowed) {
          return (
            <div className="p-8 text-center text-muted-foreground">
              <FileJson className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>Complete Pipeline Validation first to deploy ML coefficients</p>
            </div>
          );
        }
        return (
          <CoefficientDeploymentPanel
            runId={runId}
            individuals={individuals}
            ecgLabels={ecgLabels}
            rppgData={rppgData}
            bpData={bpData}
            fairnessReport={fairnessReport}
            validationPassed={validationResult?.exportAllowed || false}
            nceData={nceData}
            existingPopulationCount={dataCounts?.population || 0}
            existingRPPGCount={dataCounts?.rppg || 0}
            existingECGCount={dataCounts?.ecg || 0}
            existingBPCount={dataCounts?.bp || 0}
            existingCircadianCount={dataCounts?.circadian || 0}
            getPopulationBatchCount={getPopulationBatchCount}
            loadPopulationBatch={loadPopulationBatch}
            getRPPGBatchCount={getRPPGBatchCount}
            loadRPPGBatch={loadRPPGBatch}
            getECGBatchCount={getECGBatchCount}
            loadECGBatch={loadECGBatch}
            getBPBatchCount={getBPBatchCount}
            loadBPBatch={loadBPBatch}
          />
        );
      case 'post_training_calibration':
        if (!runId || !validationResult?.exportAllowed) {
          return (
            <div className="p-8 text-center text-muted-foreground">
              <FileJson className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>Complete Pipeline Validation first to unlock calibration controls</p>
            </div>
          );
        }
        return (
          <PostTrainingCalibrationPanel
            runId={runId}
            onSimulationComplete={handleCalibrationSimulation}
          />
        );
      case 'cause_effect_dashboard':
        if (!runId || !validationResult?.exportAllowed) {
          return (
            <div className="p-8 text-center text-muted-foreground">
              <FileJson className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>Complete Pipeline Validation first to view Cause-Effect Dashboard</p>
            </div>
          );
        }
        return (
          <CauseEffectDashboardPanel
            report={causeEffectReport}
            onApplyToStaging={() => {
              console.log('Applied to staging');
              updateModuleStatus('cause_effect_dashboard', 'completed');
            }}
            onDiscard={() => {
              setCauseEffectReport(null);
              setSelectedModule('post_training_calibration');
            }}
          />
        );
      case 'system_authority':
        return <SystemAuthorityPanel />;
      // PhysioTrace™ Signal Enhancement Panels
      case 'microvascular_enhancement':
        return <MicrovascularEnhancementPanel />;
      case 'respiratory_cardiac_coupling':
        return <RespiratoryCardiacCouplingPanel />;
      case 'motion_artifact_classifier':
        return <MotionArtifactClassifierPanel />;
      case 'cross_system_load':
        return <CrossSystemLoadPanel />;
      case 'context_anchoring':
        return <ContextAnchoringPanel />;
      case 'signal_reliability':
        return <SignalReliabilityPanel />;
      case 'nce_synthetic_training':
        return (
          <NCESyntheticTrainingPanel
            individuals={individuals}
            onGenerationComplete={handleNCEComplete}
            isRunning={isRunning}
            setIsRunning={setIsRunning}
            existingPopulationCount={dataCounts?.population || 0}
            existingNCECount={dataCounts?.nce || 0}
            getPopulationBatchCount={getPopulationBatchCount}
            loadPopulationBatch={loadPopulationBatch}
            saveNCEBatch={saveNCEBatch}
            getNCEBatchCount={getNCEBatchCount}
            loadNCEBatch={loadNCEBatch}
          />
        );
      default:
        return (
          <div className="p-8 text-center text-muted-foreground">
            <FileJson className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>Select a module to configure</p>
          </div>
        );
    }
  };

  // Show brief loading indicator but with a safety net —
  // the persistence hook now has a 5s timeout so this won't hang forever
  if (isPersistenceLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-4">
        <div className="flex items-center">
          <Loader2 className="h-8 w-8 animate-spin text-[hsl(45,50%,52%)]" />
          <span className="ml-2 text-muted-foreground">Loading pipeline state...</span>
        </div>
        <p className="text-xs text-muted-foreground">If this takes too long, the database may be slow. The panel will render shortly.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Resume Dialog */}
      {showResumeDialog && (
        <Alert className="border-[hsl(45,50%,52%)] bg-[hsl(45,50%,52%)]/10">
          <Database className="h-4 w-4 text-[hsl(45,50%,52%)]" />
          <AlertDescription className="flex items-center justify-between">
            <div>
              <strong>Run Loaded:</strong> {currentRun?.run_name || 'Unnamed Run'} with{' '}
              {dataCounts?.population.toLocaleString()} population, {dataCounts?.ecg.toLocaleString()} ECG,{' '}
              {dataCounts?.rppg.toLocaleString()} rPPG records.
            </div>
            <div className="flex gap-2 ml-4">
              <Button size="sm" variant="outline" onClick={handleStartFresh}>
                <RefreshCw className="h-3 w-3 mr-1" />
                Start Fresh
              </Button>
              <Button size="sm" onClick={() => setShowResumeDialog(false)} className="bg-[hsl(210,100%,13%)] text-white">
                Continue
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Beaker className="h-6 w-6 text-[hsl(45,50%,52%)]" />
          <div>
            <h2 className="text-lg font-bold text-[hsl(210,100%,13%)]">
              End-to-End Synthetic ML Training Pipeline
            </h2>
            <p className="text-sm text-muted-foreground">
              v1.2 • 200,000 synthetic individuals • ECG-grounded rPPG validation
              {runId && <span className="ml-2 text-[hsl(45,50%,52%)]">• Persisted</span>}
            </p>
          </div>
        </div>
        <Badge variant="outline" className="bg-[hsl(210,100%,13%)] text-white">
          Super User Only
        </Badge>
      </div>

      {/* Pipeline Stats */}
      <div className="grid grid-cols-4 gap-3">
        <Card className="border-[hsl(210,100%,95%)]">
          <CardContent className="pt-4 text-center">
            <div className="text-2xl font-bold text-[hsl(210,100%,13%)]">{individuals.length.toLocaleString()}</div>
            <div className="text-xs text-muted-foreground">Population</div>
          </CardContent>
        </Card>
        <Card className="border-[hsl(210,100%,95%)]">
          <CardContent className="pt-4 text-center">
            <div className="text-2xl font-bold text-red-600">{ecgData.length.toLocaleString()}</div>
            <div className="text-xs text-muted-foreground">ECG Records</div>
          </CardContent>
        </Card>
        <Card className="border-[hsl(210,100%,95%)]">
          <CardContent className="pt-4 text-center">
            <div className="text-2xl font-bold text-purple-600">{rppgData.length.toLocaleString()}</div>
            <div className="text-xs text-muted-foreground">rPPG Signals</div>
          </CardContent>
        </Card>
        <Card className="border-[hsl(210,100%,95%)]">
          <CardContent className="pt-4 text-center">
            <div className={`text-2xl font-bold ${validationResult?.exportAllowed ? 'text-green-600' : 'text-gray-400'}`}>
              {validationResult?.exportAllowed ? '✓' : '—'}
            </div>
            <div className="text-xs text-muted-foreground">Export Ready</div>
          </CardContent>
        </Card>
      </div>

      {/* Module Navigator */}
      <SyntheticPipelineTileNavigator
        selectedModule={selectedModule}
        onSelectModule={setSelectedModule}
        moduleStatuses={moduleStatuses}
        isRunning={isRunning}
      />

      {/* Selected Module Panel */}
      {selectedModule && (
        <Card className="border-[hsl(45,50%,52%)]/30">
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-[hsl(210,100%,13%)]">
                {selectedModule.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
              </CardTitle>
              <CardDescription>Configure and execute module</CardDescription>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setSelectedModule(null)}>
              <X className="h-4 w-4" />
            </Button>
          </CardHeader>
          <CardContent>
            {renderModulePanel()}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
