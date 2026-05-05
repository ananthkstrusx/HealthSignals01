/**
 * NCE Synthetic Training Panel
 * Pipeline panel for generating clinically-grounded EEG + behavioral data
 * for NeuroCognitive Engine ML training.
 */

import React, { useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Brain,
  Play,
  Square,
  CheckCircle2,
  AlertTriangle,
  Activity,
  Eye,
  Zap,
  BarChart3,
  Clock,
  Loader2,
} from 'lucide-react';
import {
  generateNCESyntheticBatch,
  computeBatchValidation,
} from '@/services/vitalfusion/governed/nceEEGSyntheticEngine';
import type { SyntheticIndividual } from '@/types/syntheticPipelineTypes';
import type { NCESyntheticRecord } from '@/types/syntheticPipelineTypes';

interface NCESyntheticTrainingPanelProps {
  individuals: SyntheticIndividual[];
  onGenerationComplete: (data: NCESyntheticRecord[]) => void;
  isRunning: boolean;
  setIsRunning: (v: boolean) => void;
  existingPopulationCount?: number;
  existingNCECount?: number;
  getPopulationBatchCount?: () => Promise<number>;
  loadPopulationBatch?: (idx: number) => Promise<SyntheticIndividual[]>;
  saveNCEBatch?: (batchIndex: number, data: any[]) => Promise<boolean>;
  getNCEBatchCount?: () => Promise<number>;
  loadNCEBatch?: (idx: number) => Promise<any[]>;
}

export function NCESyntheticTrainingPanel({
  individuals,
  onGenerationComplete,
  isRunning,
  setIsRunning,
  existingPopulationCount = 0,
  existingNCECount = 0,
  getPopulationBatchCount,
  loadPopulationBatch,
  saveNCEBatch,
  getNCEBatchCount,
  loadNCEBatch,
}: NCESyntheticTrainingPanelProps) {
  const [progress, setProgress] = useState(0);
  const [recordsGenerated, setRecordsGenerated] = useState(0);
  const [status, setStatus] = useState<'idle' | 'generating' | 'validating' | 'complete' | 'error'>('idle');
  const [allRecords, setAllRecords] = useState<NCESyntheticRecord[]>([]);
  const [validation, setValidation] = useState<{
    totalRecords: number;
    avgAlignmentScore: number;
    bandRatioCompliance: number;
    demographicCoupling: number;
  } | null>(null);
  const [previewRecord, setPreviewRecord] = useState<NCESyntheticRecord | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const populationAvailable = individuals.length > 0 || existingPopulationCount > 0;
  const batchSize = 500;

  const handleGenerate = useCallback(async () => {
    if (!populationAvailable) return;

    setIsRunning(true);
    setStatus('generating');
    setProgress(0);
    setRecordsGenerated(0);
    setErrorMessage(null);

    try {
      // If in-memory individuals available, use them directly
      if (individuals.length > 0) {
        const totalBatches = Math.ceil(individuals.length / batchSize);
        const accumulated: NCESyntheticRecord[] = [];

        for (let i = 0; i < totalBatches; i++) {
          const batchIndividuals = individuals.slice(i * batchSize, (i + 1) * batchSize);
          const includeTemporalSeq = i < Math.ceil(totalBatches * 0.1);
          const batchRecords = generateNCESyntheticBatch(batchIndividuals, batchSize, includeTemporalSeq);
          accumulated.push(...batchRecords);
          // Persist batch to DB
          if (saveNCEBatch) {
            await saveNCEBatch(i, batchRecords);
          }
          setRecordsGenerated(accumulated.length);
          setProgress(Math.round(((i + 1) / totalBatches) * 90));
          if (i === 0 && batchRecords.length > 0) setPreviewRecord(batchRecords[0]);
          await new Promise(r => setTimeout(r, 0));
        }

        setStatus('validating');
        setProgress(95);
        setValidation(computeBatchValidation(accumulated));
        setAllRecords(accumulated);
        setProgress(100);
        setStatus('complete');
        onGenerationComplete(accumulated);
        return;
      }

      // Load population from DB in batches
      if (!getPopulationBatchCount || !loadPopulationBatch) {
        setErrorMessage('Population data not available. Generate population first.');
        setStatus('error');
        setIsRunning(false);
        return;
      }

      const totalDbBatches = await getPopulationBatchCount();
      if (totalDbBatches === 0) {
        setErrorMessage('No population batches found in database. Generate population first.');
        setStatus('error');
        setIsRunning(false);
        return;
      }

      const accumulated: NCESyntheticRecord[] = [];

      for (let batchIdx = 0; batchIdx < totalDbBatches; batchIdx++) {
        const batchIndividuals = await loadPopulationBatch(batchIdx);
        if (!batchIndividuals || batchIndividuals.length === 0) continue;

        const includeTemporalSeq = batchIdx < Math.ceil(totalDbBatches * 0.1);
        const batchRecords = generateNCESyntheticBatch(batchIndividuals, batchIndividuals.length, includeTemporalSeq);
        accumulated.push(...batchRecords);
        // Persist batch to DB
        if (saveNCEBatch) {
          await saveNCEBatch(batchIdx, batchRecords);
        }
        setRecordsGenerated(accumulated.length);
        setProgress(Math.round(((batchIdx + 1) / totalDbBatches) * 90));
        if (batchIdx === 0 && batchRecords.length > 0) setPreviewRecord(batchRecords[0]);
        await new Promise(r => setTimeout(r, 0));
      }

      if (accumulated.length === 0) {
        setErrorMessage('No records generated. Population batches may be empty.');
        setStatus('error');
        setIsRunning(false);
        return;
      }

      setStatus('validating');
      setProgress(95);
      setValidation(computeBatchValidation(accumulated));
      setAllRecords(accumulated);
      setProgress(100);
      setStatus('complete');
      onGenerationComplete(accumulated);
    } catch (err) {
      console.error('NCE synthetic generation failed:', err);
      setErrorMessage(err instanceof Error ? err.message : 'Unknown generation error');
      setStatus('error');
    } finally {
      setIsRunning(false);
    }
  }, [individuals, populationAvailable, batchSize, onGenerationComplete, setIsRunning, getPopulationBatchCount, loadPopulationBatch, saveNCEBatch]);

  const handleStop = useCallback(() => {
    setIsRunning(false);
    setStatus('idle');
  }, [setIsRunning]);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Brain className="h-6 w-6 text-[hsl(45,50%,52%)]" />
        <div>
          <h3 className="text-lg font-bold text-[hsl(210,100%,13%)]">
            NeuroCognitive Synthetic Training
          </h3>
          <p className="text-sm text-muted-foreground">
            Clinical-grade EEG + behavioral data for NCE ML training
          </p>
        </div>
      </div>

      {/* Data Source Status */}
      <div className="flex items-center gap-3">
        <Badge
          variant="outline"
          className={populationAvailable
            ? 'border-green-500 text-green-700'
            : 'border-red-500 text-red-700'
          }
        >
          Population: {individuals.length > 0 ? individuals.length.toLocaleString() : existingPopulationCount.toLocaleString()}
        </Badge>
        <Badge variant="outline" className="border-[hsl(45,50%,52%)]/50 text-[hsl(210,100%,13%)]">
          19-Channel EEG • 5-Band PSD
        </Badge>
      </div>

      {!populationAvailable && (
        <Alert className="border-red-300">
          <AlertTriangle className="h-4 w-4 text-red-600" />
          <AlertDescription>
            Population data required. Generate population first.
          </AlertDescription>
        </Alert>
      )}

      {/* Controls */}
      <div className="flex items-center gap-3">
        <Button
          onClick={handleGenerate}
          disabled={!populationAvailable || isRunning}
          className="bg-[hsl(210,100%,13%)] text-white min-h-[44px]"
        >
          {status === 'generating' ? (
            <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Generating...</>
          ) : (
            <><Play className="h-4 w-4 mr-2" />Generate NCE Training Data</>
          )}
        </Button>
        {isRunning && (
          <Button variant="outline" onClick={handleStop} className="min-h-[44px]">
            <Square className="h-4 w-4 mr-2" />Stop
          </Button>
        )}
      </div>

      {/* Progress */}
      {status !== 'idle' && (
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">
              {status === 'validating' ? 'Validating cross-modal alignment...' : 
               status === 'complete' ? 'Generation complete' :
               status === 'error' ? (errorMessage || 'Generation failed') :
               `Generating... ${recordsGenerated.toLocaleString()} records`}
            </span>
            <span className="font-mono text-[hsl(210,100%,13%)]">{progress}%</span>
          </div>
          <Progress value={progress} className="h-2" />
        </div>
      )}

      {/* Validation Summary */}
      {validation && (
        <Card className="border-[hsl(45,50%,52%)]/30">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold text-[hsl(210,100%,13%)] flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-green-600" />
              Validation Summary
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="text-center">
                <div className="text-xl font-bold text-[hsl(210,100%,13%)]">
                  {validation.totalRecords.toLocaleString()}
                </div>
                <div className="text-xs text-muted-foreground">Total Records</div>
              </div>
              <div className="text-center">
                <div className={`text-xl font-bold ${validation.avgAlignmentScore > 0.7 ? 'text-green-600' : 'text-orange-600'}`}>
                  {(validation.avgAlignmentScore * 100).toFixed(1)}%
                </div>
                <div className="text-xs text-muted-foreground">Cross-Modal Alignment</div>
              </div>
              <div className="text-center">
                <div className={`text-xl font-bold ${validation.bandRatioCompliance > 0.8 ? 'text-green-600' : 'text-orange-600'}`}>
                  {(validation.bandRatioCompliance * 100).toFixed(1)}%
                </div>
                <div className="text-xs text-muted-foreground">Band Ratio Compliance</div>
              </div>
              <div className="text-center">
                <div className="text-xl font-bold text-[hsl(210,100%,13%)]">
                  {(validation.demographicCoupling * 100).toFixed(0)}%
                </div>
                <div className="text-xs text-muted-foreground">Demographic Coupling</div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Sample Preview */}
      {previewRecord && (
        <Card className="border-[hsl(210,100%,95%)]">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold text-[hsl(210,100%,13%)]">
              Sample Record Preview
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {/* Cognitive State */}
            <div>
              <div className="text-xs font-medium text-muted-foreground mb-1 flex items-center gap-1">
                <Brain className="h-3 w-3" /> Cognitive State
              </div>
              <div className="grid grid-cols-4 gap-2 text-xs">
                {Object.entries(previewRecord.cognitiveState).map(([key, val]) => (
                  <div key={key} className="bg-muted/50 rounded px-2 py-1">
                    <span className="text-muted-foreground capitalize">{key.replace('_', ' ')}: </span>
                    <span className="font-mono font-semibold">{(val as number).toFixed(2)}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* EEG Band Powers (average across channels) */}
            <div>
              <div className="text-xs font-medium text-muted-foreground mb-1 flex items-center gap-1">
                <Activity className="h-3 w-3" /> Avg EEG Band Powers (µV²/Hz)
              </div>
              <div className="grid grid-cols-5 gap-2 text-xs">
                {['Delta', 'Theta', 'Alpha', 'Beta', 'Gamma'].map((band, i) => {
                  const avg = previewRecord.eegBandPowers.reduce((s, ch) => s + ch[i], 0) / 19;
                  return (
                    <div key={band} className="bg-muted/50 rounded px-2 py-1 text-center">
                      <div className="text-muted-foreground">{band}</div>
                      <div className="font-mono font-semibold">{avg.toFixed(1)}</div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Behavioral Signals */}
            <div>
              <div className="text-xs font-medium text-muted-foreground mb-1 flex items-center gap-1">
                <Eye className="h-3 w-3" /> Behavioral Signals
              </div>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div className="bg-muted/50 rounded px-2 py-1">
                  <span className="text-muted-foreground">Blink Rate: </span>
                  <span className="font-mono font-semibold">{previewRecord.behavioralSignals.blink_rate.toFixed(1)}/min</span>
                </div>
                <div className="bg-muted/50 rounded px-2 py-1">
                  <span className="text-muted-foreground">Gaze Stability: </span>
                  <span className="font-mono font-semibold">{previewRecord.behavioralSignals.gaze_stability.toFixed(2)}</span>
                </div>
                <div className="bg-muted/50 rounded px-2 py-1">
                  <span className="text-muted-foreground">Pupil: </span>
                  <span className="font-mono font-semibold">{previewRecord.behavioralSignals.pupil_diameter.toFixed(1)}mm</span>
                </div>
              </div>
            </div>

            {/* Alignment Score */}
            <div className="flex items-center gap-2 text-xs">
              <Zap className="h-3 w-3 text-[hsl(45,50%,52%)]" />
              <span className="text-muted-foreground">Cross-Modal Alignment:</span>
              <Badge
                variant="outline"
                className={previewRecord.crossModalAlignmentScore > 0.7
                  ? 'border-green-500 text-green-700'
                  : 'border-orange-500 text-orange-700'
                }
              >
                {(previewRecord.crossModalAlignmentScore * 100).toFixed(0)}%
              </Badge>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Privacy Notice */}
      <div className="text-xs text-muted-foreground italic">
        All data is synthetically generated. No patient data is used or stored.
        EEG band powers follow qEEG clinical norms. Behavioral signals are derived from cognitive state mappings.
      </div>
    </div>
  );
}
