/**
 * Circadian Time-Series Panel
 * Generate 24-72h physiological rhythm curves
 * With persistence support for resuming across sessions
 */

import React, { useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Clock, Play, CheckCircle2, Moon, Sun, Database } from 'lucide-react';
import { SyntheticIndividual, ECGDerivedLabels } from '@/types/syntheticPipelineTypes';
import { SeededRandom } from '@/services/vitalfusion/syntheticSeededRandom';

interface CircadianTimeSeriesPanelProps {
  individuals: SyntheticIndividual[];
  labels: ECGDerivedLabels[];
  onGenerationComplete: (data: CircadianTimeSeriesOutput[]) => void;
  isRunning: boolean;
  setIsRunning: (running: boolean) => void;
  runId: string | null;
  saveCircadianBatch: (batchIndex: number, data: CircadianTimeSeriesOutput[]) => Promise<boolean>;
  batchSize: number;
  existingCount: number;
  ensureRunExists: (targetCount?: number, seed?: number) => Promise<string | null>;
  // Resume support
  getLastCircadianBatchIndex: () => Promise<number>;
  // Database streaming support (same as rPPG panel)
  existingPopulationCount: number;
  existingECGCount: number;
  getPopulationBatchCount: () => Promise<number>;
  loadPopulationBatch: (batchIndex: number) => Promise<SyntheticIndividual[]>;
  getECGBatchCount: () => Promise<number>;
  loadECGBatch: (batchIndex: number) => Promise<{ ecgData: any[]; labels: ECGDerivedLabels[] }>;
}

export type ChronotypeClass = 'lark' | 'neutral' | 'owl';

export interface CircadianTimeSeriesOutput {
  individualId: string;
  chronotype: ChronotypeClass;
  hrCircadianCurve: number[]; // 24-hour HR curve (hourly values)
  bpCircadianCurve: { sbp: number; dbp: number }[]; // 24-hour BP curve
  hrvCircadianCurve: number[]; // 24-hour HRV curve
  morningBPSurge: number;
  nocturnalHRDip: number;
  sleepOnsetHour: number;
  wakeHour: number;
  
  // NEW: Circadian modulation parameters (per spec Part I, Section 2D)
  bpCircadianAmplitude?: number;  // ±5-10 mmHg
  hrCircadianAmplitude?: number;  // ±3-6 bpm
  phaseShiftHours?: number;       // ±3 hours
  isNocturnalNonDipper?: boolean; // 20% of HTN cohort
}

// Chronotype distribution
const CHRONOTYPE_WEIGHTS: Record<ChronotypeClass, number> = {
  lark: 0.30,
  neutral: 0.45,
  owl: 0.25,
};

export function CircadianTimeSeriesPanel({
  individuals,
  labels,
  onGenerationComplete,
  isRunning,
  setIsRunning,
  runId,
  saveCircadianBatch,
  batchSize,
  existingCount,
  ensureRunExists,
  getLastCircadianBatchIndex,
  existingPopulationCount,
  existingECGCount,
  getPopulationBatchCount,
  loadPopulationBatch,
  getECGBatchCount,
  loadECGBatch,
}: CircadianTimeSeriesPanelProps) {
  const [progress, setProgress] = useState(0);
  const [processedCount, setProcessedCount] = useState(existingCount);
  const [stats, setStats] = useState<{
    larkCount: number;
    neutralCount: number;
    owlCount: number;
    avgMorningSurge: number;
    avgNocturnalDip: number;
  } | null>(null);
  const [savedBatches, setSavedBatches] = useState(0);
  const [resumeFromBatch, setResumeFromBatch] = useState<number | null>(null);
  const [isResuming, setIsResuming] = useState(false);

  // Check if we can generate from memory OR database (same pattern as rPPG panel)
  const canGenerateFromMemory = individuals.length > 0 && labels.length > 0;
  const canGenerateFromDB = existingPopulationCount > 0 && existingECGCount > 0;
  const canGenerate = canGenerateFromMemory || canGenerateFromDB;
  const totalPopulation = individuals.length > 0 ? individuals.length : existingPopulationCount;
  const totalECG = labels.length > 0 ? labels.length : existingECGCount;

  // Helper function to process a single individual
  const processIndividual = (
    individual: SyntheticIndividual, 
    label: ECGDerivedLabels,
    stats: { larkCount: number; neutralCount: number; owlCount: number; totalMorningSurge: number; totalNocturnalDip: number }
  ): CircadianTimeSeriesOutput => {
    const rng = new SeededRandom(individual.seed + 6000);

    // Assign chronotype
    const chronoRoll = rng.next();
    let chronotype: ChronotypeClass;
    if (chronoRoll < CHRONOTYPE_WEIGHTS.lark) {
      chronotype = 'lark';
      stats.larkCount++;
    } else if (chronoRoll < CHRONOTYPE_WEIGHTS.lark + CHRONOTYPE_WEIGHTS.neutral) {
      chronotype = 'neutral';
      stats.neutralCount++;
    } else {
      chronotype = 'owl';
      stats.owlCount++;
    }

    // Sleep/wake times based on chronotype
    const sleepOnsetHour = chronotype === 'lark' ? 21 + rng.range(0, 1) :
                           chronotype === 'neutral' ? 22 + rng.range(0, 1.5) :
                           23 + rng.range(0, 2);
    const wakeHour = chronotype === 'lark' ? 5 + rng.range(0, 1) :
                     chronotype === 'neutral' ? 6 + rng.range(0, 1.5) :
                     7 + rng.range(0, 2);

    // Base HR from labels
    const baseHR = label?.rollingHR || 72;
    
    // Determine if this person is a nocturnal non-dipper (20% of HTN cohort per spec)
    const isHypertensive = individual.conditions.includes('hypertension');
    const isNocturnalNonDipper = isHypertensive && rng.bool(0.20);
    
    // NEW: Circadian modulation parameters per spec Part I, Section 2D
    const bpCircadianAmplitude = rng.range(5, 10);  // ±5-10 mmHg
    const hrCircadianAmplitude = rng.range(3, 6);   // ±3-6 bpm
    const phaseShiftHours = rng.range(-3, 3);       // ±3 hours

    // Generate 24-hour HR curve with enhanced circadian modulation
    const hrCircadianCurve = generateHRCircadianCurveEnhanced(
      baseHR, chronotype, hrCircadianAmplitude, phaseShiftHours, rng
    );
    
    // Generate 24-hour BP curve with enhanced circadian modulation
    const baseSBP = 120 + (isHypertensive ? 20 : 0);
    const baseDBP = 80 + (isHypertensive ? 12 : 0);
    const bpCircadianCurve = generateBPCircadianCurveEnhanced(
      baseSBP, baseDBP, chronotype, bpCircadianAmplitude, phaseShiftHours, isNocturnalNonDipper, rng
    );

    // Generate HRV curve (inverse of HR pattern typically)
    const baseHRV = label?.sdnn || 45;
    const hrvCircadianCurve = generateHRVCircadianCurve(baseHRV, chronotype, rng);

    // Calculate morning BP surge
    const morningHours = bpCircadianCurve.slice(6, 10);
    const nightHours = bpCircadianCurve.slice(2, 5);
    const avgMorningSBP = morningHours.reduce((a, b) => a + b.sbp, 0) / morningHours.length;
    const avgNightSBP = nightHours.reduce((a, b) => a + b.sbp, 0) / nightHours.length;
    const morningBPSurge = avgMorningSBP - avgNightSBP;
    stats.totalMorningSurge += morningBPSurge;

    // Calculate nocturnal HR dip
    const dayHR = hrCircadianCurve.slice(9, 18);
    const nightHR = hrCircadianCurve.slice(0, 5);
    const avgDayHR = dayHR.reduce((a, b) => a + b, 0) / dayHR.length;
    const avgNightHR = nightHR.reduce((a, b) => a + b, 0) / nightHR.length;
    const nocturnalHRDip = ((avgDayHR - avgNightHR) / avgDayHR) * 100;
    stats.totalNocturnalDip += nocturnalHRDip;

    return {
      individualId: individual.id,
      chronotype,
      hrCircadianCurve,
      bpCircadianCurve,
      hrvCircadianCurve,
      morningBPSurge,
      nocturnalHRDip,
      sleepOnsetHour,
      wakeHour,
      bpCircadianAmplitude,
      hrCircadianAmplitude,
      phaseShiftHours,
      isNocturnalNonDipper,
    };
  };

  const handleGenerate = useCallback(async () => {
    if (!canGenerate) return;

    setIsRunning(true);
    setProgress(0);
    setSavedBatches(0);
    setIsResuming(false);

    try {
      // Limit to 250,000 records
      const MAX_RECORDS = 250000;
      const targetCount = Math.min(
        individuals.length > 0 ? individuals.length : existingPopulationCount,
        MAX_RECORDS
      );
      
      // CRITICAL: Ensure a pipeline run exists before starting generation
      const activeRunId = await ensureRunExists(targetCount);
      if (!activeRunId) {
        console.error('Failed to initialize pipeline run for Circadian persistence');
        setIsRunning(false);
        return;
      }
      console.log('✅ Circadian generation starting with runId:', activeRunId, 'target:', targetCount);

      // RESUME SUPPORT: Check for existing batches
      const lastBatchIndex = await getLastCircadianBatchIndex();
      let startBatchIndex = 0;
      let skipIndividuals = 0;
      
      if (lastBatchIndex >= 0) {
        startBatchIndex = lastBatchIndex + 1;
        skipIndividuals = startBatchIndex * batchSize;
        setIsResuming(true);
        setResumeFromBatch(startBatchIndex);
        console.log(`🔄 Resuming Circadian generation from batch ${startBatchIndex} (skipping ${skipIndividuals} individuals)`);
        setProcessedCount(skipIndividuals);
      } else {
        setProcessedCount(0);
      }

      const allCircadian: CircadianTimeSeriesOutput[] = [];
      const runningStats = { larkCount: 0, neutralCount: 0, owlCount: 0, totalMorningSurge: 0, totalNocturnalDip: 0 };
      const microBatchSize = 50;
      let batchIndex = startBatchIndex;
      let currentBatch: CircadianTimeSeriesOutput[] = [];
      let totalProcessed = skipIndividuals;

      // ========== DATABASE STREAMING MODE ==========
      // When memory is empty but data exists in DB, stream batch-by-batch
      if (individuals.length === 0 && existingPopulationCount > 0) {
        console.log('📊 Circadian: Using STREAMING MODE from database');
        
        // Get batch counts for both population and ECG
        const populationBatchCount = await getPopulationBatchCount();
        const ecgBatchCount = await getECGBatchCount();
        const totalBatches = Math.min(populationBatchCount, ecgBatchCount);
        
        console.log(`📊 Circadian: Population batches: ${populationBatchCount}, ECG batches: ${ecgBatchCount}, using: ${totalBatches}`);
        
        for (let batchIdx = 0; batchIdx < totalBatches; batchIdx++) {
          // Check if we've reached the target count (200,000 limit)
          if (totalProcessed >= targetCount) {
            console.log(`✅ Circadian: Reached target count of ${targetCount}, stopping.`);
            break;
          }
          
          try {
            const batchIndividuals = await loadPopulationBatch(batchIdx);
            const { labels: batchLabels } = await loadECGBatch(batchIdx);
            
            if (batchIndividuals.length === 0 || batchLabels.length === 0) {
              console.warn(`⚠️ Skipping batch ${batchIdx}: no data (pop: ${batchIndividuals.length}, labels: ${batchLabels.length})`);
              continue;
            }
            
            // Use minimum length to avoid index out of bounds
            const batchLength = Math.min(batchIndividuals.length, batchLabels.length);
            console.log(`📥 Loaded batch ${batchIdx + 1}/${totalBatches} with ${batchLength} processable records`);
            
            for (let i = 0; i < batchLength; i++) {
              // Check target limit
              if (totalProcessed >= targetCount) break;
              
              const individual = batchIndividuals[i];
              const label = batchLabels[i];
              
              if (!individual || !label) continue;
              
              // Generate circadian data
              const output = processIndividual(individual, label, runningStats);
              allCircadian.push(output);
              currentBatch.push(output);
              totalProcessed++;
              
              // Save batch when full
              if (currentBatch.length >= batchSize) {
                const saved = await saveCircadianBatch(batchIndex, currentBatch);
                if (saved) setSavedBatches(prev => prev + 1);
                batchIndex++;
                currentBatch = [];
              }
              
              // Yield for UI responsiveness
              if (totalProcessed % microBatchSize === 0) {
                setProcessedCount(totalProcessed);
                setProgress((totalProcessed / targetCount) * 100);
                await new Promise(resolve => requestAnimationFrame(resolve));
              }
            }
          } catch (batchError) {
            console.error(`❌ Error processing batch ${batchIdx}:`, batchError);
            continue;
          }
        }
        
        // Save any remaining batch
        if (currentBatch.length > 0) {
          const saved = await saveCircadianBatch(batchIndex, currentBatch);
          if (saved) setSavedBatches(prev => prev + 1);
        }
      } else {
        // ========== IN-MEMORY MODE ==========
        // Use in-memory data when available
        const maxIndex = Math.min(individuals.length, targetCount);
        for (let i = skipIndividuals; i < maxIndex; i++) {
          const individual = individuals[i];
          const label = labels[i];
          
          const output = processIndividual(individual, label, runningStats);
          allCircadian.push(output);
          currentBatch.push(output);
          totalProcessed++;

          // Save batch when full
          if (currentBatch.length >= batchSize || i === maxIndex - 1) {
            if (currentBatch.length > 0) {
              const saved = await saveCircadianBatch(batchIndex, currentBatch);
              if (saved) setSavedBatches(prev => prev + 1);
              batchIndex++;
            }
            currentBatch = [];
          }

          // Yield to UI
          if ((i + 1) % microBatchSize === 0) {
            setProcessedCount(i + 1);
            setProgress(((i + 1) / maxIndex) * 100);
            await new Promise(resolve => requestAnimationFrame(resolve));
          }
        }
      }

      setProcessedCount(totalProcessed);
      setProgress(100);
      setStats({
        larkCount: runningStats.larkCount,
        neutralCount: runningStats.neutralCount,
        owlCount: runningStats.owlCount,
        avgMorningSurge: totalProcessed > 0 ? runningStats.totalMorningSurge / totalProcessed : 0,
        avgNocturnalDip: totalProcessed > 0 ? runningStats.totalNocturnalDip / totalProcessed : 0,
      });

      onGenerationComplete(allCircadian);
    } catch (err) {
      console.error('Circadian time-series generation failed:', err);
    } finally {
      setIsRunning(false);
    }
  }, [
    canGenerate, individuals, labels, existingPopulationCount, existingECGCount,
    onGenerationComplete, setIsRunning, ensureRunExists, saveCircadianBatch, 
    batchSize, getLastCircadianBatchIndex, getPopulationBatchCount, 
    loadPopulationBatch, getECGBatchCount, loadECGBatch
  ]);

  return (
    <div className="space-y-6">
      {/* Streaming Mode Indicator */}
      {individuals.length === 0 && existingPopulationCount > 0 && (
        <Alert className="border-blue-500/50 bg-blue-50/50">
          <Database className="h-4 w-4 text-blue-600" />
          <AlertDescription className="text-blue-800">
            <strong>Streaming Mode:</strong> Data will be loaded from database in batches (memory-efficient for large datasets).
          </AlertDescription>
        </Alert>
      )}

      {/* Existing Data Notice */}
      {existingCount > 0 && (
        <Alert className="border-[hsl(45,50%,52%)]/50 bg-[hsl(45,50%,52%)]/10">
          <Database className="h-4 w-4 text-[hsl(45,50%,52%)]" />
          <AlertDescription>
            <strong>{existingCount.toLocaleString()}</strong> circadian records already generated and saved.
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
            <Clock className="h-5 w-5 text-indigo-500" />
            Circadian Time-Series
          </CardTitle>
          <CardDescription>
            Generate 24-72h physiological rhythm curves with chronotype assignment (max 200,000 records)
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Input Status */}
          <div className="grid grid-cols-2 gap-2">
            <div className="p-2 bg-[hsl(210,50%,96%)] rounded text-center">
              <div className="text-xs text-muted-foreground">Population</div>
              <div className="font-semibold">{totalPopulation.toLocaleString()}</div>
              {individuals.length === 0 && existingPopulationCount > 0 && (
                <div className="text-[10px] text-blue-600">(from DB)</div>
              )}
            </div>
            <div className="p-2 bg-[hsl(210,50%,96%)] rounded text-center">
              <div className="text-xs text-muted-foreground">ECG Labels</div>
              <div className="font-semibold">{totalECG.toLocaleString()}</div>
              {labels.length === 0 && existingECGCount > 0 && (
                <div className="text-[10px] text-blue-600">(from DB)</div>
              )}
            </div>
          </div>

          {/* Chronotype Distribution */}
          <div className="p-3 bg-indigo-50 dark:bg-indigo-950/20 rounded-lg space-y-2">
            <div className="flex items-center gap-2 text-sm font-medium text-indigo-700 dark:text-indigo-300">
              <Sun className="h-4 w-4" />
              Chronotype Distribution
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs text-center">
              <div className="p-2 bg-amber-100 dark:bg-amber-900/30 rounded">
                <div className="font-medium">Lark</div>
                <div>30%</div>
              </div>
              <div className="p-2 bg-gray-100 dark:bg-gray-800 rounded">
                <div className="font-medium">Neutral</div>
                <div>45%</div>
              </div>
              <div className="p-2 bg-indigo-100 dark:bg-indigo-900/30 rounded">
                <div className="font-medium">Owl</div>
                <div>25%</div>
              </div>
            </div>
          </div>

          {/* Modeled Rhythms */}
          <div className="p-3 bg-purple-50 dark:bg-purple-950/20 rounded-lg text-xs space-y-1">
            <div className="font-medium text-purple-700 dark:text-purple-300">Modeled Rhythms:</div>
            <div className="grid grid-cols-2 gap-1">
              <div>• 24h HR curve</div>
              <div>• 24h BP curve</div>
              <div>• 24h HRV curve</div>
              <div>• Morning BP surge</div>
              <div>• Nocturnal HR dip</div>
              <div>• Sleep/wake timing</div>
            </div>
          </div>

          {/* Generate Button */}
          <Button
            onClick={handleGenerate}
            disabled={isRunning || !canGenerate}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white"
          >
            {isRunning ? (
              <>
                {isResuming && resumeFromBatch !== null && `Resuming from batch ${resumeFromBatch}... `}
                Generating... {processedCount.toLocaleString()}
              </>
            ) : existingCount > 0 && existingCount < totalPopulation ? (
              <>
                <Play className="h-4 w-4 mr-2" />
                Resume Circadian Generation
              </>
            ) : (
              <>
                <Play className="h-4 w-4 mr-2" />
                Generate Circadian Data
              </>
            )}
          </Button>

          {!canGenerate && (
            <p className="text-xs text-muted-foreground text-center">
              ⚠️ Complete Population and ECG generation first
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
              <span>{processedCount.toLocaleString()} / {individuals.length.toLocaleString()}</span>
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
      {stats && (
        <Card className="border-indigo-500/30">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-green-500" />
              Generation Results
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Chronotype Distribution */}
            <div className="grid grid-cols-3 gap-2">
              <div className="p-3 bg-amber-50 dark:bg-amber-950/20 rounded text-center">
                <Sun className="h-4 w-4 mx-auto mb-1 text-amber-500" />
                <div className="text-xs text-muted-foreground">Larks</div>
                <div className="font-bold">{stats.larkCount.toLocaleString()}</div>
                <div className="text-[10px] text-muted-foreground">
                  ({((stats.larkCount / individuals.length) * 100).toFixed(1)}%)
                </div>
              </div>
              <div className="p-3 bg-gray-50 dark:bg-gray-900/20 rounded text-center">
                <Clock className="h-4 w-4 mx-auto mb-1 text-gray-500" />
                <div className="text-xs text-muted-foreground">Neutral</div>
                <div className="font-bold">{stats.neutralCount.toLocaleString()}</div>
                <div className="text-[10px] text-muted-foreground">
                  ({((stats.neutralCount / individuals.length) * 100).toFixed(1)}%)
                </div>
              </div>
              <div className="p-3 bg-indigo-50 dark:bg-indigo-950/20 rounded text-center">
                <Moon className="h-4 w-4 mx-auto mb-1 text-indigo-500" />
                <div className="text-xs text-muted-foreground">Owls</div>
                <div className="font-bold">{stats.owlCount.toLocaleString()}</div>
                <div className="text-[10px] text-muted-foreground">
                  ({((stats.owlCount / individuals.length) * 100).toFixed(1)}%)
                </div>
              </div>
            </div>

            {/* Rhythm Metrics */}
            <div className="grid grid-cols-2 gap-2">
              <div className="p-3 bg-purple-50 dark:bg-purple-950/20 rounded text-center">
                <div className="text-xs text-muted-foreground">Avg Morning BP Surge</div>
                <div className="text-lg font-bold">{stats.avgMorningSurge.toFixed(1)} mmHg</div>
              </div>
              <div className="p-3 bg-blue-50 dark:bg-blue-950/20 rounded text-center">
                <div className="text-xs text-muted-foreground">Avg Nocturnal HR Dip</div>
                <div className="text-lg font-bold">{stats.avgNocturnalDip.toFixed(1)}%</div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// Helper functions

// Original functions (kept for backward compatibility)
function generateHRCircadianCurve(baseHR: number, chronotype: ChronotypeClass, rng: SeededRandom): number[] {
  return generateHRCircadianCurveEnhanced(baseHR, chronotype, 4.5, 0, rng);
}

function generateBPCircadianCurve(
  baseSBP: number,
  baseDBP: number,
  chronotype: ChronotypeClass,
  rng: SeededRandom
): { sbp: number; dbp: number }[] {
  return generateBPCircadianCurveEnhanced(baseSBP, baseDBP, chronotype, 7.5, 0, false, rng);
}

// NEW: Enhanced circadian curve generation per spec Part I, Section 2D
function generateHRCircadianCurveEnhanced(
  baseHR: number, 
  chronotype: ChronotypeClass, 
  hrAmplitude: number,
  phaseShift: number,
  rng: SeededRandom
): number[] {
  const curve: number[] = [];
  const peakHour = (chronotype === 'lark' ? 10 : chronotype === 'neutral' ? 12 : 14) + phaseShift;

  for (let hour = 0; hour < 24; hour++) {
    // Cosine-based circadian rhythm with configurable amplitude
    const phase = ((hour - peakHour + 24) % 24) / 24 * 2 * Math.PI;
    const circadianMod = Math.cos(phase) * (hrAmplitude / baseHR); // Use actual amplitude
    const hr = baseHR * (1 + circadianMod) + rng.gaussian(0, 2);
    curve.push(Math.round(hr));
  }

  return curve;
}

function generateBPCircadianCurveEnhanced(
  baseSBP: number,
  baseDBP: number,
  chronotype: ChronotypeClass,
  bpAmplitude: number,
  phaseShift: number,
  isNonDipper: boolean,
  rng: SeededRandom
): { sbp: number; dbp: number }[] {
  const curve: { sbp: number; dbp: number }[] = [];
  const peakHour = (chronotype === 'lark' ? 9 : chronotype === 'neutral' ? 11 : 13) + phaseShift;

  for (let hour = 0; hour < 24; hour++) {
    const phase = ((hour - peakHour + 24) % 24) / 24 * 2 * Math.PI;
    const circadianMod = Math.cos(phase) * (bpAmplitude / baseSBP);

    // Nocturnal dipping (per spec: 20% of HTN cohort are non-dippers)
    const isNight = hour >= 0 && hour < 6;
    // Non-dippers have minimal night dip (-2%), normal dippers have -12%
    const nightDip = isNight ? (isNonDipper ? -0.02 : -0.12) : 0;

    const sbp = Math.round(baseSBP * (1 + circadianMod + nightDip) + rng.gaussian(0, 3));
    const dbp = Math.round(baseDBP * (1 + circadianMod * 0.7 + nightDip * 0.7) + rng.gaussian(0, 2));

    curve.push({ sbp, dbp });
  }

  return curve;
}

function generateHRVCircadianCurve(baseHRV: number, chronotype: ChronotypeClass, rng: SeededRandom): number[] {
  const curve: number[] = [];
  // HRV typically peaks during sleep
  const peakHour = chronotype === 'lark' ? 3 : chronotype === 'neutral' ? 4 : 5;

  for (let hour = 0; hour < 24; hour++) {
    const phase = ((hour - peakHour + 24) % 24) / 24 * 2 * Math.PI;
    const circadianMod = Math.cos(phase) * 0.25; // ±25% variation (HRV varies more)
    const hrv = baseHRV * (1 + circadianMod) + rng.gaussian(0, 5);
    curve.push(Math.max(10, Math.round(hrv)));
  }

  return curve;
}
