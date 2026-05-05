/**
 * ECG Ground Truth Panel
 * Generate latent ECG data (never exposed to inference)
 * With persistence support for resuming across sessions
 */

import React, { useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Heart, Play, Shield, AlertTriangle, Activity, Database, CheckCircle2 } from 'lucide-react';
import { 
  createECGService,
  ECGGroundTruthService 
} from '@/services/acuvital/syntheticPipeline/ECGGroundTruthService';
import { 
  SyntheticIndividual, 
  ECGGroundTruth, 
  ECGDerivedLabels,
  RHYTHM_DISTRIBUTION 
} from '@/types/syntheticPipelineTypes';

interface ECGGroundTruthPanelProps {
  individuals: SyntheticIndividual[];
  onGenerationComplete: (ecgData: ECGGroundTruth[], labels: ECGDerivedLabels[]) => void;
  isRunning: boolean;
  setIsRunning: (running: boolean) => void;
  runId: string | null;
  saveECGBatch: (batchIndex: number, ecgData: ECGGroundTruth[], labels: ECGDerivedLabels[]) => Promise<boolean>;
  batchSize: number;
  existingCount: number;
  existingPopulationCount: number;
  ensureRunExists: (targetCount?: number, seed?: number) => Promise<string | null>;
  getPopulationBatchCount: () => Promise<number>;
  loadPopulationBatch: (batchIndex: number) => Promise<SyntheticIndividual[]>;
}

export function ECGGroundTruthPanel({
  individuals,
  onGenerationComplete,
  isRunning,
  setIsRunning,
  runId,
  saveECGBatch,
  batchSize,
  existingCount,
  existingPopulationCount,
  ensureRunExists,
  getPopulationBatchCount,
  loadPopulationBatch,
}: ECGGroundTruthPanelProps) {
  const [progress, setProgress] = useState(0);
  const [processedCount, setProcessedCount] = useState(existingCount);
  const [rhythmStats, setRhythmStats] = useState<Record<string, number>>({});
  const [arrhythmiaCount, setArrhythmiaCount] = useState(0);
  const [validHRCount, setValidHRCount] = useState(0);
  const [savedBatches, setSavedBatches] = useState(0);

  // Determine if we can generate: either from memory OR from database
  const canGenerate = individuals.length > 0 || existingPopulationCount > 0;
  const totalPopulation = individuals.length > 0 ? individuals.length : existingPopulationCount;

  const handleGenerate = useCallback(async () => {
    if (!canGenerate) return;

    setIsRunning(true);
    setProgress(0);
    setProcessedCount(0);
    setSavedBatches(0);

    try {
      // CRITICAL: Ensure a pipeline run exists before starting generation
      const activeRunId = await ensureRunExists(totalPopulation);
      if (!activeRunId) {
        console.error('Failed to initialize pipeline run for ECG persistence');
        setIsRunning(false);
        return;
      }
      console.log('✅ ECG generation starting with runId:', activeRunId);

      const ecgService = createECGService();
      const allECG: ECGGroundTruth[] = [];
      const allLabels: ECGDerivedLabels[] = [];
      const rhythmCounts: Record<string, number> = {};
      let arrhythmias = 0;
      let validHR = 0;

      // Determine source: memory or database streaming
      const useMemory = individuals.length > 0;
      
      if (useMemory) {
        // Generate from in-memory individuals
        let batchIndex = 0;
        let batchECG: ECGGroundTruth[] = [];
        let batchLabels: ECGDerivedLabels[] = [];
        const MICRO_BATCH_SIZE = 15;

        for (let i = 0; i < individuals.length; i++) {
          const individual = individuals[i];
          const ecg = ecgService.generateECG(individual);
          allECG.push(ecg);
          batchECG.push(ecg);

          const labels = ecgService.deriveLabels(ecg);
          allLabels.push(labels);
          batchLabels.push(labels);

          rhythmCounts[ecg.baselineRhythm] = (rhythmCounts[ecg.baselineRhythm] || 0) + 1;
          if (ecg.arrhythmiaEpisodes.length > 0) arrhythmias++;
          if (labels.isValidRestingHR) validHR++;

          if (batchECG.length >= batchSize) {
            const currentBatchECG = [...batchECG];
            const currentBatchLabels = [...batchLabels];
            const currentBatchIndex = batchIndex;
            saveECGBatch(currentBatchIndex, currentBatchECG, currentBatchLabels)
              .then(saved => { if (saved) setSavedBatches(prev => prev + 1); })
              .catch(err => console.error('Batch save error:', err));
            batchIndex++;
            batchECG = [];
            batchLabels = [];
          }

          if ((i + 1) % MICRO_BATCH_SIZE === 0) {
            setProcessedCount(i + 1);
            setProgress(((i + 1) / individuals.length) * 100);
            if ((i + 1) % 100 === 0) {
              setRhythmStats({ ...rhythmCounts });
              setArrhythmiaCount(arrhythmias);
              setValidHRCount(validHR);
            }
            await new Promise(resolve => setTimeout(resolve, 0));
          }
        }

        if (batchECG.length > 0) {
          const saved = await saveECGBatch(batchIndex, batchECG, batchLabels);
          if (saved) setSavedBatches(prev => prev + 1);
        }
      } else {
        // STREAMING: Generate from database batches
        console.log('📡 Streaming population from database for ECG generation...');
        const populationBatchCount = await getPopulationBatchCount();
        console.log(`📦 Found ${populationBatchCount} population batches in database`);

        let ecgBatchIndex = 0;
        let batchECG: ECGGroundTruth[] = [];
        let batchLabels: ECGDerivedLabels[] = [];
        let totalProcessed = 0;

        for (let popBatch = 0; popBatch < populationBatchCount; popBatch++) {
          const batchIndividuals = await loadPopulationBatch(popBatch);
          console.log(`📥 Loaded batch ${popBatch + 1}/${populationBatchCount} with ${batchIndividuals.length} individuals`);

          for (let i = 0; i < batchIndividuals.length; i++) {
            const individual = batchIndividuals[i];
            const ecg = ecgService.generateECG(individual);
            allECG.push(ecg);
            batchECG.push(ecg);

            const labels = ecgService.deriveLabels(ecg);
            allLabels.push(labels);
            batchLabels.push(labels);

            rhythmCounts[ecg.baselineRhythm] = (rhythmCounts[ecg.baselineRhythm] || 0) + 1;
            if (ecg.arrhythmiaEpisodes.length > 0) arrhythmias++;
            if (labels.isValidRestingHR) validHR++;

            if (batchECG.length >= batchSize) {
              const currentBatchECG = [...batchECG];
              const currentBatchLabels = [...batchLabels];
              const currentBatchIndex = ecgBatchIndex;
              saveECGBatch(currentBatchIndex, currentBatchECG, currentBatchLabels)
                .then(saved => { if (saved) setSavedBatches(prev => prev + 1); })
                .catch(err => console.error('Batch save error:', err));
              ecgBatchIndex++;
              batchECG = [];
              batchLabels = [];
            }

            totalProcessed++;
            if (totalProcessed % 15 === 0) {
              setProcessedCount(totalProcessed);
              setProgress((totalProcessed / totalPopulation) * 100);
              await new Promise(resolve => setTimeout(resolve, 0));
            }
            if (totalProcessed % 100 === 0) {
              setRhythmStats({ ...rhythmCounts });
              setArrhythmiaCount(arrhythmias);
              setValidHRCount(validHR);
            }
          }
        }

        if (batchECG.length > 0) {
          const saved = await saveECGBatch(ecgBatchIndex, batchECG, batchLabels);
          if (saved) setSavedBatches(prev => prev + 1);
        }
      }

      // Final stats update
      setRhythmStats({ ...rhythmCounts });
      setArrhythmiaCount(arrhythmias);
      setValidHRCount(validHR);
      setProcessedCount(totalPopulation);
      setProgress(100);

      onGenerationComplete(allECG, allLabels);
    } catch (err) {
      console.error('ECG generation failed:', err);
    } finally {
      setIsRunning(false);
    }
  }, [canGenerate, individuals, totalPopulation, onGenerationComplete, setIsRunning, ensureRunExists, saveECGBatch, batchSize, getPopulationBatchCount, loadPopulationBatch]);

  const totalRhythms = Object.values(rhythmStats).reduce((a, b) => a + b, 0);

  return (
    <div className="space-y-6">
      {/* Existing Data Notice */}
      {existingCount > 0 && (
        <Alert className="border-[hsl(45,50%,52%)]/50 bg-[hsl(45,50%,52%)]/10">
          <Database className="h-4 w-4 text-[hsl(45,50%,52%)]" />
          <AlertDescription>
            <strong>{existingCount.toLocaleString()}</strong> ECG records already generated and saved.
          </AlertDescription>
        </Alert>
      )}

      {/* Latent-Only Warning */}
      <Alert className="border-amber-500/50 bg-amber-50 dark:bg-amber-950/20">
        <Shield className="h-4 w-4 text-amber-600" />
        <AlertDescription className="text-amber-700 dark:text-amber-400">
          <strong>latent_only=true</strong> — ECG ground truth is NEVER exposed to inference. 
          Used only for deriving gold-standard HR/HRV labels.
        </AlertDescription>
      </Alert>

      {/* Configuration */}
      <Card className="border-[hsl(210,100%,95%)]">
        <CardHeader className="pb-3">
          <CardTitle className="text-[hsl(210,100%,13%)] flex items-center gap-2">
            <Heart className="h-5 w-5 text-red-500" />
            ECG Ground Truth Engine
          </CardTitle>
          <CardDescription>
            Generate synthetic ECG with physiologically accurate rhythms
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Input Status */}
          <div className="p-3 bg-[hsl(210,50%,96%)] rounded-lg">
            <div className="flex justify-between text-sm">
              <span>Input Population:</span>
              <Badge variant="outline">
                {individuals.length > 0 
                  ? `${individuals.length.toLocaleString()} individuals (memory)`
                  : existingPopulationCount > 0
                    ? `${existingPopulationCount.toLocaleString()} individuals (database)`
                    : '0 individuals'
                }
              </Badge>
            </div>
          </div>

          {/* Rhythm Distribution Target */}
          <div className="space-y-2">
            <span className="text-sm font-medium">Target Rhythm Distribution</span>
            <div className="grid grid-cols-3 gap-2">
              {Object.entries(RHYTHM_DISTRIBUTION).map(([rhythm, pct]) => (
                <div key={rhythm} className="flex items-center justify-between p-2 bg-[hsl(210,50%,96%)] rounded text-xs">
                  <span className="uppercase">{rhythm}</span>
                  <Badge variant="outline" className="text-[9px]">{(pct * 100).toFixed(0)}%</Badge>
                </div>
              ))}
            </div>
          </div>

          {/* Generate Button */}
          <Button
            onClick={handleGenerate}
            disabled={isRunning || !canGenerate}
            className="w-full bg-red-600 hover:bg-red-700 text-white"
          >
            {isRunning ? (
              <>Processing... {processedCount.toLocaleString()}</>
            ) : (
              <>
                <Play className="h-4 w-4 mr-2" />
                Generate ECG Ground Truth
                {individuals.length === 0 && existingPopulationCount > 0 && ' (from DB)'}
              </>
            )}
          </Button>

          {!canGenerate && (
            <p className="text-xs text-muted-foreground text-center">
              ⚠️ Generate population first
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
              <span>Progress</span>
              <span>{processedCount.toLocaleString()} / {totalPopulation.toLocaleString()}</span>
            </div>
            <Progress value={progress} className="h-2" />
            {runId && savedBatches > 0 && (
              <div className="text-xs text-green-600 flex items-center gap-1">
                <CheckCircle2 className="h-3 w-3" />
                {savedBatches} batches saved to database
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Results */}
      {processedCount > 0 && (
        <Card className="border-green-500/30">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <Activity className="h-4 w-4 text-green-500" />
              Generation Results
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Rhythm Distribution */}
            <div className="space-y-2">
              <span className="text-sm font-medium">Actual Rhythm Distribution</span>
              <div className="grid grid-cols-3 gap-2">
                {Object.entries(rhythmStats).map(([rhythm, count]) => (
                  <div key={rhythm} className="flex items-center justify-between p-2 bg-green-50 dark:bg-green-950/20 rounded text-xs">
                    <span className="uppercase">{rhythm}</span>
                    <Badge className="bg-green-500 text-[9px]">
                      {((count / totalRhythms) * 100).toFixed(1)}%
                    </Badge>
                  </div>
                ))}
              </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="p-3 bg-amber-50 dark:bg-amber-950/20 rounded">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-600" />
                  <span>Arrhythmia Episodes</span>
                </div>
                <div className="text-2xl font-bold text-amber-600">{arrhythmiaCount.toLocaleString()}</div>
                <div className="text-xs text-muted-foreground">
                  {((arrhythmiaCount / processedCount) * 100).toFixed(1)}% of individuals
                </div>
              </div>
              <div className="p-3 bg-green-50 dark:bg-green-950/20 rounded">
                <div className="flex items-center gap-2">
                  <Heart className="h-4 w-4 text-green-600" />
                  <span>Valid Resting HR</span>
                </div>
                <div className="text-2xl font-bold text-green-600">{validHRCount.toLocaleString()}</div>
                <div className="text-xs text-muted-foreground">
                  48-95 bpm range
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
