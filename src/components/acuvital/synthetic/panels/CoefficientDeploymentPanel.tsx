/**
 * Coefficient Deployment Panel
 * 
 * Allows Super User to deploy learned coefficients to production.
 * Requires fairness validation to pass before deployment.
 * Supports database-backed generation for persisted runs with parallel loading.
 */

import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { 
  Rocket, 
  CheckCircle2, 
  XCircle, 
  Shield, 
  Clock, 
  Loader2,
  TrendingUp,
  Target,
  Zap,
  Database,
  Play,
  Users,
  Activity,
  Heart,
  Gauge,
  Scale,
  Brain,
  Moon,
} from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { 
  syntheticToCoefficientsService, 
  type LearnedCoefficientBundle 
} from '@/services/acuvital/syntheticPipeline/SyntheticToCoefficientsService';
import { coefficientLoaderService } from '@/services/acuvital/CoefficientLoaderService';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import type { 
  SyntheticIndividual, 
  ECGDerivedLabels,
  ECGGroundTruth,
  RPPGSynthesisOutput,
  FairnessReport,
  DataSourceStatus,
  NCESyntheticRecord,
} from '@/types/syntheticPipelineTypes';
import type { BPVascularOutput } from './BPVascularPanel';
import { realDataIntegrationService } from '@/services/acuvital/syntheticPipeline/RealDataIntegrationService';
import { loadBatchesInParallel, meetsMinimumThreshold } from '@/utils/parallelBatchLoader';
import { nceCoefficientDerivationService, type NCECoefficientBundle } from '@/services/acuvital/syntheticPipeline/NCECoefficientDerivationService';

export interface CoefficientDeploymentPanelProps {
  runId: string | null;
  individuals: SyntheticIndividual[];
  ecgLabels: ECGDerivedLabels[];
  rppgData: RPPGSynthesisOutput[];
  bpData: BPVascularOutput[];
  fairnessReport: FairnessReport | null;
  validationPassed: boolean;
  // NCE synthetic training data
  nceData?: NCESyntheticRecord[];
  // Database loader functions for streaming
  existingPopulationCount?: number;
  existingRPPGCount?: number;
  existingECGCount?: number;
  existingBPCount?: number;
  existingCircadianCount?: number;
  getPopulationBatchCount?: () => Promise<number>;
  loadPopulationBatch?: (batchIndex: number) => Promise<SyntheticIndividual[]>;
  getRPPGBatchCount?: () => Promise<number>;
  loadRPPGBatch?: (batchIndex: number) => Promise<RPPGSynthesisOutput[]>;
  getECGBatchCount?: () => Promise<number>;
  loadECGBatch?: (batchIndex: number) => Promise<{ ecgData: ECGGroundTruth[]; labels: ECGDerivedLabels[] }>;
  getBPBatchCount?: () => Promise<number>;
  loadBPBatch?: (batchIndex: number) => Promise<BPVascularOutput[]>;
}

export function CoefficientDeploymentPanel({
  runId,
  individuals,
  ecgLabels,
  rppgData,
  bpData,
  fairnessReport,
  validationPassed,
  nceData = [],
  existingPopulationCount = 0,
  existingRPPGCount = 0,
  existingECGCount = 0,
  existingBPCount = 0,
  existingCircadianCount = 0,
  getPopulationBatchCount,
  loadPopulationBatch,
  getRPPGBatchCount,
  loadRPPGBatch,
  getECGBatchCount,
  loadECGBatch,
  getBPBatchCount,
  loadBPBatch,
}: CoefficientDeploymentPanelProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isDeploying, setIsDeploying] = useState(false);
  const [generationProgress, setGenerationProgress] = useState(0);
  const [generationStatus, setGenerationStatus] = useState('');
  const [coefficients, setCoefficients] = useState<LearnedCoefficientBundle[]>([]);
  const [selectedCoef, setSelectedCoef] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  
  // Real data integration state
  const [realDataEnabled, setRealDataEnabled] = useState(false);
  const [realDataCount, setRealDataCount] = useState(0);
  const [realDataAvailable, setRealDataAvailable] = useState(false);

  // NCE coefficient state
  const [nceCoefficients, setNceCoefficients] = useState<NCECoefficientBundle | null>(null);
  const [nceDerivationStatus, setNceDerivationStatus] = useState<'idle' | 'deriving' | 'done' | 'error'>('idle');

  // Check if database has data but memory doesn't
  const hasDbData = existingPopulationCount > 0 && existingRPPGCount > 0;
  const hasMemoryData = individuals.length > 0 && rppgData.length > 0;
  // Fixed: Also require runId and userId to be set for DB generation
  const canUseDbGeneration = hasDbData && runId && userId && getPopulationBatchCount && loadPopulationBatch;

  // Data source status indicators
  const dataSourceStatus: { source: string; label: string; icon: React.ReactNode; count: number; status: 'available' | 'loading' | 'unavailable' }[] = [
    { 
      source: 'population', 
      label: 'Population', 
      icon: <Users className="h-3 w-3" />,
      count: hasDbData ? existingPopulationCount : individuals.length,
      status: (hasDbData || individuals.length > 0) ? 'available' : 'unavailable'
    },
    { 
      source: 'ecg', 
      label: 'ECG Ground Truth', 
      icon: <Activity className="h-3 w-3" />,
      count: hasDbData ? existingECGCount : ecgLabels.length,
      status: (hasDbData || ecgLabels.length > 0) ? 'available' : 'unavailable'
    },
    { 
      source: 'rppg', 
      label: 'rPPG Synthesis', 
      icon: <Heart className="h-3 w-3" />,
      count: hasDbData ? existingRPPGCount : rppgData.length,
      status: (hasDbData || rppgData.length > 0) ? 'available' : 'unavailable'
    },
    { 
      source: 'bp', 
      label: 'BP Vascular', 
      icon: <Gauge className="h-3 w-3" />,
      count: hasDbData ? existingBPCount : bpData.length,
      status: (hasDbData || bpData.length > 0) ? 'available' : 'unavailable'
    },
    { 
      source: 'bmi', 
      label: 'BMI Composition', 
      icon: <Scale className="h-3 w-3" />,
      count: hasDbData ? existingPopulationCount : individuals.length,
      status: (hasDbData || individuals.length > 0) ? 'available' : 'unavailable'
    },
    { 
      source: 'nce', 
      label: 'NCE Neuro-Cognitive', 
      icon: <Brain className="h-3 w-3" />,
      count: nceData.length,
      status: nceData.length > 0 ? 'available' : 'unavailable'
    },
    { 
      source: 'circadian', 
      label: 'Circadian Time-Series', 
      icon: <Moon className="h-3 w-3" />,
      count: existingCircadianCount,
      status: existingCircadianCount > 0 ? 'available' : 'unavailable'
    },
  ];

  // Get current user
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setUserId(data.user?.id || null);
    });
  }, []);

  // Check real data availability
  useEffect(() => {
    const checkRealData = async () => {
      try {
        const result = await realDataIntegrationService.checkAvailability();
        setRealDataAvailable(result.available);
        setRealDataCount(result.eligibleCount);
      } catch (err) {
        console.warn('Failed to check real data availability:', err);
      }
    };
    checkRealData();
  }, []);

  // Load existing coefficients
  useEffect(() => {
    if (!userId) return;
    
    const loadCoefficients = async () => {
      setIsLoading(true);
      try {
        const coefs = await syntheticToCoefficientsService.getUserCoefficients(userId);
        setCoefficients(coefs);
      } catch (err) {
        console.error('Failed to load coefficients:', err);
      } finally {
        setIsLoading(false);
      }
    };
    
    loadCoefficients();
  }, [userId]);

  // Generate coefficients from in-memory data
  const handleGenerateCoefficients = useCallback(async () => {
    if (!runId || !userId || !fairnessReport) {
      toast.error('Missing required data for coefficient generation');
      return;
    }

    if (!fairnessReport.allDeltasWithinThreshold) {
      toast.error('Fairness validation must pass before generating coefficients');
      return;
    }

    setIsGenerating(true);
    try {
      const bundle = await syntheticToCoefficientsService.generateCoefficientBundle(
        runId,
        individuals,
        rppgData,
        ecgLabels,
        bpData,
        fairnessReport
      );

      // Derive NCE coefficients alongside
      if (nceData.length >= 100) {
        try {
          const nceBundle = nceCoefficientDerivationService.deriveCoefficients(nceData);
          setNceCoefficients(nceBundle);
          setNceDerivationStatus('done');
          bundle.nce_coefficients = nceBundle;
          console.log('✅ NCE coefficients derived:', nceBundle.version);
        } catch (nceErr) {
          console.warn('⚠️ NCE derivation failed:', nceErr);
          setNceDerivationStatus('error');
        }
      }

      const storedId = await syntheticToCoefficientsService.storeCoefficients(userId, bundle);
      
      if (storedId) {
        bundle.id = storedId;
        setCoefficients(prev => [bundle, ...prev]);
        toast.success('Coefficients generated and stored!');
      } else {
        toast.error('Failed to store coefficients');
      }
    } catch (err) {
      console.error('Coefficient generation failed:', err);
      toast.error('Failed to generate coefficients');
    } finally {
      setIsGenerating(false);
    }
  }, [runId, userId, fairnessReport, individuals, rppgData, ecgLabels, bpData, nceData]);

  // NEW: Generate coefficients from database (parallel streaming)
  const handleGenerateFromDatabase = useCallback(async () => {
    console.log('🚀 handleGenerateFromDatabase triggered (parallel mode)', { runId, userId, hasLoaders: !!getPopulationBatchCount });
    
    if (!runId || !userId) {
      toast.error('Missing run ID or user ID');
      console.error('Missing:', { runId, userId });
      return;
    }

    if (!getPopulationBatchCount || !loadPopulationBatch || !getRPPGBatchCount || !loadRPPGBatch) {
      toast.error('Database loader functions not available');
      console.error('Missing loader functions');
      return;
    }

    setIsGenerating(true);
    setGenerationProgress(0);
    setGenerationStatus('Initializing parallel loader...');

    try {
      // Step 1: Load population data in parallel chunks (reduced parallelism)
      setGenerationStatus('Loading population data...');
      const popBatchCount = await getPopulationBatchCount();
      
      const populationResult = await loadBatchesInParallel({
        totalBatches: popBatchCount,
        loadBatch: loadPopulationBatch,
        chunkSize: 10,                   // Reduced from 20 to 10
        timeoutPerChunk: 45000,          // Increased from 30s to 45s
        maxRetries: 2,                   // NEW: Retry failed batches
        delayBetweenChunks: 200,         // NEW: 200ms pause between chunks
        continueOnChunkFailure: true,    // NEW: Don't abort on failures
        onProgress: (pct) => setGenerationProgress(Math.round(pct * 0.20)),
      });
      
      const allIndividuals = populationResult.data;
      console.log(`📊 Loaded ${allIndividuals.length} individuals (${populationResult.completedBatches}/${popBatchCount} batches, ${populationResult.failedChunks} failed chunks)`);

      if (!meetsMinimumThreshold(populationResult, 0.5)) {
        toast.error(`Failed to load sufficient population data (${Math.round((populationResult.completedBatches / popBatchCount) * 100)}%). Please retry.`);
        return;
      } else if (!meetsMinimumThreshold(populationResult, 0.8)) {
        toast.warning(`Using ${Math.round((populationResult.completedBatches / popBatchCount) * 100)}% of population data`);
      }

      // Step 2: Load rPPG data in parallel chunks (largest dataset - most conservative settings)
      setGenerationStatus('Loading rPPG data (this may take a few minutes)...');
      const rppgBatchCount = await getRPPGBatchCount();
      
      const rppgResult = await loadBatchesInParallel({
        totalBatches: rppgBatchCount,
        loadBatch: loadRPPGBatch,
        chunkSize: 5,                    // Reduced from 20 to 5 (most conservative)
        timeoutPerChunk: 60000,          // 60s per chunk allows for retries
        hardTimeout: 900000,             // 15 minutes - enough for 498 chunks with delays
        maxRetries: 2,                   // Retry failed batches with backoff
        delayBetweenChunks: 200,         // 200ms pause between chunks (reduced from 300ms)
        continueOnChunkFailure: true,    // Don't abort on failures
        onProgress: (pct) => setGenerationProgress(20 + Math.round(pct * 0.30)),
      });
      
      const allRPPG = rppgResult.data;
      console.log(`📊 Loaded ${allRPPG.length} rPPG records (${rppgResult.completedBatches}/${rppgBatchCount} batches, ${rppgResult.failedChunks} failed chunks)`);

      // Check rPPG threshold - lower minimum to 50% with warning
      const rppgLoadedRatio = rppgResult.completedBatches / rppgBatchCount;
      if (rppgLoadedRatio < 0.5) {
        toast.error(`Failed to load sufficient rPPG data (${Math.round(rppgLoadedRatio * 100)}%). Please retry.`);
        return;
      } else if (rppgLoadedRatio < 0.8) {
        toast.warning(`Using ${Math.round(rppgLoadedRatio * 100)}% of rPPG data - coefficients may be less accurate`);
      }

      // Step 3: Load ECG labels in parallel (medium dataset)
      setGenerationStatus('Loading ECG labels...');
      let allECGLabels: ECGDerivedLabels[] = [];
      
      if (getECGBatchCount && loadECGBatch) {
        const ecgBatchCount = await getECGBatchCount();
        const ecgResult = await loadBatchesInParallel({
          totalBatches: ecgBatchCount,
          loadBatch: async (i) => {
            const { labels } = await loadECGBatch(i);
            return labels;
          },
          chunkSize: 10,                   // Reduced from 20 to 10
          timeoutPerChunk: 45000,          // Increased from 20s to 45s
          maxRetries: 2,
          delayBetweenChunks: 200,
          continueOnChunkFailure: true,
          onProgress: (pct) => setGenerationProgress(50 + Math.round(pct * 0.10)),
        });
        allECGLabels = ecgResult.data;
        console.log(`📊 Loaded ${allECGLabels.length} ECG labels (${ecgResult.completedBatches}/${ecgBatchCount} batches, ${ecgResult.failedChunks} failed chunks)`);
      }

      // Step 4: Load BP data in parallel (medium dataset)
      setGenerationStatus('Loading BP data...');
      let allBP: BPVascularOutput[] = [];
      
      if (getBPBatchCount && loadBPBatch) {
        const bpBatchCount = await getBPBatchCount();
        const bpResult = await loadBatchesInParallel({
          totalBatches: bpBatchCount,
          loadBatch: loadBPBatch,
          chunkSize: 10,                   // Reduced from 20 to 10
          timeoutPerChunk: 45000,          // Increased from 20s to 45s
          maxRetries: 2,
          delayBetweenChunks: 200,
          continueOnChunkFailure: true,
          onProgress: (pct) => setGenerationProgress(60 + Math.round(pct * 0.10)),
        });
        allBP = bpResult.data;
        console.log(`📊 Loaded ${allBP.length} BP records (${bpResult.completedBatches}/${bpBatchCount} batches, ${bpResult.failedChunks} failed chunks)`);
      }

      setGenerationProgress(70);
      setGenerationStatus('Loading fairness report...');
      console.log(`🔍 Fetching fairness report for run: ${runId}`);

      // Step 5: Get fairness report from database (fast single query)
      const { data: runData, error: runError } = await supabase
        .from('acuvital_synthetic_pipeline_runs')
        .select('fairness_report')
        .eq('id', runId)
        .single();

      if (runError) {
        console.error('❌ Fairness report query error:', runError);
        toast.error('Fairness report not found. Run the Fairness Audit first.');
        return;
      }

      if (!runData?.fairness_report) {
        console.warn('⚠️ Fairness report is null/undefined in database');
        toast.error('Fairness report not found. Run the Fairness Audit first.');
        return;
      }

      // Parse the fairness report - it may be stored as a JSON string in JSONB column
      let dbFairnessReport: FairnessReport;
      if (typeof runData.fairness_report === 'string') {
        try {
          dbFairnessReport = JSON.parse(runData.fairness_report);
          console.log('📦 Fairness report parsed from string');
        } catch (parseErr) {
          console.error('❌ Failed to parse fairness report:', parseErr);
          toast.error('Fairness report is malformed. Please re-run the Fairness Audit.');
          return;
        }
      } else {
        dbFairnessReport = runData.fairness_report as unknown as FairnessReport;
      }

      console.log('✅ Fairness report loaded:', dbFairnessReport.allDeltasWithinThreshold ? 'PASSED' : 'FAILED');
      
      if (!dbFairnessReport.allDeltasWithinThreshold) {
        toast.error('Fairness validation failed. Cannot generate coefficients.');
        return;
      }

      setGenerationProgress(75);
      setGenerationStatus('Generating coefficient bundle...');
      console.log('🔧 Generating coefficient bundle...');

      // Step 6: Generate the coefficient bundle
      const bundle = await syntheticToCoefficientsService.generateCoefficientBundle(
        runId,
        allIndividuals,
        allRPPG,
        allECGLabels,
        allBP,
        dbFairnessReport
      );
      console.log('✅ Coefficient bundle generated:', bundle.coefficient_version);

      // Step 6b: Derive NCE coefficients if NCE data available
      if (nceData.length >= 100) {
        setGenerationProgress(80);
        setGenerationStatus('Deriving NCE neuro-cognitive coefficients...');
        setNceDerivationStatus('deriving');
        try {
          const nceBundle = nceCoefficientDerivationService.deriveCoefficients(nceData);
          setNceCoefficients(nceBundle);
          setNceDerivationStatus('done');
          
          // Embed NCE coefficients into the main bundle
          bundle.nce_coefficients = nceBundle;
          console.log('✅ NCE coefficients derived:', nceBundle.version, 
            `| Stability: ${(nceBundle.validation.coefficientStability * 100).toFixed(1)}%`,
            `| CrossVal: ${(nceBundle.validation.crossValidationScore * 100).toFixed(1)}%`);
        } catch (nceErr) {
          console.warn('⚠️ NCE coefficient derivation failed (non-blocking):', nceErr);
          setNceDerivationStatus('error');
        }
      } else if (nceData.length > 0) {
        console.warn(`⚠️ NCE data insufficient for derivation: ${nceData.length} records (min 100)`);
      }

      setGenerationProgress(85);
      setGenerationStatus('Storing coefficients...');
      console.log('💾 Storing coefficients to database...');

      // Step 7: Store the coefficients
      const storedId = await syntheticToCoefficientsService.storeCoefficients(userId, bundle);
      
      if (!storedId) {
        console.error('❌ storeCoefficients returned null');
        toast.error('Failed to store coefficients');
        return;
      }
      console.log('✅ Coefficients stored with ID:', storedId);

      bundle.id = storedId;
      setGenerationProgress(92);
      setGenerationStatus('Deploying coefficients...');

      // Step 8: Auto-deploy the coefficients
      const deploySuccess = await syntheticToCoefficientsService.deployCoefficients(storedId, userId);
      
      if (deploySuccess) {
        await coefficientLoaderService.refreshCache(userId);
        bundle.is_active = true;
        setCoefficients(prev => [bundle, ...prev.map(c => ({ ...c, is_active: false }))]);
        
        setGenerationProgress(100);
        setGenerationStatus('Complete!');
        
        toast.success('🚀 Coefficients generated and deployed! ML training is now active.');
        console.log('✅ CoefficientLoader: Deployed active coefficients', bundle.coefficient_version);
      } else {
        setCoefficients(prev => [bundle, ...prev]);
        toast.success('Coefficients generated. Click Deploy to activate.');
      }

    } catch (err) {
      console.error('Database coefficient generation failed:', err);
      toast.error(`Generation failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setIsGenerating(false);
      setGenerationProgress(0);
      setGenerationStatus('');
    }
  }, [runId, userId, nceData, getPopulationBatchCount, loadPopulationBatch, getRPPGBatchCount, loadRPPGBatch, getECGBatchCount, loadECGBatch, getBPBatchCount, loadBPBatch]);

  // Deploy selected coefficients
  const handleDeploy = useCallback(async (coefficientId: string) => {
    if (!userId) return;

    setIsDeploying(true);
    try {
      const success = await syntheticToCoefficientsService.deployCoefficients(coefficientId, userId);
      
      if (success) {
        // Refresh cache
        await coefficientLoaderService.refreshCache(userId);
        
        // Update local state
        setCoefficients(prev => prev.map(c => ({
          ...c,
          is_active: c.id === coefficientId,
        })));
        
        toast.success('Coefficients deployed to production! 🚀');
      } else {
        toast.error('Deployment failed - check fairness validation');
      }
    } catch (err) {
      console.error('Deployment failed:', err);
      toast.error('Deployment failed');
    } finally {
      setIsDeploying(false);
    }
  }, [userId]);

  const canGenerate = runId && fairnessReport?.allDeltasWithinThreshold && validationPassed;
  const canGenerateFromDb = canUseDbGeneration;
  const activeCoef = coefficients.find(c => c.is_active);

  return (
    <div className="space-y-6">
      {/* Status Alert */}
      {!canGenerate && !canGenerateFromDb && (
        <Alert className="border-amber-500/50 bg-amber-50 dark:bg-amber-950/20">
          <Shield className="h-4 w-4 text-amber-500" />
          <AlertDescription className="text-amber-700 dark:text-amber-300">
            <strong>Prerequisites:</strong>
            <ul className="mt-1 space-y-1 text-sm">
              <li className={fairnessReport ? 'line-through opacity-50' : ''}>
                • Complete fairness audit
              </li>
              <li className={fairnessReport?.allDeltasWithinThreshold ? 'line-through opacity-50' : ''}>
                • Fairness delta ≤ 3% (PASS)
              </li>
              <li className={validationPassed ? 'line-through opacity-50' : ''}>
                • Pipeline validation passed
              </li>
            </ul>
          </AlertDescription>
        </Alert>
      )}

      {/* Database Generation Card - NEW */}
      {canGenerateFromDb && (
        <Card className="border-green-500 border-2 bg-green-50/50 dark:bg-green-950/20">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-green-700 dark:text-green-300">
              <Database className="h-5 w-5" />
              One-Click Deploy from Database
            </CardTitle>
            <CardDescription>
              Generate and deploy ML coefficients using {existingPopulationCount.toLocaleString()} stored training records
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Data Source Indicators */}
            <div className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Data Sources Used in Training</p>
              <div className="grid grid-cols-1 gap-1.5">
                {dataSourceStatus.map((source) => (
                  <div 
                    key={source.source}
                    className={`flex items-center justify-between px-2 py-1.5 rounded text-xs ${
                      source.status === 'available' 
                        ? 'bg-green-100 dark:bg-green-900/30' 
                        : 'bg-muted'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {source.icon}
                      <span>{source.label}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {source.status === 'available' ? (
                        <>
                          <span className="font-medium text-green-600 dark:text-green-400">
                            {source.count.toLocaleString()}
                          </span>
                          <CheckCircle2 className="h-3 w-3 text-green-600" />
                        </>
                      ) : (
                        <>
                          <span className="text-muted-foreground">—</span>
                          <XCircle className="h-3 w-3 text-muted-foreground" />
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Real Data Toggle */}
            <div className="flex items-center justify-between p-2 rounded bg-muted/50 border border-dashed">
              <div className="flex items-center gap-2">
                <Database className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-xs font-medium">Include Real User Data</p>
                  <p className="text-[10px] text-muted-foreground">
                    {realDataAvailable 
                      ? `${realDataCount.toLocaleString()} consented scans available (max 30%)`
                      : 'No consented scans available'}
                  </p>
                </div>
              </div>
              <Switch
                checked={realDataEnabled}
                onCheckedChange={setRealDataEnabled}
                disabled={!realDataAvailable}
              />
            </div>

            {isGenerating && (
              <div className="space-y-2">
                <Progress value={generationProgress} className="h-2" />
                <p className="text-xs text-muted-foreground text-center">{generationStatus} ({Math.round(generationProgress)}%)</p>
              </div>
            )}

            <Button
              onClick={handleGenerateFromDatabase}
              disabled={isGenerating}
              className="w-full bg-green-600 hover:bg-green-700 text-white"
              size="lg"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  {generationStatus} ({Math.round(generationProgress)}%)
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 mr-2" />
                  Generate & Deploy from Synthetic Run
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Active Coefficients Card */}
      <Card className={activeCoef ? 'border-green-500 border-2' : 'border-[hsl(210,100%,95%)]'}>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-[hsl(210,100%,13%)]">
            <Zap className="h-5 w-5 text-[hsl(45,50%,52%)]" />
            Active Coefficients
          </CardTitle>
          <CardDescription>
            Currently deployed to SpectraSense scans
          </CardDescription>
        </CardHeader>
        <CardContent>
          {activeCoef ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Badge className="bg-green-100 text-green-700 border-green-300">
                  <CheckCircle2 className="h-3 w-3 mr-1" />
                  ACTIVE
                </Badge>
                <span className="text-sm font-mono">{activeCoef.coefficient_version}</span>
              </div>
              
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2 bg-muted rounded">
                  <div className="text-muted-foreground">HR Fitzpatrick Factors</div>
                  <div className="font-medium">
                    {Object.keys(activeCoef.hr_correction_factors.fitzpatrick).length} types
                  </div>
                </div>
                <div className="p-2 bg-muted rounded">
                  <div className="text-muted-foreground">BP PTT Coefficients</div>
                  <div className="font-medium">
                    SYS: {activeCoef.bp_ptt_coefficients.systolic_base}+{activeCoef.bp_ptt_coefficients.systolic_factor}x
                  </div>
                </div>
                <div className="p-2 bg-muted rounded">
                  <div className="text-muted-foreground">SQI Weight</div>
                  <div className="font-medium">
                    {(activeCoef.confidence_adjusters.sqi_weight * 100).toFixed(0)}%
                  </div>
                </div>
                <div className="p-2 bg-muted rounded">
                  <div className="text-muted-foreground">Max Subgroup Delta</div>
                  <div className="font-medium">
                    {(activeCoef.max_subgroup_delta * 100).toFixed(1)}%
                  </div>
                </div>
              </div>

              {/* Extended Domain Status Grid */}
              <div className="pt-2 border-t">
                <div className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1.5">Trained Domains</div>
                <div className="grid grid-cols-3 gap-1 text-[10px]">
                  {[
                    { label: 'Metabolic', key: 'metabolic_coefficients' },
                    { label: 'SpO2', key: 'spo2_coefficients' },
                    { label: 'Respiratory', key: 'respiratory_coefficients' },
                    { label: 'HRV', key: 'hrv_coefficients' },
                    { label: 'Rhythm/Arrhythmia', key: 'rhythm_coefficients' },
                    { label: 'CPHI', key: 'cphi_weights' },
                    { label: 'Trajectory', key: 'trajectory_thresholds' },
                    { label: 'Circadian', key: 'circadian_coefficients' },
                    { label: 'NCE Neuro', key: 'nce_coefficients' },
                  ].map(({ label, key }) => {
                    const val = (activeCoef as any)[key];
                    const hasTrained = val && typeof val === 'object' && Object.keys(val).length > 0;
                    return (
                      <div key={key} className={`px-1.5 py-1 rounded text-center ${hasTrained ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400' : 'bg-muted text-muted-foreground'}`}>
                        {label} {hasTrained ? '✓' : '—'}
                      </div>
                    );
                  })}
                </div>
              </div>
              
              {activeCoef.deployed_at && (
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Clock className="h-3 w-3" />
                  Deployed: {new Date(activeCoef.deployed_at).toLocaleDateString()}
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-4 text-muted-foreground">
              <Target className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p>No coefficients deployed</p>
              <p className="text-xs">Using default estimation parameters</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* NCE Coefficient Status */}
      {(nceCoefficients || nceDerivationStatus !== 'idle') && (
        <Card className="border-purple-500/30">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Zap className="h-4 w-4 text-purple-500" />
              NCE Neuro-Cognitive Coefficients
            </CardTitle>
            <CardDescription>
              Projection weights, fusion weights, and temporal parameters for the NeuroCognitive Engine
            </CardDescription>
          </CardHeader>
          <CardContent>
            {nceDerivationStatus === 'deriving' && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                Deriving NCE coefficients from {nceData.length.toLocaleString()} records...
              </div>
            )}
            {nceDerivationStatus === 'error' && (
              <div className="text-sm text-red-500">
                <XCircle className="h-4 w-4 inline mr-1" />
                NCE derivation failed — SpectraSense coefficients deployed without neuro weights
              </div>
            )}
            {nceCoefficients && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Badge className="bg-purple-100 text-purple-700 border-purple-300">
                    <CheckCircle2 className="h-3 w-3 mr-1" />
                    DERIVED
                  </Badge>
                  <span className="text-sm font-mono">{nceCoefficients.version}</span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div className="p-2 bg-muted rounded">
                    <div className="text-muted-foreground">Samples</div>
                    <div className="font-medium">{nceCoefficients.sampleCount.toLocaleString()}</div>
                  </div>
                  <div className="p-2 bg-muted rounded">
                    <div className="text-muted-foreground">Stability</div>
                    <div className="font-medium">{(nceCoefficients.validation.coefficientStability * 100).toFixed(1)}%</div>
                  </div>
                  <div className="p-2 bg-muted rounded">
                    <div className="text-muted-foreground">Cross-Val</div>
                    <div className="font-medium">{(nceCoefficients.validation.crossValidationScore * 100).toFixed(1)}%</div>
                  </div>
                </div>
                <div className="grid grid-cols-4 gap-1.5 text-[10px]">
                  <div className="p-1.5 bg-purple-50 dark:bg-purple-950/20 rounded text-center">
                    <div className="text-muted-foreground">Face</div>
                    <div className="font-medium">{(nceCoefficients.nce_crossmodal_fusion_weights.face * 100).toFixed(0)}%</div>
                  </div>
                  <div className="p-1.5 bg-purple-50 dark:bg-purple-950/20 rounded text-center">
                    <div className="text-muted-foreground">Eye</div>
                    <div className="font-medium">{(nceCoefficients.nce_crossmodal_fusion_weights.eye * 100).toFixed(0)}%</div>
                  </div>
                  <div className="p-1.5 bg-purple-50 dark:bg-purple-950/20 rounded text-center">
                    <div className="text-muted-foreground">Physio</div>
                    <div className="font-medium">{(nceCoefficients.nce_crossmodal_fusion_weights.physio * 100).toFixed(0)}%</div>
                  </div>
                  <div className="p-1.5 bg-purple-50 dark:bg-purple-950/20 rounded text-center">
                    <div className="text-muted-foreground">EEG</div>
                    <div className="font-medium">{(nceCoefficients.nce_crossmodal_fusion_weights.eeg * 100).toFixed(0)}%</div>
                  </div>
                </div>
                <div className="text-[10px] text-muted-foreground">
                  Coverage: {(nceCoefficients.validation.sampleCoverage * 100).toFixed(0)}% state space |
                  Δ/α threshold: {nceCoefficients.nce_band_ratio_thresholds.deltaAlpha.risk.toFixed(2)} |
                  θ/α risk: {nceCoefficients.nce_band_ratio_thresholds.thetaAlpha.risk.toFixed(2)}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {hasMemoryData && (
        <Card className="border-[hsl(45,50%,52%)]/30">
          <CardHeader className="pb-3">
            <CardTitle className="text-[hsl(210,100%,13%)] flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Generate from Memory
            </CardTitle>
            <CardDescription>
              Derive learned coefficients from current in-memory training data
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Population:</span>
                <span className="font-medium">{individuals.length.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">rPPG:</span>
                <span className="font-medium">{rppgData.length.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">ECG Labels:</span>
                <span className="font-medium">{ecgLabels.length.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">BP Data:</span>
                <span className="font-medium">{bpData.length.toLocaleString()}</span>
              </div>
            </div>

            <Button
              onClick={handleGenerateCoefficients}
              disabled={!canGenerate || isGenerating}
              className="w-full bg-[hsl(210,100%,13%)] hover:bg-[hsl(210,100%,18%)] text-white"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <TrendingUp className="h-4 w-4 mr-2" />
                  Generate from Memory
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Coefficient History */}
      {coefficients.length > 0 && (
        <Card className="border-[hsl(210,100%,95%)]">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Coefficient History</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-60 overflow-auto">
              {coefficients.map((coef) => (
                <div
                  key={coef.id}
                  className={`p-3 rounded-lg border ${
                    coef.is_active ? 'border-green-500 bg-green-50 dark:bg-green-950/20' : 'border-muted'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {coef.is_active ? (
                        <CheckCircle2 className="h-4 w-4 text-green-500" />
                      ) : coef.fairness_validated ? (
                        <Shield className="h-4 w-4 text-blue-500" />
                      ) : (
                        <XCircle className="h-4 w-4 text-red-500" />
                      )}
                      <span className="font-mono text-sm">{coef.coefficient_version}</span>
                    </div>
                    
                    {!coef.is_active && coef.fairness_validated && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleDeploy(coef.id!)}
                        disabled={isDeploying}
                      >
                        {isDeploying ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <>
                            <Rocket className="h-3 w-3 mr-1" />
                            Deploy
                          </>
                        )}
                      </Button>
                    )}
                    
                    {coef.is_active && (
                      <Badge variant="outline" className="text-green-600 border-green-300">
                        Active
                      </Badge>
                    )}
                  </div>
                  
                  <div className="mt-2 flex gap-4 text-xs text-muted-foreground">
                    <span>Delta: {(coef.max_subgroup_delta * 100).toFixed(1)}%</span>
                    <span>Fairness: {coef.fairness_validated ? '✓ PASS' : '✗ FAIL'}</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
