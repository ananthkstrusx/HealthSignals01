/**
 * Fairness Audit Panel
 * Validate skin tone and region neutrality
 * Supports database streaming for large datasets
 * 
 * - Shows preferred (2.5%) vs required (3%) thresholds
 * - Displays emergency mode status
 * - Tracks LOW_CONF frequency per subgroup
 * - Implements Error-Hardened Synthetic Fairness Validation (8-Prompt Stack)
 */

import React, { useState, useCallback, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Shield, Play, CheckCircle2, XCircle, AlertTriangle, Users, Globe2, Database, ChevronDown, Lightbulb, AlertOctagon, Wrench, Loader, Server, ShieldAlert, ShieldCheck, Activity, Syringe } from 'lucide-react';
import { createFairnessValidationService, FairnessValidationInput } from '@/services/acuvital/syntheticPipeline/FairnessValidationService';
import { getFairnessEmergencyModeService, FairnessEmergencyModeService } from '@/services/acuvital/syntheticPipeline/FairnessEmergencyModeService';
import { createDataRemediationService } from '@/services/acuvital/syntheticPipeline/DataRemediationService';
import { getSyntheticFairnessValidationService } from '@/services/acuvital/syntheticPipeline/SyntheticFairnessValidationService';
import { 
  startServerRemediation, 
  getRemediationStatus, 
  pollRemediationStatus,
  estimateTimeRemaining,
  RemediationJobStatus 
} from '@/services/acuvital/syntheticPipeline/remediationApi';
import {
  startPhenotypeInjection,
  getInjectionStatus,
  pollInjectionStatus,
  estimateInjectionTimeRemaining,
  registerInjectedPhenotypes,
  clearFairnessCacheForRun,
  PhenotypeInjectionJobStatus,
} from '@/services/acuvital/syntheticPipeline/PhenotypeInjectionService';
import {
  SyntheticIndividual, 
  ECGDerivedLabels,
  RPPGSynthesisOutput,
  FairnessReport,
  VALIDATION_CONSTRAINTS,
  FAIRNESS_THRESHOLDS,
  FairnessEmergencyState,
  RemediationProgress,
  RemediationResult,
} from '@/types/syntheticPipelineTypes';
import {
  SyntheticFairnessVerdict,
  DataProvenanceFlags,
} from '@/types/syntheticFairnessTypes';

interface FairnessAuditPanelProps {
  individuals: SyntheticIndividual[];
  labels: ECGDerivedLabels[];
  rppgData: RPPGSynthesisOutput[];
  onAuditComplete: (report: FairnessReport) => void;
  isRunning: boolean;
  setIsRunning: (running: boolean) => void;
  // Database streaming support
  existingPopulationCount: number;
  existingRPPGCount: number;
  existingECGCount: number;
  getPopulationBatchCount: () => Promise<number>;
  loadPopulationBatch: (batchIndex: number) => Promise<SyntheticIndividual[]>;
  getRPPGBatchCount: () => Promise<number>;
  loadRPPGBatch: (batchIndex: number) => Promise<RPPGSynthesisOutput[]>;
  getECGBatchCount: () => Promise<number>;
  loadECGBatch: (batchIndex: number) => Promise<{ ecgData: any[]; labels: ECGDerivedLabels[] }>;
  // Run ID for remediation
  runId?: string;
}

export function FairnessAuditPanel({
  individuals,
  labels,
  rppgData,
  onAuditComplete,
  isRunning,
  setIsRunning,
  existingPopulationCount,
  existingRPPGCount,
  existingECGCount,
  getPopulationBatchCount,
  loadPopulationBatch,
  getRPPGBatchCount,
  loadRPPGBatch,
  getECGBatchCount,
  loadECGBatch,
  runId,
}: FairnessAuditPanelProps) {
  const [progress, setProgress] = useState(0);
  const [report, setReport] = useState<FairnessReport | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [diagnosticsOpen, setDiagnosticsOpen] = useState(false);
  const [alignmentWarnings, setAlignmentWarnings] = useState<string[]>([]);
  const [emergencyState, setEmergencyState] = useState<FairnessEmergencyState | null>(null);
  
  // Remediation state
  const [isRemediating, setIsRemediating] = useState(false);
  const [remediationProgress, setRemediationProgress] = useState<RemediationProgress | null>(null);
  const [remediationResult, setRemediationResult] = useState<RemediationResult | null>(null);
  
  // Server-side remediation state
  const [isServerRemediating, setIsServerRemediating] = useState(false);
  const [serverRemediationJob, setServerRemediationJob] = useState<RemediationJobStatus | null>(null);
  
  // Synthetic Fairness Validation (8-Prompt Stack)
  const [syntheticVerdict, setSyntheticVerdict] = useState<SyntheticFairnessVerdict | null>(null);
  const [showSyntheticDetails, setShowSyntheticDetails] = useState(false);
  
  // Phenotype Injection state (Prompt 8: UI Feedback)
  const [isInjecting, setIsInjecting] = useState(false);
  const [injectionJob, setInjectionJob] = useState<PhenotypeInjectionJobStatus | null>(null);
  
  // Initialize emergency mode service
  const emergencyService = getFairnessEmergencyModeService();
  
  // Update emergency state on mount and after audit
  useEffect(() => {
    setEmergencyState(emergencyService.getEmergencyModeStatus());
  }, [report]);

  // Check if we can audit from memory OR database
  const canAuditFromMemory = individuals.length > 0 && rppgData.length > 0 && labels.length > 0;
  const canAuditFromDB = existingPopulationCount > 0 && existingRPPGCount > 0 && existingECGCount > 0;
  const canAudit = canAuditFromMemory || canAuditFromDB;
  const totalRecords = individuals.length > 0 ? individuals.length : Math.min(existingPopulationCount, existingRPPGCount, existingECGCount);

  const handleAudit = useCallback(async () => {
    if (!canAudit) return;

    // FIX C: Invalidate prior DATA_INSUFFICIENT_FOR_FAIRNESS state
    // Force fresh coverage evaluation - do not reuse previous fairness verdicts
    setSyntheticVerdict(null);
    setReport(null);
    
    console.log('🔄 Starting FRESH fairness evaluation (prior state invalidated)');

    setIsRunning(true);
    setProgress(0);
    setAlignmentWarnings([]);

    try {
      const fairnessService = createFairnessValidationService();
      const validationData: FairnessValidationInput[] = [];

      // STREAMING MODE: Load from database batch by batch
      if (individuals.length === 0 && canAuditFromDB) {
        // Validate runId before proceeding - ENHANCED validation
        if (!runId || runId.length < 10) {
          console.error('❌ Invalid runId for streaming mode:', runId);
          setIsRunning(false);
          return;
        }
        
        setIsStreaming(true);
        console.log(`📊 Fairness Audit: Starting STREAMING MODE for run ${runId}`);
        
        // ENHANCED: Add retry logic for rPPG batch count
        let retryCount = 0;
        const maxRetries = 3;
        let rppgBatchCount = 0;
        
        while (rppgBatchCount === 0 && retryCount < maxRetries) {
          rppgBatchCount = await getRPPGBatchCount();
          if (rppgBatchCount === 0) {
            retryCount++;
            console.log(`⏳ Retry ${retryCount}/${maxRetries} for rPPG batch count...`);
            await new Promise(resolve => setTimeout(resolve, 1000));
          }
        }
        
        const populationBatchCount = await getPopulationBatchCount();
        const ecgBatchCount = await getECGBatchCount();
        const totalBatches = Math.min(populationBatchCount, rppgBatchCount, ecgBatchCount);
        
        // Track alignment warnings
        const warnings: string[] = [];
        if (populationBatchCount !== rppgBatchCount || rppgBatchCount !== ecgBatchCount) {
          warnings.push(`Batch count mismatch: Pop=${populationBatchCount}, rPPG=${rppgBatchCount}, ECG=${ecgBatchCount}. Using ${totalBatches} aligned batches.`);
        }
        
        console.log(`📊 Fairness Audit: Pop batches: ${populationBatchCount}, rPPG batches: ${rppgBatchCount}, ECG batches: ${ecgBatchCount}`);

        for (let batchIdx = 0; batchIdx < totalBatches; batchIdx++) {
          try {
            const [batchIndividuals, batchRPPG, ecgResult] = await Promise.all([
              loadPopulationBatch(batchIdx),
              loadRPPGBatch(batchIdx),
              loadECGBatch(batchIdx),
            ]);
            
            const batchLabels = ecgResult.labels;
            const batchLength = Math.min(batchIndividuals.length, batchRPPG.length, batchLabels.length);
            
            // Create ID lookup for alignment validation
            const individualMap = new Map(batchIndividuals.map(ind => [ind.id, ind]));
            const rppgMap = new Map(batchRPPG.map(r => [r.individualId, r]));
            
            // Match by individual ID for proper alignment
            let matchedCount = 0;
            for (const label of batchLabels) {
              // Labels should have individualId reference
              const individualId = (label as any).individualId || batchIndividuals[matchedCount]?.id;
              const individual = individualMap.get(individualId);
              const rppg = rppgMap.get(individualId);
              
              if (individual && rppg) {
                validationData.push({
                  individual,
                  rppg,
                  labels: label,
                });
                matchedCount++;
              }
            }
            
            // Fallback: if no IDs match, use index-based alignment
            if (matchedCount === 0) {
              for (let i = 0; i < batchLength; i++) {
                if (batchIndividuals[i] && batchRPPG[i] && batchLabels[i]) {
                  validationData.push({
                    individual: batchIndividuals[i],
                    rppg: batchRPPG[i],
                    labels: batchLabels[i],
                  });
                }
              }
            }
            
            setProgress(Math.round(((batchIdx + 1) / totalBatches) * 80));
            
            // Yield for UI
            if (batchIdx % 5 === 0) {
              await new Promise(resolve => requestAnimationFrame(resolve));
            }
          } catch (batchError) {
            console.error(`❌ Error loading batch ${batchIdx}:`, batchError);
            continue;
          }
        }
        
        // Set alignment warnings if any
        if (warnings.length > 0) {
          setAlignmentWarnings(warnings);
        }
      } else {
        // MEMORY MODE: Use in-memory arrays
        console.log('📊 Fairness Audit: Using MEMORY MODE');
        setProgress(25);
        
        for (let i = 0; i < individuals.length; i++) {
          if (rppgData[i] && labels[i]) {
            validationData.push({
              individual: individuals[i],
              rppg: rppgData[i],
              labels: labels[i],
            });
          }
        }
        setProgress(50);
      }

      console.log(`📊 Fairness Audit: Analyzing ${validationData.length} records`);
      setProgress(85);

      // Generate fairness report
      const fairnessReport = fairnessService.generateFairnessReport(validationData);
      
      // NEW: Run Synthetic Fairness Validation (8-Prompt Stack)
      const syntheticService = getSyntheticFairnessValidationService();
      const dataProvenance: DataProvenanceFlags = {
        isGenerated: true,
        isAugmented: false,
        isSimulated: true,
        isBootstrapped: false,
        hasRealAnchors: false,
        hasConsentedScans: false,
        realDataRatio: 0,
      };
      
      const syntheticVerdictResult = await syntheticService.generateSyntheticFairnessReport(
        fairnessReport,
        validationData,
        {
          dataProvenance,
          runPerturbationTests: true,
          checkPriorFailures: true,
        }
      );
      setSyntheticVerdict(syntheticVerdictResult);
      console.log(`🛡️ Synthetic Fairness Verdict: ${syntheticVerdictResult.verdict}`);
      
      // SECTION 13: Check if emergency mode should be triggered
      const auditFailure = emergencyService.shouldEnterEmergencyMode(fairnessReport);
      if (auditFailure || syntheticVerdictResult.verdict === 'FAIL') {
        if (auditFailure) {
          emergencyService.enterEmergencyMode(auditFailure);
        }
      } else if (emergencyService.getEmergencyModeStatus().isActive) {
        // Try to exit emergency mode if currently active
        emergencyService.attemptExitEmergencyMode(fairnessReport);
      }
      setEmergencyState(emergencyService.getEmergencyModeStatus());
      
      setProgress(100);
      setReport(fairnessReport);
      onAuditComplete(fairnessReport);
      console.log(`✅ Fairness Audit complete: ${fairnessReport.allDeltasWithinThreshold ? 'PASSED' : 'FAILED'}`);
      if (emergencyService.getEmergencyModeStatus().isActive) {
        console.log('🚨 FAIRNESS EMERGENCY MODE ACTIVE');
      }
    } catch (err) {
      console.error('Fairness audit failed:', err);
    } finally {
      setIsRunning(false);
      setIsStreaming(false);
    }
  }, [individuals, labels, rppgData, onAuditComplete, setIsRunning, canAudit, canAuditFromDB, getPopulationBatchCount, loadPopulationBatch, getRPPGBatchCount, loadRPPGBatch, getECGBatchCount, loadECGBatch, emergencyService, runId]);

  /**
   * Handle in-place data remediation
   * Applies: Hard Fusion HR, SQI Percentile Mapping, LSS/CCS Re-centering
   */
  const handleRemediateInPlace = useCallback(async () => {
    if (!runId) {
      console.error('No run ID provided for remediation');
      return;
    }

    setIsRemediating(true);
    setRemediationResult(null);

    try {
      const remediationService = createDataRemediationService(runId, (progress) => {
        setRemediationProgress(progress);
      });

      console.log('🔧 Starting in-place data remediation...');
      const result = await remediationService.remediateRPPGData();
      setRemediationResult(result);

      if (result.success) {
        console.log('✅ Remediation complete. Triggering re-audit...');
        // Trigger re-audit after remediation
        await handleAudit();
      }
    } catch (err) {
      console.error('❌ Remediation failed:', err);
    } finally {
      setIsRemediating(false);
    }
  }, [runId, handleAudit]);

  /**
   * Handle SERVER-SIDE data remediation for large datasets (250K+ records)
   * Uses edge function with self-invocation for timeout resilience
   */
  const handleServerRemediation = useCallback(async () => {
    if (!runId) {
      console.error('No run ID provided for server remediation');
      return;
    }

    setIsServerRemediating(true);
    setServerRemediationJob(null);

    try {
      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        console.error('User not authenticated');
        setIsServerRemediating(false);
        return;
      }

      console.log('🚀 Starting server-side remediation for 250K+ records...');
      const response = await startServerRemediation(runId, user.id);

      if (!response.success) {
        console.error('❌ Failed to start server remediation:', response.error);
        setIsServerRemediating(false);
        return;
      }

      console.log(`✅ Server remediation started: job_id=${response.job_id}, total_batches=${response.total_batches}`);

      // Poll for status updates
      const stopPolling = pollRemediationStatus(runId, (status) => {
        setServerRemediationJob(status);
        
        if (status.status === 'completed') {
          console.log('✅ Server remediation complete. Triggering re-audit...');
          setIsServerRemediating(false);
          // Trigger re-audit after completion
          handleAudit();
        } else if (status.status === 'failed') {
          console.error('❌ Server remediation failed:', status.error_message);
          setIsServerRemediating(false);
        }
      }, 3000);

      // Cleanup polling on unmount (this is a simplified approach)
      // In production, you'd want to track this in a ref and cleanup in useEffect
    } catch (err) {
      console.error('❌ Server remediation error:', err);
      setIsServerRemediating(false);
    }
  }, [runId, handleAudit]);

  /**
   * Handle PHENOTYPE INJECTION for missing vascularCompliance labels
   * Prompts 3-8: Injection workflow with UI feedback
   */
  const handlePhenotypeInjection = useCallback(async () => {
    if (!runId) {
      console.error('No run ID provided for phenotype injection');
      return;
    }

    setIsInjecting(true);
    setInjectionJob(null);

    try {
      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        console.error('User not authenticated');
        setIsInjecting(false);
        return;
      }

      console.log('🧬 Starting phenotype injection for missing vascularCompliance...');
      const response = await startPhenotypeInjection(runId, user.id);

      if (!response.success) {
        console.error('❌ Failed to start phenotype injection:', response.error);
        setIsInjecting(false);
        return;
      }

      console.log(`✅ Phenotype injection started: job_id=${response.job_id}, total_batches=${response.total_batches}`);

      // Poll for status updates
      const stopPolling = pollInjectionStatus(runId, (status) => {
        setInjectionJob(status);

        if (status.status === 'completed') {
          console.log('✅ Phenotype injection complete.');
          
          // FIX A & C: Register injected phenotypes and clear stale state
          registerInjectedPhenotypes(runId);
          
          // Clear cached verdict and report before re-audit
          setSyntheticVerdict(null);
          setReport(null);
          
          console.log('🔄 Triggering fresh fairness audit (cache invalidated)...');
          setIsInjecting(false);
          
          // Trigger re-audit after completion
          handleAudit();
        } else if (status.status === 'failed' || status.status === 'validation_failed') {
          console.error('❌ Phenotype injection failed:', status.error_message);
          setIsInjecting(false);
        }
      }, 3000);
    } catch (err) {
      console.error('❌ Phenotype injection error:', err);
      setIsInjecting(false);
    }
  }, [runId, handleAudit]);

  /**
   * SECTION 12 COMPLIANT: Render delta indicator with preferred vs required thresholds
   * Extended to support BP Authority Pattern metrics (SBP/DBP error deltas)
   */
  const renderDeltaIndicator = (delta: number, metricName: 'hrError' | 'sqi' | 'sbpError' | 'dbpError') => {
    const pct = delta * 100;
    
    // Map metric name to threshold key
    const thresholdKey = {
      hrError: 'hrErrorDelta',
      sqi: 'sqiDelta',
      sbpError: 'sbpErrorDelta',
      dbpError: 'dbpErrorDelta',
    }[metricName] as keyof typeof FAIRNESS_THRESHOLDS.required;
    
    const requiredThreshold = FAIRNESS_THRESHOLDS.required[thresholdKey] * 100;
    const preferredThreshold = (FAIRNESS_THRESHOLDS.preferred[thresholdKey as keyof typeof FAIRNESS_THRESHOLDS.preferred] || FAIRNESS_THRESHOLDS.preferred.hrErrorDelta) * 100;
    
    const isRequiredPass = pct <= requiredThreshold;
    const isPreferredPass = pct <= preferredThreshold;
    
    return (
      <div className={`flex items-center gap-2 p-2 rounded ${
        isRequiredPass 
          ? isPreferredPass 
            ? 'bg-green-50 dark:bg-green-950/20' 
            : 'bg-yellow-50 dark:bg-yellow-950/20'
          : 'bg-red-50 dark:bg-red-950/20'
      }`}>
        {isRequiredPass ? (
          isPreferredPass ? (
            <CheckCircle2 className="h-4 w-4 text-green-500" />
          ) : (
            <AlertTriangle className="h-4 w-4 text-yellow-500" />
          )
        ) : (
          <XCircle className="h-4 w-4 text-red-500" />
        )}
        <span className={`text-sm font-medium ${
          isRequiredPass 
            ? isPreferredPass ? 'text-green-700' : 'text-yellow-700'
            : 'text-red-700'
        }`}>
          {pct.toFixed(2)}%
        </span>
        <div className="text-xs text-muted-foreground flex gap-2">
          <span className={isPreferredPass ? 'text-green-600' : 'text-yellow-600'}>
            preferred: ≤{preferredThreshold}%
          </span>
          <span className={isRequiredPass ? 'text-green-600' : 'text-red-600'}>
            required: ≤{requiredThreshold}%
          </span>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* SECTION 13: Emergency Mode Alert */}
      {emergencyState?.isActive && (
        <Alert className="border-red-500/50 bg-red-50 dark:bg-red-950/20">
          <AlertOctagon className="h-4 w-4 text-red-500" />
          <AlertDescription>
            <strong className="text-red-700">🚨 FAIRNESS EMERGENCY MODE ACTIVE</strong>
            <div className="text-sm text-red-600 mt-1">
              Deployment is BLOCKED. Remediation required.
              <br />
              Attempts: {emergencyState.remediationAttempts} | 
              Entered: {emergencyState.enteredAt ? new Date(emergencyState.enteredAt).toLocaleString() : 'N/A'}
            </div>
          </AlertDescription>
        </Alert>
      )}

      {/* Threshold Info with Preferred/Required */}
      <Alert className="border-[hsl(45,50%,52%)]/50 bg-[hsl(45,50%,52%)]/10">
        <Shield className="h-4 w-4 text-[hsl(45,50%,52%)]" />
        <AlertDescription>
          <strong>Fairness Thresholds:</strong>
          <div className="text-sm mt-1">
            • <span className="text-green-600">Preferred: ≤2.5%</span> (HR, BP, SQI - optimal deployment)
            <br />
            • <span className="text-yellow-600">Required: ≤3%</span> (minimum for deployment)
            <br />
            • Pipeline fails and enters Emergency Mode if required threshold exceeded.
          </div>
        </AlertDescription>
      </Alert>

      {/* Configuration */}
      <Card className="border-[hsl(210,100%,95%)]">
        <CardHeader className="pb-3">
          <CardTitle className="text-[hsl(210,100%,13%)] flex items-center gap-2">
            <Shield className="h-5 w-5 text-emerald-500" />
            Fairness & Bias Audit
          </CardTitle>
          <CardDescription>
            Evaluate HR error, BP error, arrhythmia recall, and SQI across subgroups
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Streaming Mode Indicator */}
          {canAuditFromDB && individuals.length === 0 && (
            <Alert className="border-blue-500/50 bg-blue-50 dark:bg-blue-950/20">
              <Database className="h-4 w-4 text-blue-500" />
              <AlertDescription>
                <strong>Streaming Mode:</strong> Loading {totalRecords.toLocaleString()} records from database in batches.
              </AlertDescription>
            </Alert>
          )}

          {/* Input Status */}
          <div className="grid grid-cols-3 gap-2">
            <div className="p-2 bg-[hsl(210,50%,96%)] rounded text-center">
              <div className="text-xs text-muted-foreground">Population</div>
              <div className="font-semibold">
                {individuals.length > 0 
                  ? individuals.length.toLocaleString() 
                  : existingPopulationCount.toLocaleString()}
              </div>
              {individuals.length === 0 && existingPopulationCount > 0 && (
                <Badge variant="outline" className="text-xs mt-1">DB</Badge>
              )}
            </div>
            <div className="p-2 bg-[hsl(210,50%,96%)] rounded text-center">
              <div className="text-xs text-muted-foreground">rPPG Data</div>
              <div className="font-semibold">
                {rppgData.length > 0 
                  ? rppgData.length.toLocaleString() 
                  : existingRPPGCount.toLocaleString()}
              </div>
              {rppgData.length === 0 && existingRPPGCount > 0 && (
                <Badge variant="outline" className="text-xs mt-1">DB</Badge>
              )}
            </div>
            <div className="p-2 bg-[hsl(210,50%,96%)] rounded text-center">
              <div className="text-xs text-muted-foreground">Labels</div>
              <div className="font-semibold">
                {labels.length > 0 
                  ? labels.length.toLocaleString() 
                  : existingECGCount.toLocaleString()}
              </div>
              {labels.length === 0 && existingECGCount > 0 && (
                <Badge variant="outline" className="text-xs mt-1">DB</Badge>
              )}
            </div>
          </div>

          {/* Audit Button */}
          <Button
            onClick={handleAudit}
            disabled={isRunning || !canAudit}
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white"
          >
            {isRunning ? (
              <>Auditing...</>
            ) : (
              <>
                <Play className="h-4 w-4 mr-2" />
                Run Fairness Audit
              </>
            )}
          </Button>

          {!canAudit && (
            <p className="text-xs text-muted-foreground text-center">
              ⚠️ Complete rPPG synthesis first
            </p>
          )}
        </CardContent>
      </Card>

      {/* Progress */}
      {isRunning && (
        <Card className="border-[hsl(45,50%,52%)]/30">
          <CardContent className="pt-4 space-y-4">
            <div className="flex justify-between text-sm">
              <span>Analyzing...</span>
              <span>{progress}%</span>
            </div>
            <Progress value={progress} className="h-2" />
          </CardContent>
        </Card>
      )}

      {/* Results */}
      {report && (
        <>
          {/* NEW: Synthetic Fairness Verdict Badge with Failure Type Classification */}
          {syntheticVerdict && (
            <Card className={`border-2 ${
              syntheticVerdict.verdict === 'PASS' ? 'border-green-500 bg-green-50 dark:bg-green-950/20' :
              syntheticVerdict.verdict === 'CONDITIONAL' ? 'border-yellow-500 bg-yellow-50 dark:bg-yellow-950/20' :
              'border-red-500 bg-red-50 dark:bg-red-950/20'
            }`}>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 flex-wrap">
                  {syntheticVerdict.verdict === 'PASS' ? (
                    <ShieldCheck className="h-5 w-5 text-green-600" />
                  ) : syntheticVerdict.verdict === 'CONDITIONAL' ? (
                    <ShieldAlert className="h-5 w-5 text-yellow-600" />
                  ) : (
                    <XCircle className="h-5 w-5 text-red-600" />
                  )}
                  <span className={
                    syntheticVerdict.verdict === 'PASS' ? 'text-green-700' :
                    syntheticVerdict.verdict === 'CONDITIONAL' ? 'text-yellow-700' :
                    'text-red-700'
                  }>
                    Synthetic Fairness: {syntheticVerdict.verdict}
                  </span>
                  <Badge variant="outline" className="ml-2">
                    {syntheticVerdict.dataType}
                  </Badge>
                  {/* NEW: Failure Type Badge (Prompt 9) */}
                  {syntheticVerdict.verdict === 'FAIL' && (
                    <Badge 
                      variant="destructive" 
                      className="ml-2 text-xs"
                    >
                      {syntheticVerdict.verdictReason[0]?.includes('DATA_INSUFFICIENT') 
                        ? 'DATA COVERAGE FAILURE' 
                        : syntheticVerdict.verdictReason[0]?.includes('Coverage')
                          ? 'COVERAGE GATE FAILURE'
                          : syntheticVerdict.syntheticRiskChecks.modeCollapse.collapsed
                            ? 'MODE COLLAPSE'
                            : 'THRESHOLD VIOLATION'}
                    </Badge>
                  )}
                </CardTitle>
                <CardDescription className={
                  syntheticVerdict.verdict === 'PASS' ? 'text-green-600' :
                  syntheticVerdict.verdict === 'CONDITIONAL' ? 'text-yellow-600' :
                  'text-red-600'
                }>
                  {syntheticVerdict.verdictReason[0]}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* NEW: Enhanced Failure Annotation (Prompt 9) */}
                {syntheticVerdict.verdict === 'FAIL' && (
                  <Alert className="border-red-500/50 bg-red-50 dark:bg-red-950/20">
                    <AlertTriangle className="h-4 w-4 text-red-500" />
                    <AlertDescription className="text-sm text-red-700">
                      {syntheticVerdict.verdictReason[0]?.includes('DATA_INSUFFICIENT') 
                        ? 'This is a DATA COVERAGE failure, not model bias. Add missing phenotype labels to proceed.'
                        : syntheticVerdict.verdictReason[0]?.includes('Coverage')
                          ? 'This is a COVERAGE GATE failure. Ensure all required Fitzpatrick types, BMI categories, and age bands are present.'
                          : 'Synthetic fairness validation failed. Review risk checks below.'}
                    </AlertDescription>
                  </Alert>
                )}

                {/* PHENOTYPE INJECTION CARD - Prompt 8: UI Feedback */}
                {syntheticVerdict.verdict === 'FAIL' && 
                 (syntheticVerdict.verdictReason[0]?.includes('vascularCompliance') || 
                  syntheticVerdict.verdictReason[0]?.includes('DATA_INSUFFICIENT')) && 
                 runId && (
                  <Card className="border-blue-500/50 bg-blue-50 dark:bg-blue-950/20">
                    <CardHeader className="pb-3">
                      <CardTitle className="flex items-center gap-2 text-blue-700">
                        <Syringe className="h-5 w-5" />
                        Phenotype Injection Required
                      </CardTitle>
                      <CardDescription className="text-blue-600">
                        Existing synthetic data is missing the vascularCompliance phenotype.
                        Inject this derived phenotype to enable fairness evaluation.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <Alert className="border-blue-400/50 bg-blue-100 dark:bg-blue-950/30">
                        <Database className="h-4 w-4 text-blue-600" />
                        <AlertDescription className="text-blue-700 text-sm">
                          <strong>Prompt 5 (Physiological Computation):</strong> vascularCompliance is derived
                          from age, BMI, and clinical conditions using deterministic physiological coupling.
                          <br />
                          <span className="text-xs">Skin type will NOT be inferred or modified.</span>
                        </AlertDescription>
                      </Alert>

                      {/* Injection Progress */}
                      {(isInjecting || injectionJob) && (
                        <div className="space-y-3">
                          <div className="flex justify-between text-sm">
                            <span className="text-blue-700 capitalize">
                              Status: {injectionJob?.status || 'starting'}
                            </span>
                            <span className="text-blue-600">
                              {injectionJob?.current_batch || 0}/{injectionJob?.total_batches || 0} batches
                            </span>
                          </div>
                          <Progress 
                            value={injectionJob?.total_batches && injectionJob.total_batches > 0
                              ? (injectionJob.current_batch / injectionJob.total_batches) * 100 
                              : 0
                            } 
                            className="h-2"
                          />
                          <div className="grid grid-cols-3 gap-2 text-xs">
                            <div className="text-center p-2 bg-red-100 dark:bg-red-900/30 rounded">
                              <div className="font-medium">Low</div>
                              <div>{injectionJob?.distribution?.low || 0}</div>
                            </div>
                            <div className="text-center p-2 bg-yellow-100 dark:bg-yellow-900/30 rounded">
                              <div className="font-medium">Medium</div>
                              <div>{injectionJob?.distribution?.medium || 0}</div>
                            </div>
                            <div className="text-center p-2 bg-green-100 dark:bg-green-900/30 rounded">
                              <div className="font-medium">High</div>
                              <div>{injectionJob?.distribution?.high || 0}</div>
                            </div>
                          </div>
                          <div className="text-xs text-blue-600">
                            {injectionJob?.records_processed?.toLocaleString() || 0} records processed
                            {(() => {
                              const est = injectionJob && estimateInjectionTimeRemaining(injectionJob);
                              return est ? ` • ~${est.minutes}m ${est.seconds}s remaining` : '';
                            })()}
                          </div>
                        </div>
                      )}

                      {/* Injection Complete */}
                      {injectionJob?.status === 'completed' && (
                        <Alert className="border-green-500/50 bg-green-50 dark:bg-green-950/20">
                          <CheckCircle2 className="h-4 w-4 text-green-500" />
                          <AlertDescription className="text-green-700 text-sm">
                            <strong>✅ Phenotype Injection Complete</strong>
                            <div className="text-xs mt-1">
                              {injectionJob.records_processed?.toLocaleString()} records injected
                              <br />
                              Distribution: L:{injectionJob.distribution?.low} M:{injectionJob.distribution?.medium} H:{injectionJob.distribution?.high}
                            </div>
                          </AlertDescription>
                        </Alert>
                      )}

                      {/* Injection Failed */}
                      {(injectionJob?.status === 'failed' || injectionJob?.status === 'validation_failed') && (
                        <Alert className="border-red-500/50 bg-red-50 dark:bg-red-950/20">
                          <XCircle className="h-4 w-4 text-red-500" />
                          <AlertDescription className="text-red-700 text-sm">
                            <strong>❌ Injection {injectionJob.status === 'validation_failed' ? 'Validation Failed' : 'Failed'}</strong>
                            <div className="text-xs mt-1">{injectionJob.error_message}</div>
                            {injectionJob.validation_result?.errors && (
                              <div className="text-xs mt-1">
                                Errors: {injectionJob.validation_result.errors.join(', ')}
                              </div>
                            )}
                          </AlertDescription>
                        </Alert>
                      )}

                      <Button
                        onClick={handlePhenotypeInjection}
                        disabled={isInjecting || isRemediating || isServerRemediating || isRunning}
                        className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                      >
                        {isInjecting ? (
                          <>
                            <Loader className="h-4 w-4 mr-2 animate-spin" />
                            Injecting Phenotypes... {injectionJob && injectionJob.total_batches > 0
                              ? `${Math.round((injectionJob.current_batch / injectionJob.total_batches) * 100)}%`
                              : '0%'
                            }
                          </>
                        ) : (
                          <>
                            <Syringe className="h-4 w-4 mr-2" />
                            Inject Missing Phenotypes
                          </>
                        )}
                      </Button>
                    </CardContent>
                  </Card>
                )}

                {/* Reason List */}
                <div className="space-y-1">
                  <div className="text-sm font-medium">Reason:</div>
                  {syntheticVerdict.verdictReason.map((reason, idx) => (
                    <div key={idx} className="text-xs text-muted-foreground pl-2">• {reason}</div>
                  ))}
                </div>

                {/* Synthetic Risk Checks */}
                <Collapsible open={showSyntheticDetails} onOpenChange={setShowSyntheticDetails}>
                  <CollapsibleTrigger asChild>
                    <Button variant="ghost" size="sm" className="w-full">
                      <ChevronDown className={`h-4 w-4 mr-2 transition-transform ${showSyntheticDetails ? 'rotate-180' : ''}`} />
                      Synthetic Risk Checks
                    </Button>
                  </CollapsibleTrigger>
                  <CollapsibleContent className="mt-3 space-y-3">
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      {/* Mode Collapse */}
                      <div className={`p-2 rounded ${
                        syntheticVerdict.syntheticRiskChecks.modeCollapse.collapsed 
                          ? 'bg-red-100 dark:bg-red-900/30' 
                          : 'bg-green-100 dark:bg-green-900/30'
                      }`}>
                        <div className="flex items-center gap-1">
                          {syntheticVerdict.syntheticRiskChecks.modeCollapse.collapsed ? (
                            <XCircle className="h-3 w-3 text-red-500" />
                          ) : (
                            <CheckCircle2 className="h-3 w-3 text-green-500" />
                          )}
                          <span className="font-medium">Mode Collapse</span>
                        </div>
                        <div className="text-muted-foreground mt-1">
                          {syntheticVerdict.syntheticRiskChecks.modeCollapse.collapsed 
                            ? 'DETECTED ⚠️' 
                            : 'NOT DETECTED ✅'}
                        </div>
                        <div className="text-muted-foreground">
                          Score: {(syntheticVerdict.syntheticRiskChecks.modeCollapse.collapseScore * 100).toFixed(1)}%
                        </div>
                      </div>

                      {/* Prior Failure Recurrence */}
                      <div className={`p-2 rounded ${
                        syntheticVerdict.priorFailureRecurrence 
                          ? 'bg-red-100 dark:bg-red-900/30' 
                          : 'bg-green-100 dark:bg-green-900/30'
                      }`}>
                        <div className="flex items-center gap-1">
                          {syntheticVerdict.priorFailureRecurrence ? (
                            <XCircle className="h-3 w-3 text-red-500" />
                          ) : (
                            <CheckCircle2 className="h-3 w-3 text-green-500" />
                          )}
                          <span className="font-medium">Prior Failure</span>
                        </div>
                        <div className="text-muted-foreground mt-1">
                          {syntheticVerdict.priorFailureRecurrence ? 'RECURRENCE ⚠️' : 'NO RECURRENCE ✅'}
                        </div>
                      </div>

                      {/* Perturbation Robustness */}
                      {syntheticVerdict.syntheticRiskChecks.perturbationRobustness && (
                        <div className={`p-2 rounded ${
                          syntheticVerdict.syntheticRiskChecks.perturbationRobustness.isOverConstrained 
                            ? 'bg-red-100 dark:bg-red-900/30' 
                            : syntheticVerdict.syntheticRiskChecks.perturbationRobustness.robustnessLevel === 'ROBUST'
                              ? 'bg-green-100 dark:bg-green-900/30'
                              : 'bg-yellow-100 dark:bg-yellow-900/30'
                        }`}>
                          <div className="flex items-center gap-1">
                            <Activity className="h-3 w-3" />
                            <span className="font-medium">Perturbation</span>
                          </div>
                          <div className="text-muted-foreground mt-1">
                            {syntheticVerdict.syntheticRiskChecks.perturbationRobustness.robustnessLevel}
                          </div>
                        </div>
                      )}

                      {/* Population Coverage */}
                      <div className={`p-2 rounded ${
                        syntheticVerdict.syntheticRiskChecks.populationCoverage.coveragePassed 
                          ? 'bg-green-100 dark:bg-green-900/30' 
                          : 'bg-red-100 dark:bg-red-900/30'
                      }`}>
                        <div className="flex items-center gap-1">
                          <Users className="h-3 w-3" />
                          <span className="font-medium">Coverage</span>
                        </div>
                        <div className="text-muted-foreground mt-1">
                          {syntheticVerdict.syntheticRiskChecks.populationCoverage.coveragePassed 
                            ? 'PASSED ✅' 
                            : 'FAILED ⚠️'}
                        </div>
                      </div>
                    </div>

                    {/* Overall Risk Level */}
                    <div className={`p-2 rounded text-center ${
                      syntheticVerdict.syntheticRiskChecks.overallRiskLevel === 'LOW' ? 'bg-green-100 dark:bg-green-900/30' :
                      syntheticVerdict.syntheticRiskChecks.overallRiskLevel === 'MEDIUM' ? 'bg-yellow-100 dark:bg-yellow-900/30' :
                      syntheticVerdict.syntheticRiskChecks.overallRiskLevel === 'HIGH' ? 'bg-orange-100 dark:bg-orange-900/30' :
                      'bg-red-100 dark:bg-red-900/30'
                    }`}>
                      <span className="text-sm font-medium">Overall Risk: {syntheticVerdict.syntheticRiskChecks.overallRiskLevel}</span>
                    </div>

                    {/* Deployment Constraints */}
                    {syntheticVerdict.deploymentConstraints.length > 0 && (
                      <div className="p-3 bg-muted/50 rounded-lg">
                        <div className="text-sm font-medium mb-2">Deployment Constraints:</div>
                        {syntheticVerdict.deploymentConstraints.map((constraint, idx) => (
                          <div key={idx} className="flex items-start gap-2 text-xs text-muted-foreground mb-1">
                            <AlertTriangle className={`h-3 w-3 mt-0.5 flex-shrink-0 ${
                              constraint.severity === 'CRITICAL' ? 'text-red-500' :
                              constraint.severity === 'WARNING' ? 'text-yellow-500' :
                              'text-blue-500'
                            }`} />
                            <span>{constraint.description}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Prompt 8: Never Again Assertion */}
                    <div className="p-2 bg-muted/30 rounded text-xs text-center italic text-muted-foreground">
                      "Synthetic fairness must be proven against prior synthetic failures, not inferred from current success."
                    </div>
                  </CollapsibleContent>
                </Collapsible>
              </CardContent>
            </Card>
          )}

          {/* Overall Status */}
          <Card className={report.allDeltasWithinThreshold ? 'border-green-500' : 'border-red-500'}>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2">
                {report.allDeltasWithinThreshold ? (
                  <>
                    <CheckCircle2 className="h-5 w-5 text-green-500" />
                    <span className="text-green-700">Fairness Audit PASSED</span>
                  </>
                ) : (
                  <>
                    <XCircle className="h-5 w-5 text-red-500" />
                    <span className="text-red-700">Fairness Audit FAILED</span>
                  </>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Delta Metrics with Preferred/Required */}
              <div className="space-y-2">
                <div className="text-sm font-medium">Maximum Performance Deltas</div>
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm">HR Error Delta</span>
                    {renderDeltaIndicator(report.maxHRErrorDelta, 'hrError')}
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Arrhythmia Recall Delta</span>
                    {renderDeltaIndicator(report.maxArrhythmiaRecallDelta, 'hrError')}
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm">SQI Delta</span>
                    {renderDeltaIndicator(report.maxSQIDelta, 'sqi')}
                  </div>
                  
                  {/* BP Authority Pattern Metrics */}
                  {report.maxSBPErrorDelta !== undefined && (
                    <div className="flex justify-between items-center">
                      <span className="text-sm">SBP Error Delta</span>
                      {renderDeltaIndicator(report.maxSBPErrorDelta, 'sbpError')}
                    </div>
                  )}
                  {report.maxDBPErrorDelta !== undefined && (
                    <div className="flex justify-between items-center">
                      <span className="text-sm">DBP Error Delta</span>
                      {renderDeltaIndicator(report.maxDBPErrorDelta, 'dbpError')}
                    </div>
                  )}
                </div>
              </div>

              {/* Diagnostic Details for Failed Audits */}
              {!report.allDeltasWithinThreshold && (
                <Collapsible open={diagnosticsOpen} onOpenChange={setDiagnosticsOpen}>
                  <CollapsibleTrigger asChild>
                    <Button variant="outline" className="w-full mt-4">
                      <ChevronDown className={`h-4 w-4 mr-2 transition-transform ${diagnosticsOpen ? 'rotate-180' : ''}`} />
                      View Diagnostic Details
                    </Button>
                  </CollapsibleTrigger>
                  <CollapsibleContent className="mt-4 space-y-4">
                    {/* Worst Performing Subgroups */}
                    <div className="p-3 bg-red-50 dark:bg-red-950/20 rounded-lg">
                      <div className="flex items-center gap-2 mb-2">
                        <AlertTriangle className="h-4 w-4 text-red-500" />
                        <span className="text-sm font-medium text-red-700">Highest Error Subgroups</span>
                      </div>
                      <div className="space-y-1 text-xs">
                        {Object.entries(report.fitzpatrickPerformance)
                          .sort((a, b) => b[1].hrError - a[1].hrError)
                          .slice(0, 3)
                          .map(([type, metrics]) => (
                            <div key={type} className="flex justify-between">
                              <span>Fitzpatrick Type {type}</span>
                              <span className="font-mono text-red-600">
                                HR Error: {metrics.hrError.toFixed(3)} | SQI: {metrics.sqi.toFixed(3)}
                              </span>
                            </div>
                          ))}
                      </div>
                    </div>

                    {/* Alignment Warnings */}
                    {alignmentWarnings.length > 0 && (
                      <div className="p-3 bg-yellow-50 dark:bg-yellow-950/20 rounded-lg">
                        <div className="flex items-center gap-2 mb-2">
                          <AlertTriangle className="h-4 w-4 text-yellow-600" />
                          <span className="text-sm font-medium text-yellow-700">Data Alignment Warnings</span>
                        </div>
                        <ul className="text-xs text-yellow-700 space-y-1">
                          {alignmentWarnings.map((warning, idx) => (
                            <li key={idx}>• {warning}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Recommendations */}
                    <div className="p-3 bg-blue-50 dark:bg-blue-950/20 rounded-lg">
                      <div className="flex items-center gap-2 mb-2">
                        <Lightbulb className="h-4 w-4 text-blue-500" />
                        <span className="text-sm font-medium text-blue-700">Recommendations</span>
                      </div>
                      <ul className="text-xs text-blue-700 space-y-1">
                        <li>• Regenerate rPPG data with updated noise compensation</li>
                        <li>• Verify population distribution is balanced across Fitzpatrick types</li>
                        <li>• Consider increasing sample size for underrepresented subgroups</li>
                        <li>• Review camera simulation parameters for darker skin tones</li>
                      </ul>
                    </div>
                  </CollapsibleContent>
                </Collapsible>
              )}

              {/* SERVER-SIDE Remediation Card - For Large Datasets (250K+) */}
              {!report.allDeltasWithinThreshold && runId && (
                <Card className="border-purple-300 bg-purple-50 dark:bg-purple-950/20">
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-purple-700">
                      <Server className="h-5 w-5" />
                      Server-Side Remediation (250K+ Records)
                    </CardTitle>
                    <CardDescription className="text-purple-600">
                      Process all synthetic data on the server to ensure completion
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <Alert className="border-purple-500/50 bg-purple-100 dark:bg-purple-950/30">
                      <Database className="h-4 w-4 text-purple-600" />
                      <AlertDescription className="text-purple-700 text-sm">
                        <strong>Recommended for large datasets.</strong> Runs on the server with automatic 
                        resume capability. Processes ~2,500 batches in chunks to survive timeouts.
                      </AlertDescription>
                    </Alert>

                    <div className="text-sm text-purple-700 space-y-1">
                      <p><strong>Fixes Applied:</strong></p>
                      <ul className="list-disc list-inside text-xs space-y-0.5">
                        <li>Hard Fusion HR: 70% timing / 30% amplitude (fallback 72 bpm)</li>
                        <li>SQI Percentile Mapping: Gate on percentile ≥40</li>
                        <li>TCS-Dominant SQI: TCS=0.40, MSS=0.25, LSS=0.20, CCS=0.15</li>
                        <li>LSS/CCS Normalization: z-score + sigmoid(-1.2x)</li>
                      </ul>
                    </div>

                    {/* Server Remediation Progress */}
                    {isServerRemediating && serverRemediationJob && (
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-purple-700 capitalize">
                            Status: {serverRemediationJob.status}
                          </span>
                          <span className="text-purple-600">
                            {serverRemediationJob.current_batch}/{serverRemediationJob.total_batches} batches
                          </span>
                        </div>
                        <Progress 
                          value={serverRemediationJob.total_batches > 0 
                            ? (serverRemediationJob.current_batch / serverRemediationJob.total_batches) * 100 
                            : 0
                          } 
                          className="h-2"
                        />
                        <div className="flex justify-between text-xs text-purple-600">
                          <span>{serverRemediationJob.records_processed?.toLocaleString() || 0} records processed</span>
                          {(() => {
                            const est = estimateTimeRemaining(serverRemediationJob);
                            return est ? <span>~{est.minutes}m {est.seconds}s remaining</span> : null;
                          })()}
                        </div>
                      </div>
                    )}

                    {/* Server Remediation Complete */}
                    {serverRemediationJob?.status === 'completed' && (
                      <Alert className="border-green-500/50 bg-green-50 dark:bg-green-950/20">
                        <CheckCircle2 className="h-4 w-4 text-green-500" />
                        <AlertDescription className="text-green-700 text-sm">
                          <strong>✅ Server Remediation Complete</strong>
                          <div className="text-xs mt-1">
                            {serverRemediationJob.records_processed?.toLocaleString()} records remediated
                          </div>
                        </AlertDescription>
                      </Alert>
                    )}

                    {/* Server Remediation Failed */}
                    {serverRemediationJob?.status === 'failed' && (
                      <Alert className="border-red-500/50 bg-red-50 dark:bg-red-950/20">
                        <XCircle className="h-4 w-4 text-red-500" />
                        <AlertDescription className="text-red-700 text-sm">
                          <strong>❌ Remediation Failed</strong>
                          <div className="text-xs mt-1">{serverRemediationJob.error_message}</div>
                        </AlertDescription>
                      </Alert>
                    )}

                    <Button
                      onClick={handleServerRemediation}
                      disabled={isServerRemediating || isRemediating || isRunning}
                      className="w-full bg-purple-600 hover:bg-purple-700 text-white"
                    >
                      {isServerRemediating ? (
                        <>
                          <Loader className="h-4 w-4 mr-2 animate-spin" />
                          Server Processing... {serverRemediationJob && serverRemediationJob.total_batches > 0
                            ? `${Math.round((serverRemediationJob.current_batch / serverRemediationJob.total_batches) * 100)}%`
                            : '0%'
                          }
                        </>
                      ) : (
                        <>
                          <Server className="h-4 w-4 mr-2" />
                          Run Server Remediation (~60-90 min)
                        </>
                      )}
                    </Button>
                  </CardContent>
                </Card>
              )}

              {/* Client-Side Remediation Card - For Smaller Datasets */}
              {!report.allDeltasWithinThreshold && runId && (
                <Card className="border-orange-300 bg-orange-50 dark:bg-orange-950/20">
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-orange-700">
                      <Wrench className="h-5 w-5" />
                      In-Place Data Remediation (Client-Side)
                    </CardTitle>
                    <CardDescription className="text-orange-600">
                      For smaller datasets or testing. May timeout on 250K+ records.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* Progress during remediation */}
                    {isRemediating && remediationProgress && (
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-orange-700">
                            Phase: {remediationProgress.phase}
                          </span>
                          <span className="text-orange-600">
                            {remediationProgress.completedBatches}/{remediationProgress.totalBatches} batches
                          </span>
                        </div>
                        <Progress 
                          value={remediationProgress.totalBatches > 0 
                            ? (remediationProgress.completedBatches / remediationProgress.totalBatches) * 100 
                            : 0
                          } 
                          className="h-2"
                        />
                        {remediationProgress.estimatedTimeRemaining > 0 && (
                          <p className="text-xs text-orange-600">
                            Est. time remaining: {remediationProgress.estimatedTimeRemaining}s
                          </p>
                        )}
                      </div>
                    )}

                    {/* Remediation Result */}
                    {remediationResult && (
                      <Alert className={remediationResult.success 
                        ? "border-green-500/50 bg-green-50 dark:bg-green-950/20" 
                        : "border-yellow-500/50 bg-yellow-50 dark:bg-yellow-950/20"
                      }>
                        <AlertDescription>
                          {remediationResult.success ? (
                            <div className="text-green-700 text-sm">
                              <strong>✅ Remediation Complete</strong>
                              <div className="text-xs mt-1">
                                {remediationResult.recordsRemediated.toLocaleString()} records in {remediationResult.batchesRemediated} batches
                              </div>
                            </div>
                          ) : (
                            <div className="text-yellow-700 text-sm">
                              <strong>⚠️ Remediation Completed with Errors</strong>
                              <div className="text-xs mt-1">
                                {remediationResult.batchesRemediated} of {remediationProgress?.totalBatches || 'N/A'} batches processed
                                <br/>
                                {remediationResult.recordsRemediated.toLocaleString()} records remediated
                              </div>
                              {remediationProgress?.errors && remediationProgress.errors.length > 0 && (
                                <div className="text-xs mt-2 max-h-24 overflow-y-auto">
                                  <strong>Errors ({remediationProgress.errors.length}):</strong>
                                  <ul className="list-disc list-inside">
                                    {remediationProgress.errors.slice(0, 5).map((err, idx) => (
                                      <li key={idx}>{err}</li>
                                    ))}
                                    {remediationProgress.errors.length > 5 && (
                                      <li>...and {remediationProgress.errors.length - 5} more</li>
                                    )}
                                  </ul>
                                </div>
                              )}
                            </div>
                          )}
                        </AlertDescription>
                      </Alert>
                    )}

                    <Button
                      onClick={handleRemediateInPlace}
                      disabled={isRemediating || isServerRemediating || isRunning}
                      variant="outline"
                      className="w-full border-orange-300 text-orange-700 hover:bg-orange-100"
                    >
                      {isRemediating ? (
                        <>
                          <Loader className="h-4 w-4 mr-2 animate-spin" />
                          Remediating... {remediationProgress && remediationProgress.totalBatches > 0
                            ? `${Math.round((remediationProgress.completedBatches / remediationProgress.totalBatches) * 100)}%`
                            : '0%'
                          }
                        </>
                      ) : (
                        <>
                          <Wrench className="h-4 w-4 mr-2" />
                          Client Remediate (Small Datasets)
                        </>
                      )}
                    </Button>
                  </CardContent>
                </Card>
              )}
            </CardContent>
          </Card>

          {/* Fitzpatrick Breakdown */}
          <Card className="border-[hsl(210,100%,95%)]">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <Users className="h-4 w-4" />
                Performance by Fitzpatrick Type
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 gap-2">
                {Object.entries(report.fitzpatrickPerformance).map(([type, metrics]) => (
                  <div key={type} className="p-2 bg-[hsl(210,50%,96%)] rounded text-xs">
                    <div className="font-medium">Type {type}</div>
                    <div className="text-muted-foreground">n={metrics.count.toLocaleString()}</div>
                    <div>HR Err: {metrics.hrError.toFixed(2)}</div>
                    <div>SQI: {metrics.sqi.toFixed(2)}</div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Region Breakdown */}
          <Card className="border-[hsl(210,100%,95%)]">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <Globe2 className="h-4 w-4" />
                Performance by Region
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 gap-2">
                {Object.entries(report.regionPerformance).map(([region, metrics]) => (
                  <div key={region} className="p-2 bg-[hsl(210,50%,96%)] rounded text-xs">
                    <div className="font-medium">{region.replace('_', ' ')}</div>
                    <div className="text-muted-foreground">n={metrics.count.toLocaleString()}</div>
                    <div>HR Err: {metrics.hrError.toFixed(2)}</div>
                    <div>P95: {metrics.p95Error.toFixed(2)}</div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
