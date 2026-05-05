/**
 * rPPG Synthesis Panel
 * Generate camera-observable pulse signals from ECG
 * With persistence support for resuming across sessions
 * Includes Auto-Remediation for Fairness validation
 * 
 * v1.3: Server-side job queue for resilient background processing
 */

import React, { useState, useCallback, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Camera, Play, CheckCircle2, Palette, Signal, Database, RefreshCw, AlertTriangle, Wand2, Server, XCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { createRPPGSynthesisService } from '@/services/acuvital/syntheticPipeline/RPPGSynthesisService';
import { createFairnessAutoRemediationService, RemediationProgress } from '@/services/acuvital/syntheticPipeline/FairnessAutoRemediationService';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { 
  SyntheticIndividual, 
  ECGGroundTruth, 
  ECGDerivedLabels,
  RPPGSynthesisOutput,
  FitzpatrickType 
} from '@/types/syntheticPipelineTypes';

interface RPPGSynthesisPanelProps {
  individuals: SyntheticIndividual[];
  ecgData: ECGGroundTruth[];
  labels: ECGDerivedLabels[];
  onGenerationComplete: (rppgData: RPPGSynthesisOutput[]) => void;
  isRunning: boolean;
  setIsRunning: (running: boolean) => void;
  runId: string | null;
  saveRPPGBatch: (batchIndex: number, rppgData: RPPGSynthesisOutput[], overrideRunId?: string) => Promise<boolean>;
  batchSize: number;
  existingCount: number;
  ensureRunExists: (targetCount?: number, seed?: number) => Promise<string | null>;
  // Database streaming support
  existingPopulationCount: number;
  existingECGCount: number;
  getPopulationBatchCount: () => Promise<number>;
  loadPopulationBatch: (batchIndex: number) => Promise<SyntheticIndividual[]>;
  getECGBatchCount: () => Promise<number>;
  loadECGBatch: (batchIndex: number) => Promise<{ ecgData: ECGGroundTruth[]; labels: ECGDerivedLabels[] }>;
  // Resume support - accepts optional runId to support fresh queries after ensureRunExists
  getLastRPPGBatchIndex: (overrideRunId?: string) => Promise<number>;
  getRPPGRecordCount: (overrideRunId?: string) => Promise<number>;
  // Regeneration support (with progress callback)
  clearModuleData: (module: 'population' | 'ecg' | 'rppg' | 'bp' | 'circadian', onProgress?: (progress: number) => void) => Promise<boolean>;
}

export function RPPGSynthesisPanel({
  individuals,
  ecgData,
  labels,
  onGenerationComplete,
  isRunning,
  setIsRunning,
  runId,
  saveRPPGBatch,
  batchSize,
  existingCount,
  ensureRunExists,
  existingPopulationCount,
  existingECGCount,
  getPopulationBatchCount,
  loadPopulationBatch,
  getECGBatchCount,
  loadECGBatch,
  getLastRPPGBatchIndex,
  getRPPGRecordCount,
  clearModuleData,
}: RPPGSynthesisPanelProps) {
  const { toast } = useToast();
  const { user } = useAuth();
  const [progress, setProgress] = useState(0);
  const [processedCount, setProcessedCount] = useState(existingCount);
  const [persistedCount, setPersistedCount] = useState(existingCount);
  // Track the high-water mark to prevent visible rollback from stale DB counts
  const highWaterMarkRef = React.useRef(existingCount);
  const isRunningRef = React.useRef(false);
  // Stable ref for saveRPPGBatch so async queue always uses latest function
  const saveRPPGBatchRef = React.useRef(saveRPPGBatch);
  React.useEffect(() => { saveRPPGBatchRef.current = saveRPPGBatch; }, [saveRPPGBatch]);
  // Cooldown after generation completes — prevents DB count from regressing display
  const completionCooldownRef = React.useRef(false);
  
  // Keep isRunningRef in sync
  React.useEffect(() => {
    isRunningRef.current = isRunning;
    if (!isRunning) {
      // Start a cooldown: for 15s after stopping, don't sync from parent
      completionCooldownRef.current = true;
      const timer = setTimeout(() => { completionCooldownRef.current = false; }, 15000);
      return () => clearTimeout(timer);
    }
  }, [isRunning]);
  
  // Only sync existingCount from parent when NOT running, NOT in cooldown, AND value is higher
  React.useEffect(() => {
    if (!isRunningRef.current && !completionCooldownRef.current && existingCount > highWaterMarkRef.current) {
      highWaterMarkRef.current = existingCount;
      setProcessedCount(existingCount);
      setPersistedCount(existingCount);
    }
  }, [existingCount]);
  const [fitzpatrickStats, setFitzpatrickStats] = useState<Record<FitzpatrickType, { count: number; avgSQI: number; avgSNR: number }>>({} as any);
  const [skinToneIndependence, setSkinToneIndependence] = useState<boolean | null>(null);
  const [savedBatches, setSavedBatches] = useState(0);
  const [persistenceDegraded, setPersistenceDegraded] = useState(false);
  const [resumeFromBatch, setResumeFromBatch] = useState<number | null>(null);
  const [isResuming, setIsResuming] = useState(false);
  const [forceRegenerate, setForceRegenerate] = useState(false);
  
  // Auto-remediation state
  const [isRemediating, setIsRemediating] = useState(false);
  const [remediationProgress, setRemediationProgress] = useState<RemediationProgress | null>(null);
  const [lastRemediationResult, setLastRemediationResult] = useState<{
    passed: boolean;
    hrDelta: number;
  } | null>(null);

  // Server-side job state
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [serverJobProgress, setServerJobProgress] = useState<{
    currentBatch: number;
    totalBatches: number;
    recordsProcessed: number;
    status: string;
  } | null>(null);
  const [useServerMode, setUseServerMode] = useState(true); // Default to server mode

  // Check if we can generate from memory OR database
  const canGenerateFromMemory = individuals.length > 0 && ecgData.length > 0 && labels.length > 0;
  const canGenerateFromDB = existingPopulationCount > 0 && existingECGCount > 0;
  const canGenerate = canGenerateFromMemory || canGenerateFromDB;
  const totalPopulation = individuals.length > 0 ? individuals.length : existingPopulationCount;
  const totalECG = ecgData.length > 0 ? ecgData.length : existingECGCount;

  // Maximum records cap for this round of generation
  const MAX_RECORDS = 250000;
  
  // Check if regeneration is needed (any existing data was generated before fairness fix)
  // Show regenerate button when there's existing data that needs to be replaced
  const needsRegeneration = existingCount > 0;

  // Subscribe to job progress via Realtime
  useEffect(() => {
    if (!activeJobId) return;

    console.log(`[RPPGSynthesisPanel] Subscribing to job progress: ${activeJobId}`);
    
    const channel = supabase
      .channel(`remediation-job-${activeJobId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'acuvital_synthetic_remediation_jobs',
          filter: `id=eq.${activeJobId}`,
        },
        (payload) => {
          const job = payload.new as {
            status: string;
            current_batch: number;
            total_batches: number;
            records_processed: number;
            hr_error_delta: number | null;
            passed_threshold: boolean | null;
            error_message: string | null;
          };

          console.log(`[RPPGSynthesisPanel] Job update:`, job.status, job.current_batch, job.total_batches);

          setServerJobProgress({
            currentBatch: job.current_batch,
            totalBatches: job.total_batches,
            recordsProcessed: job.records_processed,
            status: job.status,
          });

          // Calculate progress percentage
          if (job.total_batches > 0) {
            const percent = (job.current_batch / job.total_batches) * 100;
            setProgress(percent);
            setRemediationProgress({
              step: job.status === 'completed' ? 'complete' : 'regenerating',
              percent: Math.round(percent),
              message: `Batch ${job.current_batch}/${job.total_batches} (${job.records_processed.toLocaleString()} records)`,
            });
          }

          // Handle completion
          if (job.status === 'completed') {
            setIsRemediating(false);
            setActiveJobId(null);
            setLastRemediationResult({
              passed: job.passed_threshold ?? false,
              hrDelta: (job.hr_error_delta ?? 0) * 100,
            });
            toast({
              title: job.passed_threshold ? "Fairness Audit PASSED ✓" : "Fairness Audit FAILED",
              description: `HR Error Delta: ${((job.hr_error_delta ?? 0) * 100).toFixed(2)}% (threshold: 3%)`,
              variant: job.passed_threshold ? "default" : "destructive",
            });
          }

          // Handle failure
          if (job.status === 'failed') {
            setIsRemediating(false);
            setActiveJobId(null);
            toast({
              title: "Server-Side Remediation Failed",
              description: job.error_message || "An error occurred during processing.",
              variant: "destructive",
            });
          }
        }
      )
      .subscribe();

    return () => {
      console.log(`[RPPGSynthesisPanel] Unsubscribing from job: ${activeJobId}`);
      supabase.removeChannel(channel);
    };
  }, [activeJobId, toast]);

  // Health check: periodically verify job is still progressing and re-invoke if stalled
  useEffect(() => {
    if (!activeJobId || !isRemediating) return;

    const STALE_THRESHOLD_MS = 2 * 60 * 1000; // 2 minutes
    const CHECK_INTERVAL_MS = 60 * 1000; // Check every minute

    console.log(`[RPPGSynthesisPanel] Starting health check for job: ${activeJobId}`);

    const healthCheckInterval = setInterval(async () => {
      try {
        const { data: job, error } = await supabase
          .from('acuvital_synthetic_remediation_jobs' as never)
          .select('last_heartbeat, status, current_batch, total_batches')
          .eq('id', activeJobId)
          .single();

        if (error || !job) {
          console.warn(`[RPPGSynthesisPanel] Health check: job not found`);
          return;
        }

        const typedJob = job as { last_heartbeat: string; status: string; current_batch: number; total_batches: number };

        if (typedJob.status === 'processing') {
          const lastHeartbeat = new Date(typedJob.last_heartbeat).getTime();
          const now = Date.now();
          const staleDuration = now - lastHeartbeat;

          if (staleDuration > STALE_THRESHOLD_MS) {
            console.log(`[RPPGSynthesisPanel] Job appears stalled (${Math.round(staleDuration / 1000)}s since heartbeat), re-invoking processor`);
            
            await supabase.functions.invoke('synthetic-remediation-processor', {
              body: { action: 'continue', job_id: activeJobId }
            });

            toast({
              title: "Auto-Recovery",
              description: `Resuming stalled job from batch ${typedJob.current_batch}/${typedJob.total_batches}`,
            });
          } else {
            console.log(`[RPPGSynthesisPanel] Health check: job is healthy (heartbeat ${Math.round(staleDuration / 1000)}s ago)`);
          }
        }
      } catch (healthCheckError) {
        console.error(`[RPPGSynthesisPanel] Health check error:`, healthCheckError);
      }
    }, CHECK_INTERVAL_MS);

    return () => {
      console.log(`[RPPGSynthesisPanel] Stopping health check for job: ${activeJobId}`);
      clearInterval(healthCheckInterval);
    };
  }, [activeJobId, isRemediating, toast]);

  // Check for existing pending/processing jobs on mount
  useEffect(() => {
    if (!user || !runId) return;

    const checkExistingJob = async () => {
      const { data: jobs } = await supabase
        .from('acuvital_synthetic_remediation_jobs' as never)
        .select('*')
        .eq('run_id', runId)
        .eq('user_id', user.id)
        .in('status', ['pending', 'processing'])
        .order('created_at', { ascending: false })
        .limit(1);

      if (jobs && jobs.length > 0) {
        const job = jobs[0] as { id: string; status: string; current_batch: number; total_batches: number; records_processed: number };
        console.log(`[RPPGSynthesisPanel] Found existing job:`, job.id, job.status);
        setActiveJobId(job.id);
        setIsRemediating(true);
        setServerJobProgress({
          currentBatch: job.current_batch,
          totalBatches: job.total_batches,
          recordsProcessed: job.records_processed,
          status: job.status,
        });
      }
    };

    checkExistingJob();
  }, [user, runId]);


  const handleGenerateInternal = useCallback(async (forceFromStart: boolean = false) => {
    if (!canGenerate) return;

    setIsRunning(true);
    setProgress(0);
    setSavedBatches(0);
    setIsResuming(false);
    setPersistenceDegraded(false);

    try {
      const rawTargetCount = individuals.length > 0 ? individuals.length : existingPopulationCount;
      // Cap at MAX_RECORDS to prevent runaway generation
      const targetCount = Math.min(rawTargetCount, MAX_RECORDS);
      console.log(`🎯 rPPG target: ${targetCount} (capped from ${rawTargetCount})`);
      
      // CRITICAL: Ensure a pipeline run exists before starting generation
      const activeRunId = await ensureRunExists(targetCount);
      if (!activeRunId) {
        console.error('Failed to initialize pipeline run for rPPG persistence');
        setIsRunning(false);
        return;
      }
      console.log('✅ rPPG generation starting with runId:', activeRunId);

      // RESUME SUPPORT: Check for existing records using accurate DB count (skip if forcing from start)
      let startBatchIndex = 0;
      let skipIndividuals = 0;
      
      if (!forceFromStart) {
        // CRITICAL: Use getRPPGRecordCount for accurate record count instead of batch index * 100
        const existingRecordCount = await getRPPGRecordCount(activeRunId);
        const lastBatchIndex = await getLastRPPGBatchIndex(activeRunId);
        console.log(`🔍 rPPG Resume Check: existingRecords=${existingRecordCount}, lastBatchIndex=${lastBatchIndex} using runId=${activeRunId}`);
        if (existingRecordCount > 0 && lastBatchIndex >= 0) {
          startBatchIndex = lastBatchIndex + 1;
          skipIndividuals = existingRecordCount; // Use ACTUAL record count, not estimated
          setIsResuming(true);
          setResumeFromBatch(startBatchIndex);
          console.log(`🔄 Resuming rPPG generation from batch ${startBatchIndex} (skipping ${skipIndividuals} individuals based on ${existingRecordCount} DB records)`);
          setProcessedCount(skipIndividuals);
        } else {
          console.log('📋 No existing rPPG batches found, starting from scratch');
          setProcessedCount(0);
        }
      } else {
        console.log('🆕 Starting fresh rPPG generation (force regenerate)');
        setProcessedCount(0);
      }

      const rppgService = createRPPGSynthesisService();
      // NOTE: We do NOT accumulate allRPPG in memory anymore to prevent crashes
      // Data is saved batch-by-batch to database during generation
      let totalGeneratedCount = 0;
      
      const fitzStats: Record<FitzpatrickType, { count: number; totalSQI: number; totalSNR: number }> = {
        I: { count: 0, totalSQI: 0, totalSNR: 0 },
        II: { count: 0, totalSQI: 0, totalSNR: 0 },
        III: { count: 0, totalSQI: 0, totalSNR: 0 },
        IV: { count: 0, totalSQI: 0, totalSNR: 0 },
        V: { count: 0, totalSQI: 0, totalSNR: 0 },
        VI: { count: 0, totalSQI: 0, totalSNR: 0 },
      };

      const microBatchSize = 200; // Yield less frequently for speed (was 10)
      const saveBatchSize = 500; // Larger batches = fewer DB writes (was 100)
      let batchIndex = startBatchIndex;
      let currentBatch: RPPGSynthesisOutput[] = [];
      let totalProcessed = skipIndividuals;
      // Track failed batches for recovery pass
      const failedBatches: Array<{ batchIndex: number; data: RPPGSynthesisOutput[] }> = [];
      // Compress rPPG data for storage (downsample signals 10x to reduce payload from ~12MB to ~1.2MB per batch)
      const compressForStorage = (rppg: RPPGSynthesisOutput) => {
        const downsample = (arr: number[]) => arr.filter((_, i) => i % 10 === 0);
        return {
          ...rppg,
          rgbSignal: {
            red: downsample(rppg.rgbSignal.red),
            green: downsample(rppg.rgbSignal.green),
            blue: downsample(rppg.rgbSignal.blue),
          },
          cheekSignal: downsample(rppg.cheekSignal),
          foreheadSignal: downsample(rppg.foreheadSignal),
        };
      };
      // Variable moved above for resume support

      // STREAMING MODE: Load from database batch by batch
      if (individuals.length === 0 && existingPopulationCount > 0) {
        console.log('📊 rPPG: Using STREAMING MODE from database');
        
        // Get batch counts with timeout + retry
        const fetchBatchCountWithRetry = async (
          fn: () => Promise<number>,
          label: string
        ): Promise<number> => {
          for (let attempt = 0; attempt < 2; attempt++) {
            try {
              const result = await Promise.race([
                fn(),
                new Promise<never>((_, reject) =>
                  setTimeout(() => reject(new Error(`${label} timed out`)), 15000)
                ),
              ]);
              console.log(`📊 rPPG: ${label} = ${result}`);
              return result;
            } catch (err) {
              console.warn(`⚠️ ${label} attempt ${attempt + 1} failed:`, err);
              if (attempt === 0) {
                toast({ title: `${label} failed — retrying...`, variant: 'destructive' });
                await new Promise(r => setTimeout(r, 5000));
              }
            }
          }
          throw new Error(`${label} failed after 2 attempts`);
        };

        let populationBatchCount: number;
        let ecgBatchCount: number;
        try {
          [populationBatchCount, ecgBatchCount] = await Promise.all([
            fetchBatchCountWithRetry(getPopulationBatchCount, 'Population batch count'),
            fetchBatchCountWithRetry(getECGBatchCount, 'ECG batch count'),
          ]);
        } catch (err) {
          console.error('❌ rPPG: Failed to load batch counts:', err);
          toast({ title: 'Failed to load batch counts from database', description: 'Please try again.', variant: 'destructive' });
          setIsRunning(false);
          return;
        }
        const totalBatches = Math.min(populationBatchCount, ecgBatchCount);
        
        console.log(`📊 rPPG: Population batches: ${populationBatchCount}, ECG batches: ${ecgBatchCount}, using: ${totalBatches}`);
        
        // RESUME SUPPORT: Calculate which source batch to start from based on skipIndividuals
        // Each population/ECG batch is typically 1000 records (BATCH_SIZE from persistence)
        const sourceBatchSize = 1000; // Population/ECG batch size
        const startSourceBatchIdx = Math.floor(skipIndividuals / sourceBatchSize);
        const skipWithinFirstBatch = skipIndividuals % sourceBatchSize;
        
        if (!forceFromStart && skipIndividuals > 0) {
          console.log(`🔄 rPPG RESUME: Starting from source batch ${startSourceBatchIdx}, skipping ${skipWithinFirstBatch} records in first batch`);
        }
        
        let consecutiveFailures = 0;
        const MAX_CONSECUTIVE_FAILURES = 3;
        const RETRY_ATTEMPTS = 3;
        const RETRY_BACKOFF_BASE = 2000; // 2s, 4s, 8s
        
        // === BOUNDED PERSISTENCE QUEUE ===
        // Generation pauses when unsaved backlog exceeds threshold
        // This prevents the UI from racing far ahead of DB persistence
        const saveQueue: Array<{ batchIndex: number; data: RPPGSynthesisOutput[] }> = [];
        let inFlightCount = 0;
        const maxConcurrentSaves = 10;
        const MAX_UNSAVED_RECORDS = 15000; // BOUNDED: pause generation if >15000 unsaved records
        let totalPersistedRecords = skipIndividuals;
        let totalQueuedRecords = 0; // tracks records enqueued but not yet confirmed
        let lastPersistTime = Date.now();
        
        // Background flush function - runs fire-and-forget
        const flushSaveQueue = () => {
          while (saveQueue.length > 0 && inFlightCount < maxConcurrentSaves) {
            const item = saveQueue.shift()!;
            inFlightCount++;
            
            (async () => {
              try {
                const saved = await saveRPPGBatchRef.current(item.batchIndex, item.data, activeRunId);
                if (saved) {
                  setSavedBatches(prev => prev + 1);
                  totalPersistedRecords += item.data.length;
                  totalQueuedRecords -= item.data.length;
                  highWaterMarkRef.current = Math.max(highWaterMarkRef.current, totalPersistedRecords);
                  lastPersistTime = Date.now();
                  setPersistenceDegraded(false);
                } else {
                  // Timeout or failure — verify if it actually landed in DB
                  console.warn(`⚠️ rPPG batch ${item.batchIndex} save reported failure, verifying in DB...`);
                  const { SyntheticPipelinePersistenceService } = await import('@/services/acuvital/syntheticPipeline/SyntheticPipelinePersistenceService');
                  const exists = await SyntheticPipelinePersistenceService.verifyBatchExists(activeRunId, item.batchIndex);
                  if (exists) {
                    console.log(`✅ Batch ${item.batchIndex} actually exists in DB (timeout false alarm)`);
                    totalPersistedRecords += item.data.length;
                    totalQueuedRecords -= item.data.length;
                    highWaterMarkRef.current = Math.max(highWaterMarkRef.current, totalPersistedRecords);
                    lastPersistTime = Date.now();
                  } else {
                    totalQueuedRecords -= item.data.length;
                    failedBatches.push(item);
                  }
                }
              } catch (err) {
                console.warn(`⚠️ rPPG batch ${item.batchIndex} save exception:`, err);
                totalQueuedRecords -= item.data.length;
                failedBatches.push(item);
              } finally {
                inFlightCount--;
                // Continue flushing if more in queue
                if (saveQueue.length > 0) {
                  flushSaveQueue();
                }
              }
            })();
          }
        };
        
        for (let batchIdx = startSourceBatchIdx; batchIdx < totalBatches; batchIdx++) {
          // STOP if we've reached MAX_RECORDS
          if (totalProcessed >= targetCount) {
            console.log(`✅ rPPG: Reached target count ${targetCount}, stopping generation`);
            break;
          }

          // Circuit breaker: if too many consecutive failures, pause then retry
          if (consecutiveFailures >= MAX_CONSECUTIVE_FAILURES) {
            console.warn(`⚠️ ${MAX_CONSECUTIVE_FAILURES} consecutive failures - pausing 10s before retry...`);
            await new Promise(r => setTimeout(r, 10000));
            consecutiveFailures = 0; // Reset after cooldown
          }
          
          // BOUNDED PERSISTENCE: pause generation if unsaved backlog is too large
          // This is the core fix — prevents UI from racing ahead of DB
          while (totalQueuedRecords > MAX_UNSAVED_RECORDS) {
            console.warn(`⏸️ BOUNDED: ${totalQueuedRecords} unsaved records exceed limit ${MAX_UNSAVED_RECORDS}, waiting for persistence...`);
            setPersistenceDegraded(true);
            await new Promise(r => setTimeout(r, 1000));
          }
          if (totalQueuedRecords > MAX_UNSAVED_RECORDS * 0.5) {
            if (!persistenceDegraded) {
              console.warn(`⚠️ Persistence backlog growing: ${totalQueuedRecords} unsaved records`);
              setPersistenceDegraded(true);
            }
          }
          
          // Stall detection: warn if no persist for 30s
          if (Date.now() - lastPersistTime > 30000 && totalPersistedRecords > skipIndividuals) {
            console.warn(`⚠️ No successful persists for 30s+ (persisted: ${totalPersistedRecords}, generated: ${totalProcessed})`);
            toast({
              title: "Persistence Degraded",
              description: `Database saves are slow. Generated: ${totalProcessed.toLocaleString()}, Saved: ${totalPersistedRecords.toLocaleString()}. Generation continues.`,
              variant: "destructive",
            });
            lastPersistTime = Date.now(); // Reset to avoid spam
          }

          let batchSuccess = false;
          for (let attempt = 0; attempt < RETRY_ATTEMPTS && !batchSuccess; attempt++) {
            try {
              const batchIndividuals = await loadPopulationBatch(batchIdx);
              const { ecgData: batchECG, labels: batchLabels } = await loadECGBatch(batchIdx);
              
              if (batchIndividuals.length === 0 || batchECG.length === 0) {
                console.warn(`⚠️ Skipping batch ${batchIdx}: no data (pop: ${batchIndividuals.length}, ecg: ${batchECG.length})`);
                batchSuccess = true; // Not a failure, just empty
                break;
              }
              
              // Use minimum length to avoid index out of bounds, also cap at remaining records
              const remainingRecords = targetCount - totalProcessed;
              const batchLength = Math.min(batchIndividuals.length, batchECG.length, batchLabels.length, remainingRecords);
              
              // RESUME SUPPORT: If this is the first batch after resume, skip already-processed records
              const startIdx = (batchIdx === startSourceBatchIdx && !forceFromStart) ? skipWithinFirstBatch : 0;
              console.log(`📥 Loaded batch ${batchIdx + 1}/${totalBatches} with ${batchLength - startIdx} processable records (starting at idx ${startIdx})`);
              
              for (let i = startIdx; i < batchLength; i++) {
                const individual = batchIndividuals[i];
                const ecg = batchECG[i];
                const label = batchLabels[i];
                
                if (!individual || !ecg || !label) continue;
                
                // Synthesize rPPG
                const rppg = rppgService.synthesizeRPPG(individual, ecg, label);
                currentBatch.push(rppg);
                totalGeneratedCount++;
                
                // Track Fitzpatrick stats
                const fitz = individual.fitzpatrick;
                if (fitzStats[fitz]) {
                  fitzStats[fitz].count++;
                  fitzStats[fitz].totalSQI += rppg.sqi;
                  fitzStats[fitz].totalSNR += rppg.snr;
                }
                
                totalProcessed++;
                
                // Save batch when full - compress and enqueue (NON-BLOCKING)
                if (currentBatch.length >= saveBatchSize) {
                  const compressedBatch = currentBatch.map(compressForStorage);
                  const saveBatchIdx = batchIndex;
                  currentBatch = []; // Clear immediately to help GC
                  
                  // Enqueue and flush — bounded by MAX_UNSAVED_RECORDS check above
                  totalQueuedRecords += compressedBatch.length;
                  saveQueue.push({ batchIndex: saveBatchIdx, data: compressedBatch });
                  flushSaveQueue();
                  
                  batchIndex++;
                }
                
                // Yield for UI responsiveness
                if (totalProcessed % microBatchSize === 0) {
                  setProcessedCount(totalProcessed);
                  highWaterMarkRef.current = Math.max(highWaterMarkRef.current, totalProcessed);
                  setProgress((totalProcessed / targetCount) * 100);
                  
                  // Update stats
                  const avgStats: Record<FitzpatrickType, { count: number; avgSQI: number; avgSNR: number }> = {} as any;
                  for (const [fitzKey, stats] of Object.entries(fitzStats)) {
                    avgStats[fitzKey as FitzpatrickType] = {
                      count: stats.count,
                      avgSQI: stats.count > 0 ? stats.totalSQI / stats.count : 0,
                      avgSNR: stats.count > 0 ? stats.totalSNR / stats.count : 0,
                    };
                  }
                  setFitzpatrickStats(avgStats);
                  
                  await new Promise(resolve => setTimeout(resolve, 0));
                }
              }
              
              batchSuccess = true;
              consecutiveFailures = 0; // Reset on success
            } catch (batchError) {
              const isLastAttempt = attempt === RETRY_ATTEMPTS - 1;
              const backoffMs = RETRY_BACKOFF_BASE * Math.pow(2, attempt);
              console.error(`❌ Error processing batch ${batchIdx} (attempt ${attempt + 1}/${RETRY_ATTEMPTS}):`, batchError);
              
              if (!isLastAttempt) {
                console.log(`⏳ Retrying batch ${batchIdx} in ${backoffMs}ms...`);
                await new Promise(r => setTimeout(r, backoffMs));
              } else {
                consecutiveFailures++;
                console.warn(`⚠️ Batch ${batchIdx} failed after ${RETRY_ATTEMPTS} attempts (consecutive failures: ${consecutiveFailures})`);
              }
            }
          }
        }
        
        // Save final batch - compress and enqueue
        if (currentBatch.length > 0) {
          const compressedBatch = currentBatch.map(compressForStorage);
          currentBatch = []; // Clear to free memory
          totalQueuedRecords += compressedBatch.length;
          saveQueue.push({ batchIndex: batchIndex, data: compressedBatch });
          flushSaveQueue();
        }
        
        // Await all queued + in-flight saves before proceeding to recovery
        console.log(`⏳ Awaiting ${saveQueue.length} queued + ${inFlightCount} in-flight saves...`);
        while (saveQueue.length > 0 || inFlightCount > 0) {
          await new Promise(r => setTimeout(r, 500));
          // Show persisted progress from local tracker while draining
          setPersistedCount(totalPersistedRecords);
        }
        
        // DB-authoritative verification after queue drain
        const drainDBCount = await getRPPGRecordCount(activeRunId);
        totalPersistedRecords = Math.max(totalPersistedRecords, drainDBCount);
        setPersistedCount(totalPersistedRecords);
        console.log(`✅ All saves settled (local tracker: ${totalPersistedRecords}, DB verified: ${drainDBCount})`);
      } else {
        // MEMORY MODE: Process from in-memory arrays
        console.log('📊 rPPG: Using MEMORY MODE');
        
        // Cap at targetCount (which is already capped at MAX_RECORDS)
        const memoryLimit = Math.min(individuals.length, targetCount);
        
        for (let i = 0; i < memoryLimit; i++) {
          const individual = individuals[i];
          const ecg = ecgData[i];
          const label = labels[i];

          if (!ecg || !label) continue;

          // Synthesize rPPG
          const rppg = rppgService.synthesizeRPPG(individual, ecg, label);
          currentBatch.push(rppg);
          totalGeneratedCount++;

          // Track Fitzpatrick stats
          const fitz = individual.fitzpatrick;
          fitzStats[fitz].count++;
          fitzStats[fitz].totalSQI += rppg.sqi;
          fitzStats[fitz].totalSNR += rppg.snr;

          // Save batch when full - compress before saving to reduce memory/payload
          if (currentBatch.length >= saveBatchSize || i === memoryLimit - 1) {
            if (currentBatch.length > 0) {
              const compressedBatch = currentBatch.map(compressForStorage);
              currentBatch = []; // Clear immediately to help GC
              const saved = await saveRPPGBatchRef.current(batchIndex, compressedBatch, activeRunId);
              if (saved) {
                setSavedBatches(prev => prev + 1);
              }
              batchIndex++;
            }
          }

          // Yield every microBatchSize individuals
          if ((i + 1) % microBatchSize === 0) {
            setProcessedCount(i + 1);
            setProgress(((i + 1) / individuals.length) * 100);

            // Update stats
            const avgStats: Record<FitzpatrickType, { count: number; avgSQI: number; avgSNR: number }> = {} as any;
            for (const [fitzKey, stats] of Object.entries(fitzStats)) {
              avgStats[fitzKey as FitzpatrickType] = {
                count: stats.count,
                avgSQI: stats.count > 0 ? stats.totalSQI / stats.count : 0,
                avgSNR: stats.count > 0 ? stats.totalSNR / stats.count : 0,
              };
            }
            setFitzpatrickStats(avgStats);

            await new Promise(resolve => setTimeout(resolve, 0));
          }
        }
      }

      // === RECOVERY PASS: Retry failed batches ===
      if (failedBatches.length > 0) {
        console.log(`🔄 Recovery pass: retrying ${failedBatches.length} failed batches...`);
        const RECOVERY_ATTEMPTS = 3;
        const RECOVERY_BACKOFF_BASE = 3000; // 3s, 6s, 12s
        const permanentlyFailed: number[] = [];

        for (const failedBatch of failedBatches) {
          let recovered = false;
          for (let attempt = 0; attempt < RECOVERY_ATTEMPTS && !recovered; attempt++) {
            const backoffMs = RECOVERY_BACKOFF_BASE * Math.pow(2, attempt);
            await new Promise(r => setTimeout(r, backoffMs));
            console.log(`🔄 Recovery attempt ${attempt + 1}/${RECOVERY_ATTEMPTS} for batch ${failedBatch.batchIndex}`);
            const saved = await saveRPPGBatchRef.current(failedBatch.batchIndex, failedBatch.data, activeRunId);
            if (saved) {
              recovered = true;
              setSavedBatches(prev => prev + 1);
              console.log(`✅ Recovered batch ${failedBatch.batchIndex}`);
            }
          }
          if (!recovered) {
            permanentlyFailed.push(failedBatch.batchIndex);
            console.error(`❌ Permanently lost batch ${failedBatch.batchIndex} (${failedBatch.data.length} records)`);
          }
        }

        if (permanentlyFailed.length > 0) {
          const lostRecords = permanentlyFailed.length * saveBatchSize;
          toast({
            title: "Some batches failed to save",
            description: `${permanentlyFailed.length} batches (~${lostRecords.toLocaleString()} records) could not be saved. Click Resume to retry.`,
            variant: "destructive",
          });
        } else {
          console.log(`✅ All ${failedBatches.length} failed batches recovered successfully`);
        }
      }

      // === POST-GENERATION DB COUNT VERIFICATION ===
      // Wait a moment for any final async saves to land
      await new Promise(r => setTimeout(r, 2000));
      const actualDBCount = await getRPPGRecordCount(activeRunId);
      const failedCount = failedBatches.length;
      console.log(`📊 Post-generation verification: generated=${totalGeneratedCount}, expected=${totalProcessed}, actual DB=${actualDBCount}, failed batches=${failedCount}`);
      
      if (actualDBCount < totalProcessed) {
        const lostCount = totalProcessed - actualDBCount;
        console.warn(`⚠️ ${lostCount} records missing from DB`);
        toast({
          title: "Data verification warning",
          description: `${lostCount.toLocaleString()} records failed to persist. Click Resume to retry from where it left off.`,
          variant: "destructive",
        });
      }

      // Update persisted count from DB — this is the authoritative value
      setPersistedCount(actualDBCount);
      // Keep processedCount at the higher generated total — don't drop back to DB count
      const finalDisplay = Math.max(totalProcessed, actualDBCount);
      setProcessedCount(finalDisplay);
      highWaterMarkRef.current = Math.max(highWaterMarkRef.current, finalDisplay, actualDBCount);
      setProgress(100);

      // Validate skin tone independence
      const sqiValues = Object.values(fitzStats).map(s => s.count > 0 ? s.totalSQI / s.count : 0);
      const maxSQI = Math.max(...sqiValues);
      const minSQI = Math.min(...sqiValues.filter(v => v > 0));
      const sqiDelta = maxSQI - minSQI;
      setSkinToneIndependence(sqiDelta < 0.1); // <10% difference

      // Pass empty array - data is already in DB, no need to hold in memory
      console.log(`✅ rPPG generation complete: ${totalGeneratedCount} generated, ${actualDBCount} persisted in database`);
      onGenerationComplete([]);
    } catch (err) {
      console.error('rPPG synthesis failed:', err);
    } finally {
      setIsRunning(false);
    }
  }, [individuals, ecgData, labels, onGenerationComplete, setIsRunning, ensureRunExists, batchSize, canGenerate, existingPopulationCount, getPopulationBatchCount, loadPopulationBatch, getECGBatchCount, loadECGBatch, getLastRPPGBatchIndex, getRPPGRecordCount]);

  // Wrapper for normal generation (resume if possible)
  const handleGenerate = useCallback(async () => {
    await handleGenerateInternal(false);
  }, [handleGenerateInternal]);

  // Regenerate using upsert overwrite (no deletion needed - saveRPPGBatch uses onConflict)
  const handleRegenerate = useCallback(async () => {
    if (!canGenerate) return;
    
    console.log('🔄 Regenerating rPPG data with new noise compensation (overwrite mode)...');
    
    toast({
      title: "Regenerating rPPG Data",
      description: "Overwriting existing data with fairness-compensated synthesis...",
    });
    
    // Reset state - no deletion needed, upsert will overwrite existing batches
    setForceRegenerate(true);
    setProgress(0);
    setProcessedCount(0);
    setSavedBatches(0);
    setFitzpatrickStats({} as any);
    setSkinToneIndependence(null);
    
    // Start fresh generation from batch 0 - upsert will overwrite existing batches
    await handleGenerateInternal(true);
  }, [canGenerate, toast, handleGenerateInternal]);

  // Cancel a server-side job
  const handleCancelServerJob = useCallback(async () => {
    if (!activeJobId) return;

    try {
      await supabase
        .from('acuvital_synthetic_remediation_jobs' as never)
        .update({ status: 'cancelled' } as never)
        .eq('id', activeJobId);

      setActiveJobId(null);
      setIsRemediating(false);
      setServerJobProgress(null);
      toast({
        title: "Job Cancelled",
        description: "The server-side remediation job has been cancelled.",
      });
    } catch (error) {
      console.error('Failed to cancel job:', error);
    }
  }, [activeJobId, toast]);

  // Server-side Auto-Remediate handler: creates job and lets server process
  const handleServerAutoRemediate = useCallback(async () => {
    if (!canGenerate || !user || !runId) return;
    
    setIsRemediating(true);
    setRemediationProgress(null);
    setLastRemediationResult(null);

    toast({
      title: "Server-Side Remediation Started",
      description: "Processing will continue even if you close the browser or your device sleeps.",
    });

    try {
      // Get total batch count
      const populationBatchCount = await getPopulationBatchCount();
      const ecgBatchCount = await getECGBatchCount();
      const totalBatches = Math.min(populationBatchCount, ecgBatchCount);

      // Create job in database
      const { data: job, error: insertError } = await supabase
        .from('acuvital_synthetic_remediation_jobs' as never)
        .insert({
          run_id: runId,
          user_id: user.id,
          total_batches: totalBatches,
          status: 'pending',
        } as never)
        .select()
        .single();

      if (insertError || !job) {
        throw new Error(insertError?.message || 'Failed to create remediation job');
      }

      const jobData = job as { id: string };
      console.log(`[RPPGSynthesisPanel] Created server job: ${jobData.id}`);
      setActiveJobId(jobData.id);

      // Trigger the processor edge function
      const { error: invokeError } = await supabase.functions.invoke('synthetic-remediation-processor', {
        body: { action: 'poll' },
      });

      if (invokeError) {
        console.warn('Edge function trigger failed (will be picked up by cron):', invokeError);
      }

      setRemediationProgress({
        step: 'regenerating',
        percent: 0,
        message: 'Job queued - waiting for server to start processing...',
      });

    } catch (error) {
      console.error('Server-side remediation failed:', error);
      setIsRemediating(false);
      toast({
        title: "Failed to Start Server Job",
        description: error instanceof Error ? error.message : "An error occurred.",
        variant: "destructive",
      });
    }
  }, [canGenerate, user, runId, getPopulationBatchCount, getECGBatchCount, toast]);

  // Client-side Auto-Remediate handler (fallback): regenerates rPPG and runs fairness audit
  const handleClientAutoRemediate = useCallback(async () => {
    if (!canGenerate) return;
    
    setIsRemediating(true);
    setRemediationProgress(null);
    setLastRemediationResult(null);

    toast({
      title: "Auto-Remediation Started (Client-Side)",
      description: "⚠️ Keep this tab open - processing will stop if you close or switch tabs.",
    });

    try {
      const remediationService = createFairnessAutoRemediationService();
      
      // Use streaming mode if data is in database
      if (individuals.length === 0 && existingPopulationCount > 0) {
        const populationBatchCount = await getPopulationBatchCount();
        const ecgBatchCount = await getECGBatchCount();
        const totalBatches = Math.min(populationBatchCount, ecgBatchCount);

        const result = await remediationService.runStreamingRemediation(
          loadPopulationBatch,
          loadECGBatch,
          totalBatches,
          (progress) => {
            setRemediationProgress(progress);
            if (progress.step === 'regenerating') {
              setProgress(progress.percent);
            }
          },
          saveRPPGBatch
        );

        setLastRemediationResult({
          passed: result.passedThreshold,
          hrDelta: result.hrErrorDelta * 100,
        });

        toast({
          title: result.passedThreshold ? "Fairness Audit PASSED ✓" : "Fairness Audit FAILED",
          description: `HR Error Delta: ${(result.hrErrorDelta * 100).toFixed(2)}% (threshold: 3%)`,
          variant: result.passedThreshold ? "default" : "destructive",
        });
      } else {
        // Memory mode
        const result = await remediationService.runAutoRemediation(
          individuals,
          ecgData,
          labels,
          (progress) => {
            setRemediationProgress(progress);
            if (progress.step === 'regenerating') {
              setProgress(progress.percent);
            }
          },
          saveRPPGBatch
        );

        setLastRemediationResult({
          passed: result.passedThreshold,
          hrDelta: result.hrErrorDelta * 100,
        });

        toast({
          title: result.passedThreshold ? "Fairness Audit PASSED ✓" : "Fairness Audit FAILED",
          description: `HR Error Delta: ${(result.hrErrorDelta * 100).toFixed(2)}% (threshold: 3%)`,
          variant: result.passedThreshold ? "default" : "destructive",
        });
      }
    } catch (error) {
      console.error('Auto-remediation failed:', error);
      toast({
        title: "Auto-Remediation Failed",
        description: "An error occurred during the remediation process.",
        variant: "destructive",
      });
    } finally {
      setIsRemediating(false);
    }
  }, [canGenerate, individuals, ecgData, labels, existingPopulationCount, getPopulationBatchCount, getECGBatchCount, loadPopulationBatch, loadECGBatch, saveRPPGBatch, toast]);

  // Main Auto-Remediate handler - chooses server or client mode
  const handleAutoRemediate = useCallback(async () => {
    if (useServerMode && runId && user) {
      await handleServerAutoRemediate();
    } else {
      await handleClientAutoRemediate();
    }
  }, [useServerMode, runId, user, handleServerAutoRemediate, handleClientAutoRemediate]);

  // canGenerate is now defined above handleGenerate

  return (
    <div className="space-y-6">
      {/* Existing Data Notice */}
      {existingCount > 0 && (
        <Alert className="border-[hsl(45,50%,52%)]/50 bg-[hsl(45,50%,52%)]/10">
          <Database className="h-4 w-4 text-[hsl(45,50%,52%)]" />
          <AlertDescription>
            <strong>{existingCount.toLocaleString()}</strong> rPPG records already generated and saved.
            {existingCount < totalPopulation && (
              <span className="ml-2 text-green-600">
                Generation will resume from where it left off.
              </span>
            )}
          </AlertDescription>
        </Alert>
      )}

      {/* Configuration */}
      <Card className="border-[hsl(210,100%,95%)]">
        <CardHeader className="pb-3">
          <CardTitle className="text-[hsl(210,100%,13%)] flex items-center gap-2">
            <Camera className="h-5 w-5 text-purple-500" />
            rPPG Signal Synthesis
          </CardTitle>
          <CardDescription>
            Generate camera-observable pulse signals with skin tone variations
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Input Status */}
          <div className="grid grid-cols-3 gap-2">
            <div className="p-2 bg-[hsl(210,50%,96%)] rounded text-center">
              <div className="text-xs text-muted-foreground">Population</div>
              <div className="font-semibold">{(individuals.length || existingPopulationCount).toLocaleString()}</div>
            </div>
            <div className="p-2 bg-[hsl(210,50%,96%)] rounded text-center">
              <div className="text-xs text-muted-foreground">ECG Data</div>
              <div className="font-semibold">{(ecgData.length || existingECGCount).toLocaleString()}</div>
            </div>
            <div className="p-2 bg-[hsl(210,50%,96%)] rounded text-center">
              <div className="text-xs text-muted-foreground">Labels</div>
              <div className="font-semibold">{(labels.length || existingECGCount).toLocaleString()}</div>
            </div>
          </div>

          {/* Noise Injection Info */}
          <div className="p-3 bg-purple-50 dark:bg-purple-950/20 rounded-lg space-y-2">
            <div className="flex items-center gap-2 text-sm font-medium text-purple-700 dark:text-purple-300">
              <Palette className="h-4 w-4" />
              Noise Injection Factors
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>• Fitzpatrick skin type I-VI</div>
              <div>• Melanin index</div>
              <div>• Facial hair</div>
              <div>• Makeup</div>
            </div>
          </div>

          {/* Regenerate Notice for Fairness Fix */}
          {needsRegeneration && (
            <Alert className="border-orange-500/50 bg-orange-500/10">
              <AlertTriangle className="h-4 w-4 text-orange-500" />
              <AlertDescription className="text-sm">
                <strong>Regeneration Required:</strong> Existing data ({existingCount.toLocaleString()} records) was generated 
                before the noise compensation fix. Click "Regenerate" to apply the new fairness-aware synthesis.
              </AlertDescription>
            </Alert>
          )}

          {/* Generate / Regenerate Buttons */}
          <div className="flex gap-2">
            {needsRegeneration ? (
              <Button
                onClick={handleRegenerate}
                disabled={isRunning || isRemediating || !canGenerate}
                className="flex-1 bg-orange-600 hover:bg-orange-700 text-white"
              >
                {isRunning ? (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    Synthesizing... {processedCount.toLocaleString()}
                  </>
                ) : (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Regenerate rPPG (Apply Fairness Fix)
                  </>
                )}
              </Button>
            ) : (
              <Button
                onClick={handleGenerate}
                disabled={isRunning || isRemediating || !canGenerate}
                className="flex-1 bg-purple-600 hover:bg-purple-700 text-white"
              >
                {isRunning ? (
                  <>
                    {isResuming && resumeFromBatch !== null && `Resuming from batch ${resumeFromBatch}... `}
                    Synthesizing... {processedCount.toLocaleString()}
                  </>
                ) : existingCount > 0 && existingCount < totalPopulation ? (
                  <>
                    <Play className="h-4 w-4 mr-2" />
                    Resume rPPG Synthesis
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 mr-2" />
                    Synthesize rPPG Signals
                  </>
                )}
              </Button>
            )}
          </div>

          {/* Auto-Remediate & Verify Button */}
          <div className="flex flex-col gap-2">
            {/* Server Mode Toggle */}
            <div className="flex items-center justify-between p-2 bg-blue-50 dark:bg-blue-950/20 rounded-lg">
              <div className="flex items-center gap-2 text-sm">
                <Server className="h-4 w-4 text-blue-600" />
                <span className="text-blue-700 dark:text-blue-300">Server-Side Processing</span>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={useServerMode}
                  onChange={(e) => setUseServerMode(e.target.checked)}
                  disabled={isRemediating}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
              </label>
            </div>
            {useServerMode && (
              <p className="text-xs text-blue-600 text-center">
                ✓ Processing continues even if browser closes or device sleeps
              </p>
            )}

            {/* Main Button - Show different states */}
            {activeJobId && isRemediating ? (
              <div className="flex gap-2">
                <Button
                  disabled
                  variant="outline"
                  className="flex-1 border-emerald-500 text-emerald-600"
                >
                  <Server className="h-4 w-4 mr-2 animate-pulse" />
                  Server Processing...
                </Button>
                <Button
                  onClick={handleCancelServerJob}
                  variant="outline"
                  className="border-red-500 text-red-600 hover:bg-red-50"
                >
                  <XCircle className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <Button
                onClick={handleAutoRemediate}
                disabled={isRunning || isRemediating || !canGenerate}
                variant="outline"
                className="w-full border-emerald-500 text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700"
              >
                {isRemediating ? (
                  <>
                    <Wand2 className="h-4 w-4 mr-2 animate-pulse" />
                    {remediationProgress?.message || 'Remediating...'}
                  </>
                ) : (
                  <>
                    <Wand2 className="h-4 w-4 mr-2" />
                    Auto-Remediate & Verify Fairness
                  </>
                )}
              </Button>
            )}
            <p className="text-xs text-muted-foreground text-center">
              {useServerMode 
                ? "Creates a background job that runs on the server - survives tab close/sleep"
                : "Runs in browser - keep tab open (faster for small datasets)"
              }
            </p>
          </div>

          {/* Server Job Progress */}
          {activeJobId && serverJobProgress && (
            <div className="p-3 bg-blue-50 dark:bg-blue-950/20 rounded-lg space-y-2">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2 text-sm font-medium text-blue-700 dark:text-blue-300">
                  <Server className="h-4 w-4" />
                  Server-Side Processing
                </div>
                <Badge variant="outline" className="text-blue-600 border-blue-500">
                  {serverJobProgress.status}
                </Badge>
              </div>
              <div className="flex justify-between text-sm">
                <span>Batch {serverJobProgress.currentBatch}/{serverJobProgress.totalBatches}</span>
                <span>{serverJobProgress.recordsProcessed.toLocaleString()} records</span>
              </div>
              <Progress 
                value={serverJobProgress.totalBatches > 0 
                  ? (serverJobProgress.currentBatch / serverJobProgress.totalBatches) * 100 
                  : 0
                } 
                className="h-2" 
              />
              <p className="text-xs text-blue-600">
                You can close this tab - processing will continue on the server.
              </p>
            </div>
          )}

          {/* Client-Side Remediation Progress (fallback) */}
          {isRemediating && !activeJobId && remediationProgress && (
            <div className="p-3 bg-emerald-50 dark:bg-emerald-950/20 rounded-lg space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-emerald-700 dark:text-emerald-300 font-medium">
                  {remediationProgress.step === 'regenerating' && '🔄 Step 1/2: Regenerating rPPG'}
                  {remediationProgress.step === 'auditing' && '📊 Step 2/2: Running Fairness Audit'}
                  {remediationProgress.step === 'complete' && '✓ Complete'}
                </span>
                <span className="text-emerald-600">{remediationProgress.percent}%</span>
              </div>
              <Progress value={remediationProgress.percent} className="h-2" />
              <p className="text-xs text-emerald-600">{remediationProgress.message}</p>
            </div>
          )}

          {/* Last Remediation Result */}
          {lastRemediationResult && !isRemediating && (
            <Alert className={lastRemediationResult.passed 
              ? "border-green-500/50 bg-green-500/10" 
              : "border-red-500/50 bg-red-500/10"
            }>
              {lastRemediationResult.passed ? (
                <CheckCircle2 className="h-4 w-4 text-green-600" />
              ) : (
                <AlertTriangle className="h-4 w-4 text-red-600" />
              )}
              <AlertDescription>
                <strong>Fairness Audit {lastRemediationResult.passed ? 'PASSED' : 'FAILED'}</strong>
                <span className="ml-2">
                  HR Error Delta: {lastRemediationResult.hrDelta.toFixed(2)}% 
                  {lastRemediationResult.passed ? ' ≤ 3%' : ' > 3%'}
                </span>
              </AlertDescription>
            </Alert>
          )}

          {!canGenerate && (
            <p className="text-xs text-muted-foreground text-center">
              ⚠️ Complete ECG generation first
            </p>
          )}

          {/* Persistence Status */}
          {runId && (
            <p className="text-xs text-center text-muted-foreground">
              <Database className="h-3 w-3 inline mr-1" />
              Data will be auto-saved to database
            </p>
          )}
        </CardContent>
      </Card>

      {/* Progress */}
      {(isRunning || processedCount > 0) && (
        <Card className="border-[hsl(45,50%,52%)]/30">
          <CardContent className="pt-4 space-y-4">
            <div className="flex justify-between text-sm">
              <span>Generated</span>
              <span>{processedCount.toLocaleString()} / {(totalPopulation || MAX_RECORDS).toLocaleString()}</span>
            </div>
            <Progress value={progress} className="h-2" />
            {runId && (
              <div className="flex justify-between text-sm">
                <span className="flex items-center gap-1">
                  <Database className="h-3 w-3 text-green-600" />
                  Persisted
                </span>
                <span className={persistenceDegraded ? 'text-orange-600 font-medium' : 'text-green-600'}>
                  {persistedCount.toLocaleString()}
                  {isRunning && persistedCount < processedCount && (
                    <span className="text-xs text-muted-foreground ml-1">
                      ({(processedCount - persistedCount).toLocaleString()} queued)
                    </span>
                  )}
                </span>
              </div>
            )}
            {persistenceDegraded && isRunning && (
              <div className="text-xs text-orange-600 flex items-center gap-1">
                <AlertTriangle className="h-3 w-3" />
                DB writes slow — generation continues, saves will catch up
              </div>
            )}
            {runId && savedBatches > 0 && (
              <div className="text-xs text-green-600 flex items-center gap-1">
                <CheckCircle2 className="h-3 w-3" />
                {savedBatches} batches saved to database
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Fitzpatrick Results */}
      {Object.keys(fitzpatrickStats).length > 0 && (
        <Card className="border-purple-500/30">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <Signal className="h-4 w-4 text-purple-500" />
              Signal Quality by Skin Type
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-3 gap-2">
              {Object.entries(fitzpatrickStats).map(([fitz, stats]) => (
                <div 
                  key={fitz} 
                  className="p-2 bg-purple-50 dark:bg-purple-950/20 rounded text-center"
                >
                  <div className="text-xs font-medium">Type {fitz}</div>
                  <div className="text-sm font-bold">{stats.count.toLocaleString()}</div>
                  <div className="text-[10px] text-muted-foreground">
                    SQI: {stats.avgSQI.toFixed(2)} | SNR: {stats.avgSNR.toFixed(1)}
                  </div>
                </div>
              ))}
            </div>

            {/* Skin Tone Independence */}
            {skinToneIndependence !== null && (
              <div className={`p-3 rounded-lg flex items-center gap-2 ${
                skinToneIndependence 
                  ? 'bg-green-50 dark:bg-green-950/20 text-green-700' 
                  : 'bg-red-50 dark:bg-red-950/20 text-red-700'
              }`}>
                {skinToneIndependence ? (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    <span className="text-sm">HR accuracy independent of skin tone ✓</span>
                  </>
                ) : (
                  <>
                    <Signal className="h-4 w-4" />
                    <span className="text-sm">SQI variance across skin types exceeds threshold</span>
                  </>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
