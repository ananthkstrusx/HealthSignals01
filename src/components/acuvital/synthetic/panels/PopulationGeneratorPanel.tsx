/**
 * Population Generator Panel
 * Generate 200,000 synthetic individuals with demographic realism
 * With persistence support for resuming across sessions
 */

import React, { useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Slider } from '@/components/ui/slider';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Users, Play, CheckCircle2, AlertCircle, Globe2, Database } from 'lucide-react';
import { 
  createPopulationGenerator, 
  PopulationGeneratorService,
  PopulationValidationResult 
} from '@/services/acuvital/syntheticPipeline/PopulationGeneratorService';
import { SyntheticIndividual, REGION_DISTRIBUTION } from '@/types/syntheticPipelineTypes';

interface PopulationGeneratorPanelProps {
  onGenerationComplete: (individuals: SyntheticIndividual[], validation: PopulationValidationResult) => void;
  isRunning: boolean;
  setIsRunning: (running: boolean) => void;
  runId: string | null;
  savePopulationBatch: (batchIndex: number, individuals: SyntheticIndividual[]) => Promise<boolean>;
  batchSize: number;
  existingCount: number;
  ensureRunExists: (targetCount?: number, seed?: number) => Promise<string | null>;
}

export function PopulationGeneratorPanel({
  onGenerationComplete,
  isRunning,
  setIsRunning,
  runId,
  savePopulationBatch,
  batchSize,
  existingCount,
  ensureRunExists,
}: PopulationGeneratorPanelProps) {
  const [targetCount, setTargetCount] = useState(250000);
  const [seed, setSeed] = useState(42);
  const [progress, setProgress] = useState(0);
  const [generatedCount, setGeneratedCount] = useState(existingCount);
  const [validation, setValidation] = useState<PopulationValidationResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [savedBatches, setSavedBatches] = useState(0);

  const handleGenerate = useCallback(async () => {
    setIsRunning(true);
    setProgress(0);
    setGeneratedCount(0);
    setValidation(null);
    setError(null);
    setSavedBatches(0);

    try {
      // CRITICAL: Ensure a pipeline run exists before starting generation
      const activeRunId = await ensureRunExists(targetCount, seed);
      if (!activeRunId) {
        setError('Failed to initialize pipeline run for persistence. Please try again.');
        setIsRunning(false);
        return;
      }
      console.log('✅ Population generation starting with runId:', activeRunId);

      const generator = createPopulationGenerator(targetCount, seed);
      const allIndividuals: SyntheticIndividual[] = [];
      const totalBatches = Math.ceil(targetCount / batchSize);
      let batchIndex = 0;

      for (let i = 0; i < totalBatches; i++) {
        const startIndex = i * batchSize;
        const count = Math.min(batchSize, targetCount - startIndex);
        
        // Generate batch
        const batch = generator.generateBatch(startIndex, count);
        allIndividuals.push(...batch);
        
        // Save batch to database (runId is guaranteed to exist now)
        const saved = await savePopulationBatch(batchIndex, batch);
        if (saved) {
          setSavedBatches(prev => prev + 1);
        }
        batchIndex++;
        
        // Update progress
        const completed = Math.min((i + 1) * batchSize, targetCount);
        setGeneratedCount(completed);
        setProgress((completed / targetCount) * 100);

        // Yield to UI
        await new Promise(resolve => requestAnimationFrame(resolve));
      }

      // Validate population
      const validationResult = PopulationGeneratorService.validatePopulation(allIndividuals);
      setValidation(validationResult);

      if (!validationResult.isValid) {
        setError(`Validation failed: ${validationResult.errors.join(', ')}`);
      }

      onGenerationComplete(allIndividuals, validationResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Generation failed');
    } finally {
      setIsRunning(false);
    }
  }, [targetCount, seed, onGenerationComplete, setIsRunning, ensureRunExists, savePopulationBatch, batchSize]);

  return (
    <div className="space-y-6">
      {/* Existing Data Notice */}
      {existingCount > 0 && (
        <Alert className="border-[hsl(45,50%,52%)]/50 bg-[hsl(45,50%,52%)]/10">
          <Database className="h-4 w-4 text-[hsl(45,50%,52%)]" />
          <AlertDescription>
            <strong>{existingCount.toLocaleString()}</strong> individuals already generated and saved. 
            Generating again will create new data.
          </AlertDescription>
        </Alert>
      )}

      {/* Configuration */}
      <Card className="border-[hsl(210,100%,95%)]">
        <CardHeader className="pb-3">
          <CardTitle className="text-[hsl(210,100%,13%)] flex items-center gap-2">
            <Users className="h-5 w-5 text-[hsl(45,50%,52%)]" />
            Population Configuration
          </CardTitle>
          <CardDescription>
            Configure synthetic population generation parameters
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Target Count */}
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="font-medium">Target Population</span>
              <span className="text-muted-foreground">{targetCount.toLocaleString()} individuals</span>
            </div>
            <Slider
              value={[targetCount]}
              onValueChange={([v]) => setTargetCount(v)}
              min={1000}
              max={500000}
              step={1000}
              disabled={isRunning}
            />
          </div>

          {/* Seed */}
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="font-medium">Random Seed</span>
              <span className="text-muted-foreground">{seed}</span>
            </div>
            <Slider
              value={[seed]}
              onValueChange={([v]) => setSeed(v)}
              min={1}
              max={1000}
              step={1}
              disabled={isRunning}
            />
          </div>

          {/* Region Distribution */}
          <div className="space-y-2">
            <span className="text-sm font-medium">Target Region Distribution</span>
            <div className="grid grid-cols-3 gap-2">
              {Object.entries(REGION_DISTRIBUTION).map(([region, pct]) => (
                <div key={region} className="flex items-center justify-between p-2 bg-[hsl(210,50%,96%)] rounded text-xs">
                  <div className="flex items-center gap-1">
                    <Globe2 className="h-3 w-3 text-[hsl(210,100%,13%)]" />
                    <span>{region.replace('_', ' ')}</span>
                  </div>
                  <Badge variant="outline" className="text-[9px]">{(pct * 100).toFixed(0)}%</Badge>
                </div>
              ))}
            </div>
          </div>

          {/* Generate Button */}
          <Button
            onClick={handleGenerate}
            disabled={isRunning}
            className="w-full bg-[hsl(210,100%,13%)] hover:bg-[hsl(210,100%,18%)] text-white"
          >
            {isRunning ? (
              <>Generating... {generatedCount.toLocaleString()}</>
            ) : (
              <>
                <Play className="h-4 w-4 mr-2" />
                Generate Population
              </>
            )}
          </Button>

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
      {(isRunning || generatedCount > 0) && (
        <Card className="border-[hsl(45,50%,52%)]/30">
          <CardContent className="pt-4 space-y-4">
            <div className="flex justify-between text-sm">
              <span>Progress</span>
              <span>{generatedCount.toLocaleString()} / {targetCount.toLocaleString()}</span>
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

      {/* Validation Results */}
      {validation && (
        <Card className={validation.isValid ? 'border-green-500/50' : 'border-red-500/50'}>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              {validation.isValid ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-green-500" />
                  Validation Passed
                </>
              ) : (
                <>
                  <AlertCircle className="h-4 w-4 text-red-500" />
                  Validation Failed
                </>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            {/* Region Distribution */}
            <div>
              <span className="font-medium">Region Distribution Deviations:</span>
              <div className="grid grid-cols-3 gap-1 mt-1">
                {Object.entries(validation.regionDeviations).map(([region, dev]) => (
                  <div 
                    key={region}
                    className={`p-1 rounded text-center ${dev > 1 ? 'bg-red-100' : 'bg-green-100'}`}
                  >
                    {region}: {dev.toFixed(2)}%
                  </div>
                ))}
              </div>
            </div>

            {/* Gender Balance */}
            <div className="flex justify-between">
              <span>Gender Balance:</span>
              <span>
                M: {(validation.genderBalance.male * 100).toFixed(1)}% / 
                F: {(validation.genderBalance.female * 100).toFixed(1)}%
              </span>
            </div>

            {/* Errors */}
            {validation.errors.length > 0 && (
              <div className="text-red-600 space-y-1">
                {validation.errors.map((err, i) => (
                  <div key={i}>• {err}</div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Error Display */}
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
          <AlertCircle className="h-4 w-4 inline mr-2" />
          {error}
        </div>
      )}
    </div>
  );
}
