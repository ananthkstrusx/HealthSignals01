/**
 * Synthetic ML Training Specification Panel
 * 
 * Displays the regulator-grade ML training specification
 * and validates training configurations against it.
 */

import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Progress } from '@/components/ui/progress';
import { 
  Shield, 
  Brain, 
  AlertTriangle, 
  CheckCircle2, 
  XCircle, 
  Info,
  Database,
  Cpu,
  Activity,
  Eye,
  Layers,
  Clock
} from 'lucide-react';

import {
  MODEL_TRAINING_SPECS,
  SYNTHETIC_DATA_TYPOLOGY,
  BATCH_COMPOSITION_RULES,
  CURRICULUM_STRATEGY,
  MONITORING_THRESHOLDS,
  EXPLICIT_RED_LINES,
  EXECUTIVE_SUMMARY,
  type ModelArchitecture,
  type SyntheticDataType,
} from '@/services/acuvital/syntheticPipeline/SyntheticMLTrainingSpec';

const SyntheticMLTrainingSpecPanel: React.FC = () => {
  const [selectedModel, setSelectedModel] = useState<ModelArchitecture>('cnn');

  const modelSpec = MODEL_TRAINING_SPECS[selectedModel];

  const getModelIcon = (arch: ModelArchitecture) => {
    switch (arch) {
      case 'cnn': return <Eye className="h-4 w-4" />;
      case 'vision_transformer': return <Layers className="h-4 w-4" />;
      case '1d_cnn': return <Activity className="h-4 w-4" />;
      case 'rnn_lstm': return <Clock className="h-4 w-4" />;
      case 'temporal_transformer': return <Cpu className="h-4 w-4" />;
      case 'multimodal_fusion': return <Database className="h-4 w-4" />;
    }
  };

  const getArchitectureLabel = (arch: ModelArchitecture) => {
    switch (arch) {
      case 'cnn': return 'CNN (Images)';
      case 'vision_transformer': return 'Vision Transformer';
      case '1d_cnn': return '1D CNN (Signals)';
      case 'rnn_lstm': return 'RNN/LSTM';
      case 'temporal_transformer': return 'Temporal Transformer';
      case 'multimodal_fusion': return 'Multimodal Fusion';
    }
  };

  return (
    <div className="space-y-6">
      {/* Executive Summary */}
      <Card className="border-purple-200 bg-gradient-to-r from-purple-50 to-blue-50">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <Shield className="h-6 w-6 text-purple-600 mt-0.5" />
            <div className="flex-1">
              <h3 className="font-semibold text-purple-900">
                Synthetic Data → ML Training Specification
              </h3>
              <p className="text-sm text-purple-700 mt-1 italic">
                "{EXECUTIVE_SUMMARY.principle}"
              </p>
              <div className="flex gap-2 mt-2 flex-wrap">
                <Badge variant="outline" className="text-purple-700 border-purple-300">
                  v{EXECUTIVE_SUMMARY.version}
                </Badge>
                <Badge variant="outline" className="text-green-700 border-green-300">
                  <CheckCircle2 className="w-3 h-3 mr-1" />
                  Regulator-Grade
                </Badge>
                <Badge variant="outline" className="text-blue-700 border-blue-300">
                  FDA/CDSCO Aligned
                </Badge>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="models" className="w-full">
        <TabsList className="grid w-full grid-cols-5 gap-1">
          <TabsTrigger value="models" className="text-xs">
            <Brain className="h-3 w-3 mr-1" />
            Models
          </TabsTrigger>
          <TabsTrigger value="typology" className="text-xs">
            <Database className="h-3 w-3 mr-1" />
            Data Types
          </TabsTrigger>
          <TabsTrigger value="curriculum" className="text-xs">
            <Clock className="h-3 w-3 mr-1" />
            Curriculum
          </TabsTrigger>
          <TabsTrigger value="monitoring" className="text-xs">
            <Activity className="h-3 w-3 mr-1" />
            Monitoring
          </TabsTrigger>
          <TabsTrigger value="redlines" className="text-xs">
            <AlertTriangle className="h-3 w-3 mr-1" />
            Red Lines
          </TabsTrigger>
        </TabsList>

        {/* Model Specifications Tab */}
        <TabsContent value="models" className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Brain className="h-5 w-5" />
                Model-Specific Training Specifications
              </CardTitle>
              <CardDescription>
                Synthetic data ratios and constraints per architecture
              </CardDescription>
            </CardHeader>
            <CardContent>
              {/* Model Selector */}
              <div className="flex gap-2 flex-wrap mb-4">
                {(Object.keys(MODEL_TRAINING_SPECS) as ModelArchitecture[]).map((arch) => (
                  <Badge
                    key={arch}
                    variant={selectedModel === arch ? 'default' : 'outline'}
                    className="cursor-pointer hover:bg-primary/80"
                    onClick={() => setSelectedModel(arch)}
                  >
                    {getModelIcon(arch)}
                    <span className="ml-1">{getArchitectureLabel(arch)}</span>
                  </Badge>
                ))}
              </div>

              {/* Selected Model Details */}
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Pretraining Ratio */}
                  <Card className="border-blue-200">
                    <CardContent className="p-3">
                      <div className="text-xs text-muted-foreground">Pretraining</div>
                      <div className="text-lg font-bold text-blue-600">
                        ≤ {(modelSpec.syntheticRatioRules.pretraining.max * 100)}%
                      </div>
                      <Progress 
                        value={modelSpec.syntheticRatioRules.pretraining.max * 100} 
                        className="h-1.5 mt-1"
                      />
                      <div className="text-xs text-muted-foreground mt-1">
                        {modelSpec.syntheticRatioRules.pretraining.description}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Fine-tuning Ratio */}
                  <Card className="border-yellow-200">
                    <CardContent className="p-3">
                      <div className="text-xs text-muted-foreground">Fine-tuning</div>
                      <div className="text-lg font-bold text-yellow-600">
                        ≤ {(modelSpec.syntheticRatioRules.fineTuning.max * 100)}%
                      </div>
                      <Progress 
                        value={modelSpec.syntheticRatioRules.fineTuning.max * 100} 
                        className="h-1.5 mt-1"
                      />
                      <div className="text-xs text-muted-foreground mt-1">
                        {modelSpec.syntheticRatioRules.fineTuning.description}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Final Model */}
                  <Card className="border-green-200">
                    <CardContent className="p-3">
                      <div className="text-xs text-muted-foreground">Final Model</div>
                      <div className="text-lg font-bold text-green-600">
                        ≥ {(modelSpec.syntheticRatioRules.finalModel.minReal * 100)}% Real
                      </div>
                      <Progress 
                        value={modelSpec.syntheticRatioRules.finalModel.minReal * 100} 
                        className="h-1.5 mt-1"
                      />
                      <div className="text-xs text-muted-foreground mt-1">
                        {modelSpec.syntheticRatioRules.finalModel.description}
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Constraints */}
                <div className="space-y-2">
                  <h4 className="text-sm font-medium">Constraints</h4>
                  <div className="grid gap-2">
                    {modelSpec.constraints.map((constraint, idx) => (
                      <div key={idx} className="flex items-start gap-2 text-sm">
                        <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                        <span>{constraint}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Validation Checks */}
                <div className="space-y-2">
                  <h4 className="text-sm font-medium">Validation Checks</h4>
                  <div className="grid gap-2">
                    {modelSpec.validationChecks.map((check, idx) => (
                      <div key={idx} className="flex items-start gap-2 text-sm">
                        <Info className="h-4 w-4 text-blue-500 mt-0.5 flex-shrink-0" />
                        <span>{check}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Forbidden Actions */}
                <div className="space-y-2">
                  <h4 className="text-sm font-medium text-destructive">Forbidden Actions</h4>
                  <div className="grid gap-2">
                    {modelSpec.forbiddenActions.map((action, idx) => (
                      <div key={idx} className="flex items-start gap-2 text-sm text-destructive">
                        <XCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                        <span>{action}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Data Typology Tab */}
        <TabsContent value="typology" className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Database className="h-5 w-5" />
                Synthetic Data Typology
              </CardTitle>
              <CardDescription>
                What synthetic data types go where
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[400px]">
                <div className="space-y-4">
                  {(Object.entries(SYNTHETIC_DATA_TYPOLOGY) as [SyntheticDataType, typeof SYNTHETIC_DATA_TYPOLOGY[SyntheticDataType]][]).map(([type, spec]) => (
                    <Card key={type} className="border">
                      <CardContent className="p-3">
                        <div className="flex items-center justify-between mb-2">
                          <Badge variant="outline" className="font-mono">
                            {type.replace(/_/g, ' ')}
                          </Badge>
                          <Badge variant="secondary">
                            Max {(spec.maxRatioInBatch * 100)}% per batch
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground mb-2">
                          {spec.description}
                        </p>
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div>
                            <span className="font-medium text-green-600">Allowed:</span>
                            <div className="flex flex-wrap gap-1 mt-1">
                              {spec.allowedUses.map((use) => (
                                <Badge key={use} variant="outline" className="text-xs text-green-600 border-green-300">
                                  {use.replace(/_/g, ' ')}
                                </Badge>
                              ))}
                            </div>
                          </div>
                          <div>
                            <span className="font-medium text-red-600">Forbidden:</span>
                            <div className="flex flex-wrap gap-1 mt-1">
                              {spec.forbiddenUses.map((use) => (
                                <Badge key={use} variant="outline" className="text-xs text-red-600 border-red-300">
                                  {use.replace(/_/g, ' ')}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Curriculum Tab */}
        <TabsContent value="curriculum" className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Training Curriculum Strategy
              </CardTitle>
              <CardDescription>
                Phase-based synthetic data introduction
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {CURRICULUM_STRATEGY.map((phase, idx) => (
                  <Card 
                    key={phase.phase} 
                    className={`border ${
                      phase.syntheticAllowed 
                        ? 'border-blue-200 bg-blue-50/30' 
                        : 'border-green-200 bg-green-50/30'
                    }`}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <Badge variant="default" className="capitalize">
                            Phase {idx + 1}: {phase.phase}
                          </Badge>
                          <Badge variant="outline">
                            {(phase.durationEpochsRatio * 100)}% of epochs
                          </Badge>
                        </div>
                        {phase.syntheticAllowed ? (
                          <Badge className="bg-blue-100 text-blue-700">
                            Synthetic Allowed
                          </Badge>
                        ) : (
                          <Badge className="bg-green-100 text-green-700">
                            Real Data Only
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm">{phase.description}</p>
                      {phase.syntheticAllowed && (
                        <div className="mt-2 flex items-center gap-2">
                          <span className="text-xs text-muted-foreground">Max Synthetic:</span>
                          <Progress value={phase.maxSyntheticRatio * 100} className="h-2 flex-1" />
                          <span className="text-xs font-medium">{(phase.maxSyntheticRatio * 100)}%</span>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}

                {/* Batch Composition Rules */}
                <Alert>
                  <Info className="h-4 w-4" />
                  <AlertTitle>Batch Composition Rules</AlertTitle>
                  <AlertDescription className="text-sm mt-2">
                    <ul className="list-disc list-inside space-y-1">
                      <li>≥ {(BATCH_COMPOSITION_RULES.minRealSamplesRatio * 100)}% real samples in each batch</li>
                      <li>Balanced subgroup representation: {BATCH_COMPOSITION_RULES.balancedSubgroupRepresentation ? '✓' : '✗'}</li>
                      <li>Max synthetic from single type: {(BATCH_COMPOSITION_RULES.maxSyntheticFromSingleType * 100)}%</li>
                    </ul>
                  </AlertDescription>
                </Alert>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Monitoring Tab */}
        <TabsContent value="monitoring" className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Activity className="h-5 w-5" />
                Monitoring & Drift Detection Thresholds
              </CardTitle>
              <CardDescription>
                Real-time training health metrics
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card className="border-yellow-200">
                  <CardContent className="p-3">
                    <div className="text-sm font-medium">Loss Divergence</div>
                    <div className="text-xs text-muted-foreground mt-1">
                      Max divergence between real/synthetic batch losses
                    </div>
                    <div className="text-lg font-bold text-yellow-600 mt-1">
                      ≤ {(MONITORING_THRESHOLDS.lossDivergenceMax * 100)}%
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-orange-200">
                  <CardContent className="p-3">
                    <div className="text-sm font-medium">Gradient Norm Imbalance</div>
                    <div className="text-xs text-muted-foreground mt-1">
                      Max imbalance in gradient norms
                    </div>
                    <div className="text-lg font-bold text-orange-600 mt-1">
                      ≤ {(MONITORING_THRESHOLDS.gradientNormImbalanceMax * 100)}%
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-green-200">
                  <CardContent className="p-3">
                    <div className="text-sm font-medium">Feature Embedding Overlap</div>
                    <div className="text-xs text-muted-foreground mt-1">
                      Min overlap in learned representations
                    </div>
                    <div className="text-lg font-bold text-green-600 mt-1">
                      ≥ {(MONITORING_THRESHOLDS.featureEmbeddingOverlapMin * 100)}%
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-purple-200">
                  <CardContent className="p-3">
                    <div className="text-sm font-medium">Activation Drift</div>
                    <div className="text-xs text-muted-foreground mt-1">
                      Max activation pattern drift
                    </div>
                    <div className="text-lg font-bold text-purple-600 mt-1">
                      ≤ {(MONITORING_THRESHOLDS.activationDriftMax * 100)}%
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-blue-200 md:col-span-2">
                  <CardContent className="p-3">
                    <div className="text-sm font-medium">Saliency Consistency</div>
                    <div className="text-xs text-muted-foreground mt-1">
                      Min consistency in model attention patterns (interpretability)
                    </div>
                    <div className="text-lg font-bold text-blue-600 mt-1">
                      ≥ {(MONITORING_THRESHOLDS.saliencyConsistencyMin * 100)}%
                    </div>
                  </CardContent>
                </Card>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Red Lines Tab */}
        <TabsContent value="redlines" className="space-y-4">
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>EXPLICIT RED LINES — DO NOT CROSS</AlertTitle>
            <AlertDescription className="mt-2">
              These rules are FORBIDDEN with HARD_BLOCK enforcement. Violations trigger immediate training halt.
            </AlertDescription>
          </Alert>

          <Card>
            <CardContent className="p-4">
              <div className="space-y-3">
                {Object.entries(EXPLICIT_RED_LINES).map(([key, redLine]) => (
                  <div 
                    key={key}
                    className="flex items-start gap-3 p-3 bg-red-50 border border-red-200 rounded-lg"
                  >
                    <XCircle className="h-5 w-5 text-red-600 mt-0.5 flex-shrink-0" />
                    <div>
                      <div className="font-medium text-red-900">{redLine.rule}</div>
                      <div className="text-xs text-red-700 mt-0.5">
                        Status: {redLine.status} | Enforcement: {redLine.enforcement}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Label Handling Rules */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Label Handling Rules</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5" />
                  <div>
                    <span className="font-medium">Ground Truth Labels:</span>
                    <span className="text-sm text-muted-foreground ml-1">
                      Must originate from real data. Interpolation FORBIDDEN.
                    </span>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5" />
                  <div>
                    <span className="font-medium">Confidence Labels:</span>
                    <span className="text-sm text-muted-foreground ml-1">
                      Must not inflate confidence. Used to regularize uncertainty.
                    </span>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Info className="h-4 w-4 text-blue-500 mt-0.5" />
                  <div>
                    <span className="font-medium">Soft Labels:</span>
                    <span className="text-sm text-muted-foreground ml-1">
                      Max confidence from synthetic: 85%
                    </span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default SyntheticMLTrainingSpecPanel;
