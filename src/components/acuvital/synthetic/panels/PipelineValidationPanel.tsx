/**
 * Pipeline Validation Panel
 * Final "no surprises" guarantee before export
 * Supports database streaming for large datasets
 */

import React, { useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  CheckCircle2, 
  XCircle, 
  Play, 
  Download, 
  Shield, 
  FileCheck,
  AlertTriangle,
  Activity,
  Database
} from 'lucide-react';
import { createFairnessValidationService, FairnessValidationInput } from '@/services/acuvital/syntheticPipeline/FairnessValidationService';
import { 
  SyntheticIndividual, 
  ECGDerivedLabels,
  RPPGSynthesisOutput,
  FairnessReport,
  PipelineValidationResult,
  DataSplit,
  VALIDATION_CONSTRAINTS 
} from '@/types/syntheticPipelineTypes';

interface PipelineValidationPanelProps {
  individuals: SyntheticIndividual[];
  labels: ECGDerivedLabels[];
  rppgData: RPPGSynthesisOutput[];
  fairnessReport: FairnessReport | null;
  onValidationComplete: (result: PipelineValidationResult, split: DataSplit) => void;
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
}

export function PipelineValidationPanel({
  individuals,
  labels,
  rppgData,
  fairnessReport,
  onValidationComplete,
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
}: PipelineValidationPanelProps) {
  const [progress, setProgress] = useState(0);
  const [validationResult, setValidationResult] = useState<PipelineValidationResult | null>(null);
  const [dataSplit, setDataSplit] = useState<DataSplit | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);

  // Check if we can validate from memory OR database
  const canValidateFromMemory = individuals.length > 0 && rppgData.length > 0 && labels.length > 0;
  const canValidateFromDB = existingPopulationCount > 0 && existingRPPGCount > 0 && existingECGCount > 0;
  const canValidate = (canValidateFromMemory || canValidateFromDB) && fairnessReport !== null;
  
  // Get display counts (prefer in-memory, fallback to DB)
  const populationCount = individuals.length > 0 ? individuals.length : existingPopulationCount;
  const rppgCount = rppgData.length > 0 ? rppgData.length : existingRPPGCount;
  const labelsCount = labels.length > 0 ? labels.length : existingECGCount;

  const handleValidate = useCallback(async () => {
    if (!fairnessReport) return;
    if (!canValidateFromMemory && !canValidateFromDB) return;

    setIsRunning(true);
    setProgress(0);

    try {
      const fairnessService = createFairnessValidationService();
      const validationData: FairnessValidationInput[] = [];
      
      // STREAMING MODE: Load from database batch by batch
      if (individuals.length === 0 && canValidateFromDB) {
        setIsStreaming(true);
        console.log('📊 Pipeline Validation: Using STREAMING MODE from database');
        
        const populationBatchCount = await getPopulationBatchCount();
        const rppgBatchCount = await getRPPGBatchCount();
        const ecgBatchCount = await getECGBatchCount();
        const totalBatches = Math.min(populationBatchCount, rppgBatchCount, ecgBatchCount);
        
        console.log(`📊 Pipeline Validation: Loading ${totalBatches} batches from database`);
        setProgress(10);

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
            
            setProgress(10 + Math.round(((batchIdx + 1) / totalBatches) * 50));
            
            // Yield for UI
            if (batchIdx % 5 === 0) {
              await new Promise(resolve => requestAnimationFrame(resolve));
            }
          } catch (batchError) {
            console.error(`❌ Error loading batch ${batchIdx}:`, batchError);
            continue;
          }
        }
        
        setIsStreaming(false);
      } else {
        // MEMORY MODE: Use in-memory arrays
        console.log('📊 Pipeline Validation: Using MEMORY MODE');
        setProgress(20);
        
        for (let i = 0; i < individuals.length; i++) {
          if (rppgData[i] && labels[i]) {
            validationData.push({
              individual: individuals[i],
              rppg: rppgData[i],
              labels: labels[i],
            });
          }
        }
      }

      // Generate data split
      setProgress(70);
      await new Promise(resolve => setTimeout(resolve, 100));
      const split = fairnessService.generateDataSplit(validationData);
      setDataSplit(split);

      // Validate pipeline
      setProgress(85);
      await new Promise(resolve => setTimeout(resolve, 100));
      const result = fairnessService.validatePipeline(validationData, fairnessReport);
      
      setProgress(100);
      setValidationResult(result);
      onValidationComplete(result, split);
      console.log(`✅ Pipeline Validation complete: ${result.exportAllowed ? 'EXPORT ALLOWED' : 'EXPORT BLOCKED'}`);
    } catch (err) {
      console.error('Pipeline validation failed:', err);
    } finally {
      setIsRunning(false);
      setIsStreaming(false);
    }
  }, [individuals, labels, rppgData, fairnessReport, onValidationComplete, setIsRunning, canValidateFromMemory, canValidateFromDB, getPopulationBatchCount, loadPopulationBatch, getRPPGBatchCount, loadRPPGBatch, getECGBatchCount, loadECGBatch]);

  const renderCheck = (passed: boolean, label: string, value?: string, isFromDB?: boolean) => (
    <div className={`flex items-center justify-between p-2 rounded ${passed ? 'bg-green-50 dark:bg-green-950/20' : 'bg-red-50 dark:bg-red-950/20'}`}>
      <div className="flex items-center gap-2">
        {passed ? (
          <CheckCircle2 className="h-4 w-4 text-green-500" />
        ) : (
          <XCircle className="h-4 w-4 text-red-500" />
        )}
        <span className={`text-sm ${passed ? 'text-green-700' : 'text-red-700'}`}>{label}</span>
        {isFromDB && (
          <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700 border-blue-300">
            <Database className="h-3 w-3 mr-1" />
            DB
          </Badge>
        )}
      </div>
      {value && <Badge variant="outline" className="text-xs">{value}</Badge>}
    </div>
  );

  // Determine helpful error message
  const getDisabledMessage = () => {
    if (!fairnessReport) {
      return "⚠️ Complete fairness audit first";
    }
    if (!canValidateFromMemory && !canValidateFromDB) {
      return "⚠️ Generate population and rPPG data first";
    }
    return null;
  };

  return (
    <div className="space-y-6">
      {/* Validation Criteria */}
      <Alert className="border-blue-500/50 bg-blue-50 dark:bg-blue-950/20">
        <FileCheck className="h-4 w-4 text-blue-500" />
        <AlertDescription className="text-blue-700 dark:text-blue-300">
          <strong>Final Validation Criteria:</strong>
          <ul className="mt-1 space-y-1 text-sm">
            <li>• HR rPPG vs ECG P95 ≤ ±{VALIDATION_CONSTRAINTS.hrP95ErrorMaxBpm} bpm</li>
            <li>• No illegal vitals (HR 30-200, positive HRV)</li>
            <li>• No perfect predictors (label leakage)</li>
            <li>• Fairness delta ≤ {VALIDATION_CONSTRAINTS.maxPerformanceDeltaPercent}% (HR, SQI)</li>
            <li>• BP Error Delta ≤ {VALIDATION_CONSTRAINTS.maxPerformanceDeltaPercent}% (SBP, DBP)</li>
          </ul>
        </AlertDescription>
      </Alert>

      {/* Streaming Mode Indicator */}
      {canValidateFromDB && individuals.length === 0 && (
        <Alert className="border-blue-500/50 bg-blue-50 dark:bg-blue-950/20">
          <Database className="h-4 w-4 text-blue-500" />
          <AlertDescription>
            <strong>Database Streaming Mode:</strong> Data will be loaded in batches from database 
            ({existingPopulationCount.toLocaleString()} population, {existingRPPGCount.toLocaleString()} rPPG, {existingECGCount.toLocaleString()} ECG records).
          </AlertDescription>
        </Alert>
      )}

      {/* Configuration */}
      <Card className="border-[hsl(210,100%,95%)]">
        <CardHeader className="pb-3">
          <CardTitle className="text-[hsl(210,100%,13%)] flex items-center gap-2">
            <Shield className="h-5 w-5 text-blue-500" />
            Pipeline Validation & Export
          </CardTitle>
          <CardDescription>
            "No surprises" guarantee before dataset export
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Prerequisites */}
          <div className="space-y-2">
            <span className="text-sm font-medium">Prerequisites</span>
            <div className="space-y-1">
              {renderCheck(
                populationCount > 0, 
                'Population generated', 
                `${populationCount.toLocaleString()}`,
                individuals.length === 0 && existingPopulationCount > 0
              )}
              {renderCheck(
                rppgCount > 0, 
                'rPPG synthesized', 
                `${rppgCount.toLocaleString()}`,
                rppgData.length === 0 && existingRPPGCount > 0
              )}
              {renderCheck(
                labelsCount > 0, 
                'ECG labels generated', 
                `${labelsCount.toLocaleString()}`,
                labels.length === 0 && existingECGCount > 0
              )}
              {renderCheck(fairnessReport !== null, 'Fairness audit complete', fairnessReport?.allDeltasWithinThreshold ? 'PASS' : 'FAIL')}
            </div>
          </div>

          {/* Validate Button */}
          <Button
            onClick={handleValidate}
            disabled={isRunning || !canValidate}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white"
          >
            {isRunning ? (
              <>{isStreaming ? 'Streaming from DB...' : 'Validating...'}</>
            ) : (
              <>
                <Play className="h-4 w-4 mr-2" />
                Run Final Validation
              </>
            )}
          </Button>

          {!canValidate && (
            <p className="text-xs text-muted-foreground text-center">
              {getDisabledMessage()}
            </p>
          )}
        </CardContent>
      </Card>

      {/* Progress */}
      {isRunning && (
        <Card className="border-[hsl(45,50%,52%)]/30">
          <CardContent className="pt-4 space-y-4">
            <div className="flex justify-between text-sm">
              <span>{isStreaming ? 'Loading from database...' : 'Validating...'}</span>
              <span>{progress}%</span>
            </div>
            <Progress value={progress} className="h-2" />
          </CardContent>
        </Card>
      )}

      {/* Validation Results */}
      {validationResult && (
        <>
          {/* Overall Status */}
          <Card className={validationResult.exportAllowed ? 'border-green-500 border-2' : 'border-red-500 border-2'}>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2">
                {validationResult.exportAllowed ? (
                  <>
                    <CheckCircle2 className="h-6 w-6 text-green-500" />
                    <span className="text-green-700">EXPORT ALLOWED</span>
                  </>
                ) : (
                  <>
                    <XCircle className="h-6 w-6 text-red-500" />
                    <span className="text-red-700">EXPORT BLOCKED</span>
                  </>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Validation Checks */}
              <div className="space-y-2">
                {renderCheck(
                  validationResult.hrRppgVsEcgP95 <= VALIDATION_CONSTRAINTS.hrP95ErrorMaxBpm,
                  'HR P95 Error',
                  `${validationResult.hrRppgVsEcgP95.toFixed(2)} bpm`
                )}
                {renderCheck(validationResult.noIllegalVitals, 'No Illegal Vitals')}
                {renderCheck(validationResult.noPerfectPredictors, 'No Perfect Predictors')}
                {renderCheck(validationResult.fairnessPassedWithinThreshold, 'Fairness Threshold (HR/SQI)')}
                {renderCheck(
                  validationResult.fairnessPassedWithinThreshold && 
                  (fairnessReport?.bpFairnessPassedWithinThreshold ?? true), 
                  'BP Fairness Threshold'
                )}
              </div>

              {/* Abort Reason */}
              {validationResult.exportAbortReason && (
                <Alert className="border-red-500/50 bg-red-50 dark:bg-red-950/20">
                  <AlertTriangle className="h-4 w-4 text-red-500" />
                  <AlertDescription className="text-red-700">
                    <strong>Abort Reason:</strong> {validationResult.exportAbortReason}
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>

          {/* Data Split */}
          {dataSplit && (
            <Card className="border-[hsl(210,100%,95%)]">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Activity className="h-4 w-4" />
                  Dataset Split (70/15/15)
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-3 gap-2">
                  <div className="p-3 bg-blue-50 dark:bg-blue-950/20 rounded text-center">
                    <div className="text-xs text-muted-foreground">Train</div>
                    <div className="text-xl font-bold text-blue-600">{dataSplit.trainCount.toLocaleString()}</div>
                    <div className="text-xs">70%</div>
                  </div>
                  <div className="p-3 bg-purple-50 dark:bg-purple-950/20 rounded text-center">
                    <div className="text-xs text-muted-foreground">Validation</div>
                    <div className="text-xl font-bold text-purple-600">{dataSplit.validationCount.toLocaleString()}</div>
                    <div className="text-xs">15%</div>
                  </div>
                  <div className="p-3 bg-amber-50 dark:bg-amber-950/20 rounded text-center">
                    <div className="text-xs text-muted-foreground">Stress/OOD</div>
                    <div className="text-xl font-bold text-amber-600">{dataSplit.stressCount.toLocaleString()}</div>
                    <div className="text-xs">15%</div>
                  </div>
                </div>

                {/* Stress Set Oversampling */}
                <div className="p-3 bg-amber-50 dark:bg-amber-950/20 rounded-lg">
                  <div className="text-sm font-medium text-amber-700 mb-2">Stress Set Oversampling</div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>Dark Skin (V-VI): {dataSplit.stressOversampling.darkSkin.toLocaleString()}</div>
                    <div>High BMI: {dataSplit.stressOversampling.highBMI.toLocaleString()}</div>
                    <div>Arrhythmias: {dataSplit.stressOversampling.arrhythmias.toLocaleString()}</div>
                    <div>Low Light: {dataSplit.stressOversampling.lowLight.toLocaleString()}</div>
                  </div>
                </div>

                {/* Leakage Check */}
                {renderCheck(dataSplit.noLeakageConfirmed, 'Identity Leakage Prevention')}
              </CardContent>
            </Card>
          )}

          {/* Export Button */}
          {validationResult.exportAllowed && (
            <Button className="w-full bg-green-600 hover:bg-green-700 text-white">
              <Download className="h-4 w-4 mr-2" />
              Export Dataset (Parquet/CSV/JSON)
            </Button>
          )}
        </>
      )}
    </div>
  );
}
