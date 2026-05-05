/**
 * BP/Vascular Panel
 * Generate hemodynamic parameters (SBP/DBP) with vascular compliance
 * With persistence support for resuming across sessions
 * 
 * Enhanced with:
 * - Structural vs Functional BP split (per spec Part I, Section 2B)
 * - Vascular Dominant Episodes (MANDATORY for ≥25% HTN samples)
 * - Hemodynamic State Labels
 */

import React, { useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Droplets, Play, CheckCircle2, AlertTriangle, Database, Activity } from 'lucide-react';
import { SyntheticIndividual, VALIDATION_CONSTRAINTS } from '@/types/syntheticPipelineTypes';
import { SeededRandom } from '@/services/vitalfusion/syntheticSeededRandom';
import type { 
  HemodynamicState, 
  HemodynamicStateFlags, 
  StructuralFunctionalBP,
  VascularDominantEpisode,
  VascularDominantTrigger,
} from '@/types/hemodynamicsTypes';

interface BPVascularPanelProps {
  individuals: SyntheticIndividual[];
  onGenerationComplete: (bpData: BPVascularOutput[]) => void;
  isRunning: boolean;
  setIsRunning: (running: boolean) => void;
  runId: string | null;
  saveBPBatch: (batchIndex: number, bpData: BPVascularOutput[]) => Promise<boolean>;
  batchSize: number;
  existingCount: number;
  existingPopulationCount: number;
  ensureRunExists: (targetCount?: number, seed?: number) => Promise<string | null>;
  getPopulationBatchCount: () => Promise<number>;
  loadPopulationBatch: (batchIndex: number) => Promise<SyntheticIndividual[]>;
}

export interface BPVascularOutput {
  individualId: string;
  sbp: number;
  dbp: number;
  map: number; // Mean Arterial Pressure
  pulsePressure: number;
  vascularCompliance: number;
  arteryStiffnessIndex: number;
  isValid: boolean;
  
  // NEW: Structural vs Functional split
  structuralBP?: StructuralFunctionalBP;
  
  // NEW: Physiological state labels
  hemodynamicState?: HemodynamicState;
  stateFlags?: HemodynamicStateFlags;
  
  // NEW: Vascular-dominant episodes
  vascularDominantEpisodes?: VascularDominantEpisode[];
}

// ============= STRUCTURAL VS FUNCTIONAL BP GENERATION =============

/**
 * Generate structural + functional BP per spec Part I, Section 2B
 */
function generateStructuralFunctionalBP(
  individual: SyntheticIndividual,
  rng: SeededRandom
): StructuralFunctionalBP {
  // Structural BP (slow-changing baseline) - 110-135 / 70-85 mmHg
  const structuralSBP = rng.range(
    VALIDATION_CONSTRAINTS.structuralSBPMin, 
    VALIDATION_CONSTRAINTS.structuralSBPMax
  );
  const structuralDBP = rng.range(
    VALIDATION_CONSTRAINTS.structuralDBPMin, 
    VALIDATION_CONSTRAINTS.structuralDBPMax
  );
  
  // Drift rate ≤ 0.5 mmHg/day
  const driftRatePerDay = rng.range(0, VALIDATION_CONSTRAINTS.structuralDriftMaxPerDay);
  
  // Functional BP (fast-changing, condition-dependent)
  let sbpDelta = 0;
  let dbpDelta = 0;
  
  if (individual.conditions.includes('hypertension')) {
    sbpDelta = rng.range(10, VALIDATION_CONSTRAINTS.functionalSBPDeltaMax);
    dbpDelta = rng.range(5, VALIDATION_CONSTRAINTS.functionalDBPDeltaMax);
  } else if (individual.conditions.includes('pre_hypertension')) {
    sbpDelta = rng.range(5, 20);
    dbpDelta = rng.range(3, 12);
  }
  
  // Noise σ ≤ 3
  const noise = rng.gaussian(0, 3);
  
  return {
    structural: {
      sbp: structuralSBP,
      dbp: structuralDBP,
      driftRatePerDay,
    },
    functional: {
      sbpDelta,
      dbpDelta,
      timeScaleMinutes: rng.range(5, 1440), // minutes → days
    },
    noise: Math.min(3, Math.abs(noise)), // Clamp noise
  };
}

// ============= VASCULAR DOMINANT EPISODE INJECTION =============

/**
 * Inject VASCULAR_DOMINANT episodes (MANDATORY for ≥25% HTN samples)
 * Per spec Part I, Section 2C
 */
function injectVascularDominantEpisodes(
  isHypertensive: boolean,
  rng: SeededRandom
): VascularDominantEpisode[] {
  if (!isHypertensive) return [];
  
  // 25% of hypertensive samples MUST have vascular-dominant episodes
  const probability = VALIDATION_CONSTRAINTS.vascularDominantHTNPercent / 100;
  if (!rng.bool(probability)) return [];
  
  const numEpisodes = rng.int(1, 3);
  const episodes: VascularDominantEpisode[] = [];
  
  const triggers: VascularDominantTrigger[] = [
    'vasoconstriction', 
    'vasodilation', 
    'sodium_shift', 
    'medication_titration'
  ];
  
  for (let i = 0; i < numEpisodes; i++) {
    const startScanIndex = rng.int(0, 20);
    const durationScans = rng.int(
      VALIDATION_CONSTRAINTS.vascularDominantDurationMin,
      VALIDATION_CONSTRAINTS.vascularDominantDurationMax
    );
    
    episodes.push({
      startScanIndex,
      endScanIndex: startScanIndex + durationScans,
      durationScans,
      sbpExcursion: rng.range(
        VALIDATION_CONSTRAINTS.vascularDominantSBPExcursionMin, 
        35
      ),
      dbpExcursion: rng.range(
        VALIDATION_CONSTRAINTS.vascularDominantDBPExcursionMin, 
        20
      ),
      hrVariance: rng.range(0.5, VALIDATION_CONSTRAINTS.vascularDominantHRVarianceMax),
      trigger: triggers[rng.int(0, triggers.length - 1)],
    });
  }
  
  return episodes;
}

/**
 * Determine hemodynamic state based on BP and HR characteristics
 */
function determineHemodynamicState(
  individual: SyntheticIndividual,
  sbp: number,
  dbp: number,
  hasVascularEpisodes: boolean,
  rng: SeededRandom
): HemodynamicState {
  if (hasVascularEpisodes) {
    return 'VASCULAR_DOMINANT';
  }
  
  // High BP variance suggests cardiac involvement
  const bpVariability = Math.abs(sbp - 120) + Math.abs(dbp - 80);
  
  if (bpVariability > 30) {
    return rng.bool(0.6) ? 'CARDIAC_DRIVEN' : 'TRANSITIONAL';
  }
  
  return 'STABLE';
}

export function BPVascularPanel({
  individuals,
  onGenerationComplete,
  isRunning,
  setIsRunning,
  runId,
  saveBPBatch,
  batchSize,
  existingCount,
  existingPopulationCount,
  ensureRunExists,
  getPopulationBatchCount,
  loadPopulationBatch,
}: BPVascularPanelProps) {
  const [progress, setProgress] = useState(0);
  const [processedCount, setProcessedCount] = useState(existingCount);
  const [stats, setStats] = useState<{
    avgSBP: number;
    avgDBP: number;
    hypertensiveCount: number;
    invalidCount: number;
    vascularDominantCount: number;
  } | null>(null);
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
        console.error('Failed to initialize pipeline run for BP persistence');
        setIsRunning(false);
        return;
      }
      console.log('✅ BP generation starting with runId:', activeRunId);

      const allBP: BPVascularOutput[] = [];
      let totalSBP = 0;
      let totalDBP = 0;
      let hypertensiveCount = 0;
      let invalidCount = 0;
      let vascularDominantCount = 0;
      let totalProcessedCount = 0;

      const microBatchSize = 50;
      let outputBatchIndex = 0;
      let currentBatch: BPVascularOutput[] = [];

      // Helper function to process a single individual
      const processIndividual = (individual: SyntheticIndividual): BPVascularOutput => {
        const rng = new SeededRandom(individual.seed + 5000);
        
        const isHypertensive = individual.conditions.includes('hypertension');

        // Generate structural + functional BP
        const structuralBP = generateStructuralFunctionalBP(individual, rng);
        
        // Inject vascular-dominant episodes for HTN patients
        const vascularDominantEpisodes = injectVascularDominantEpisodes(isHypertensive, rng);
        const hasVascularEpisodes = vascularDominantEpisodes.length > 0;

        // Calculate final BP from structural + functional + noise
        const sbp = Math.round(
          structuralBP.structural.sbp + 
          structuralBP.functional.sbpDelta + 
          structuralBP.noise
        );
        const dbp = Math.round(
          structuralBP.structural.dbp + 
          structuralBP.functional.dbpDelta + 
          structuralBP.noise * 0.7
        );
        
        const pulsePressure = sbp - dbp;
        const map = Math.round(dbp + pulsePressure / 3);

        // Vascular compliance (decreases with age and hypertension)
        let compliance = 1.0 - (individual.ageExact - 25) * 0.008;
        if (isHypertensive) {
          compliance -= 0.15;
        }
        compliance = Math.max(0.3, Math.min(1.0, compliance + rng.gaussian(0, 0.05)));

        // Artery stiffness index
        const arteryStiffness = (sbp - dbp) / (dbp + 0.1) * (1 - compliance);

        // Validation: SBP > DBP, pulse pressure 30-70 mmHg
        const isValid = sbp > dbp && 
          pulsePressure >= VALIDATION_CONSTRAINTS.pulsePressureMin && 
          pulsePressure <= VALIDATION_CONSTRAINTS.pulsePressureMax;

        // Determine hemodynamic state
        const hemodynamicState = determineHemodynamicState(
          individual, sbp, dbp, hasVascularEpisodes, rng
        );
        
        // Generate state flags
        const stateFlags: HemodynamicStateFlags = {
          HR_STABLE: !hasVascularEpisodes || rng.bool(0.8),
          BP_PERSISTENT: isHypertensive && rng.bool(0.6),
          MEDICATION_ADJUSTMENT: isHypertensive && rng.bool(0.15),
        };

        return {
          individualId: individual.id,
          sbp,
          dbp,
          map,
          pulsePressure,
          vascularCompliance: compliance,
          arteryStiffnessIndex: arteryStiffness,
          isValid,
          structuralBP,
          hemodynamicState,
          stateFlags,
          vascularDominantEpisodes,
        };
      };

      // STREAMING MODE: Load from database if individuals array is empty
      if (individuals.length === 0 && existingPopulationCount > 0) {
        console.log('📥 BP streaming from database...');
        const populationBatchCount = await getPopulationBatchCount();
        console.log(`📊 Found ${populationBatchCount} population batches`);

        for (let popBatchIdx = 0; popBatchIdx < populationBatchCount; popBatchIdx++) {
          const batchIndividuals = await loadPopulationBatch(popBatchIdx);
          console.log(`📥 Loaded batch ${popBatchIdx + 1}/${populationBatchCount} with ${batchIndividuals.length} individuals`);

          for (let i = 0; i < batchIndividuals.length; i++) {
            const output = processIndividual(batchIndividuals[i]);
            allBP.push(output);
            currentBatch.push(output);
            totalSBP += output.sbp;
            totalDBP += output.dbp;
            if (output.sbp >= 140 || output.dbp >= 90) hypertensiveCount++;
            if (!output.isValid) invalidCount++;
            if (output.vascularDominantEpisodes && output.vascularDominantEpisodes.length > 0) {
              vascularDominantCount++;
            }

            // Save batch when full
            if (currentBatch.length >= batchSize) {
              const saved = await saveBPBatch(outputBatchIndex, currentBatch);
              if (saved) setSavedBatches(prev => prev + 1);
              outputBatchIndex++;
              currentBatch = [];
            }

            // Yield to UI periodically
            totalProcessedCount++;
            if (totalProcessedCount % microBatchSize === 0) {
              setProcessedCount(totalProcessedCount);
              setProgress((totalProcessedCount / totalPopulation) * 100);
              await new Promise(resolve => requestAnimationFrame(resolve));
            }
          }
        }
      } else {
        // MEMORY MODE: Process from individuals array
        for (let i = 0; i < individuals.length; i++) {
          const output = processIndividual(individuals[i]);
          allBP.push(output);
          currentBatch.push(output);
          totalSBP += output.sbp;
          totalDBP += output.dbp;
          if (output.sbp >= 140 || output.dbp >= 90) hypertensiveCount++;
          if (!output.isValid) invalidCount++;
          if (output.vascularDominantEpisodes && output.vascularDominantEpisodes.length > 0) {
            vascularDominantCount++;
          }

          // Save batch when full
          if (currentBatch.length >= batchSize || i === individuals.length - 1) {
            if (currentBatch.length > 0) {
              const saved = await saveBPBatch(outputBatchIndex, currentBatch);
              if (saved) setSavedBatches(prev => prev + 1);
              outputBatchIndex++;
              currentBatch = [];
            }
          }

          // Yield to UI periodically
          if ((i + 1) % microBatchSize === 0) {
            setProcessedCount(i + 1);
            setProgress(((i + 1) / individuals.length) * 100);
            await new Promise(resolve => requestAnimationFrame(resolve));
          }
        }
      }

      // Save any remaining batch
      if (currentBatch.length > 0) {
        const saved = await saveBPBatch(outputBatchIndex, currentBatch);
        if (saved) setSavedBatches(prev => prev + 1);
      }

      const finalCount = allBP.length;
      setProcessedCount(finalCount);
      setProgress(100);
      setStats({
        avgSBP: finalCount > 0 ? totalSBP / finalCount : 0,
        avgDBP: finalCount > 0 ? totalDBP / finalCount : 0,
        hypertensiveCount,
        invalidCount,
        vascularDominantCount,
      });

      onGenerationComplete(allBP);
    } catch (err) {
      console.error('BP/Vascular generation failed:', err);
    } finally {
      setIsRunning(false);
    }
  }, [individuals, existingPopulationCount, totalPopulation, canGenerate, onGenerationComplete, setIsRunning, ensureRunExists, saveBPBatch, batchSize, getPopulationBatchCount, loadPopulationBatch]);

  return (
    <div className="space-y-6">
      {/* Existing Data Notice */}
      {existingCount > 0 && (
        <Alert className="border-[hsl(45,50%,52%)]/50 bg-[hsl(45,50%,52%)]/10">
          <Database className="h-4 w-4 text-[hsl(45,50%,52%)]" />
          <AlertDescription>
            <strong>{existingCount.toLocaleString()}</strong> BP records already generated and saved.
          </AlertDescription>
        </Alert>
      )}

      {/* Configuration */}
      <Card className="border-[hsl(210,100%,95%)]">
        <CardHeader className="pb-3">
          <CardTitle className="text-[hsl(210,100%,13%)] flex items-center gap-2">
            <Droplets className="h-5 w-5 text-blue-500" />
            BP & Vascular Model
          </CardTitle>
          <CardDescription>
            Generate hemodynamic parameters with vascular compliance
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Input Status */}
          <div className="p-2 bg-[hsl(210,50%,96%)] rounded text-center">
            <div className="text-xs text-muted-foreground">Population</div>
            <div className="font-semibold">{totalPopulation.toLocaleString()}</div>
          </div>

          {/* Modeled Parameters */}
          <div className="p-3 bg-blue-50 dark:bg-blue-950/20 rounded-lg space-y-2">
            <div className="flex items-center gap-2 text-sm font-medium text-blue-700 dark:text-blue-300">
              <Droplets className="h-4 w-4" />
              Hemodynamic Parameters
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>• Systolic BP (SBP)</div>
              <div>• Diastolic BP (DBP)</div>
              <div>• Mean Arterial Pressure</div>
              <div>• Pulse Pressure</div>
              <div>• Vascular Compliance</div>
              <div>• Artery Stiffness Index</div>
            </div>
          </div>

          {/* Validation Rules */}
          <div className="p-3 bg-amber-50 dark:bg-amber-950/20 rounded-lg text-xs space-y-1">
            <div className="font-medium text-amber-700 dark:text-amber-300">Validation Rules:</div>
            <div>• SBP must be greater than DBP</div>
            <div>• Pulse pressure between 30-70 mmHg</div>
          </div>

          {/* Generate Button */}
          <Button
            onClick={handleGenerate}
            disabled={isRunning || !canGenerate}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white"
          >
            {isRunning ? (
              <>Generating... {processedCount.toLocaleString()}</>
            ) : (
              <>
                <Play className="h-4 w-4 mr-2" />
                Generate BP/Vascular Data
              </>
            )}
          </Button>

          {!canGenerate && (
            <p className="text-xs text-muted-foreground text-center">
              ⚠️ Complete Population generation first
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
      {stats && (
        <Card className="border-blue-500/30">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-green-500" />
              Generation Results
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 bg-blue-50 dark:bg-blue-950/20 rounded text-center">
                <div className="text-xs text-muted-foreground">Avg SBP</div>
                <div className="text-lg font-bold">{stats.avgSBP.toFixed(1)} mmHg</div>
              </div>
              <div className="p-3 bg-blue-50 dark:bg-blue-950/20 rounded text-center">
                <div className="text-xs text-muted-foreground">Avg DBP</div>
                <div className="text-lg font-bold">{stats.avgDBP.toFixed(1)} mmHg</div>
              </div>
              <div className="p-3 bg-amber-50 dark:bg-amber-950/20 rounded text-center">
                <div className="text-xs text-muted-foreground">Hypertensive</div>
                <div className="text-lg font-bold">
                  {((stats.hypertensiveCount / individuals.length) * 100).toFixed(1)}%
                </div>
              </div>
              <div className={`p-3 rounded text-center ${stats.invalidCount > 0 ? 'bg-red-50 dark:bg-red-950/20' : 'bg-green-50 dark:bg-green-950/20'}`}>
                <div className="text-xs text-muted-foreground">Invalid Records</div>
                <div className="text-lg font-bold flex items-center justify-center gap-1">
                  {stats.invalidCount > 0 && <AlertTriangle className="h-4 w-4 text-red-500" />}
                  {stats.invalidCount}
                </div>
              </div>
            </div>
            
            {/* NEW: Vascular Dominant Stats */}
            <div className="p-3 bg-purple-50 dark:bg-purple-950/20 rounded">
              <div className="flex items-center gap-2 text-sm font-medium text-purple-700 dark:text-purple-300">
                <Activity className="h-4 w-4" />
                Vascular Dominant Episodes
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-muted-foreground">Subjects with episodes:</span>
                  <span className="ml-1 font-bold">{stats.vascularDominantCount}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">% of HTN cohort:</span>
                  <span className="ml-1 font-bold">
                    {stats.hypertensiveCount > 0 
                      ? ((stats.vascularDominantCount / stats.hypertensiveCount) * 100).toFixed(1)
                      : 0}%
                  </span>
                </div>
              </div>
              {stats.hypertensiveCount > 0 && 
               (stats.vascularDominantCount / stats.hypertensiveCount) < 0.25 && (
                <div className="mt-2 text-xs text-amber-600 flex items-center gap-1">
                  <AlertTriangle className="h-3 w-3" />
                  Below 25% target for HTN cohort
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
