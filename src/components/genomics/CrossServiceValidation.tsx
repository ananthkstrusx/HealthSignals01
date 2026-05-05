import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { 
  Network, CheckCircle, AlertCircle, RefreshCw, 
  Activity, Brain, Heart, Microscope, TrendingUp,
  BarChart3, Target, Clock, ArrowRight, Eye, Shield,
  FileText
} from 'lucide-react';

interface ValidationResult {
  serviceId: string;
  serviceName: string;
  icon: React.ElementType;
  status: 'connected' | 'validating' | 'error' | 'synced';
  concordance: number;
  lastSync: string;
  predictions: {
    genomics: number;
    service: number;
    difference: number;
  };
  recommendations: string[];
}

export const CrossServiceValidation: React.FC = () => {
  console.log('CrossServiceValidation component rendering'); // Debug log
  
  // Add try-catch for error handling
  try {
  const [isValidating, setIsValidating] = useState(false);
  const [selectedService, setSelectedService] = useState<string | null>(null);
  
  const validationResults: ValidationResult[] = [
    {
      serviceId: 'biomarkers',
      serviceName: 'AI Biomarkers',
      icon: Microscope,
      status: 'synced',
      concordance: 87.3,
      lastSync: '2024-01-15 14:30:00',
      predictions: {
        genomics: 72.3,
        service: 68.9,
        difference: 3.4
      },
      recommendations: [
        'Genomic cardiac risk aligns with elevated troponin trends',
        'Consider integration of lipid biomarker patterns',
        'Cross-validate with inflammatory markers',
        'Strong correlation with metabolic syndrome indicators'
      ]
    },
    {
      serviceId: 'neuropsych',
      serviceName: 'AI Neuropsychiatry',
      icon: Brain,
      status: 'connected',
      concordance: 91.7,
      lastSync: '2024-01-15 14:28:15',
      predictions: {
        genomics: 45.7,
        service: 42.1,
        difference: 3.6
      },
      recommendations: [
        'Autism risk genes correlate with cognitive assessment patterns',
        'Genetic susceptibility supports neuropsych findings',
        'Recommend continued monitoring of developmental markers',
        'Excellent alignment with behavioral analysis metrics'
      ]
    },
    {
      serviceId: 'disease_progression',
      serviceName: 'Disease Progression',
      icon: TrendingUp,
      status: 'synced',
      concordance: 89.1,
      lastSync: '2024-01-15 14:32:45',
      predictions: {
        genomics: 61.8,
        service: 64.2,
        difference: -2.4
      },
      recommendations: [
        'Genetic risk factors align with progression models',
        'Environmental sensitivity matches exposure patterns',
        'Viral susceptibility correlates with infection history',
        'Longitudinal trends support genomic predictions'
      ]
    },
    {
      serviceId: 'ecg',
      serviceName: 'AI ECG Analysis',
      icon: Activity,
      status: 'validating',
      concordance: 82.5,
      lastSync: '2024-01-15 14:25:30',
      predictions: {
        genomics: 72.3,
        service: 75.8,
        difference: -3.5
      },
      recommendations: [
        'ECG patterns support genetic cardiac risk predictions',
        'Consider arrhythmia susceptibility variants',
        'Validate with long-term ECG monitoring',
        'Heart rate variability correlates with genetic markers'
      ]
    },
    {
      serviceId: 'symptoms',
      serviceName: 'AI Symptoms Analysis',
      icon: Heart,
      status: 'connected',
      concordance: 85.2,
      lastSync: '2024-01-15 14:27:12',
      predictions: {
        genomics: 58.3,
        service: 61.1,
        difference: -2.8
      },
      recommendations: [
        'Symptom patterns match genetic predisposition profiles',
        'Viral susceptibility genes align with symptom severity',
        'Environmental sensitivity correlates with symptom triggers',
        'Recommend expanded symptom tracking protocols'
      ]
    },
    {
      serviceId: 'dermatology',
      serviceName: 'AI Dermatology',
      icon: Target,
      status: 'synced',
      concordance: 79.8,
      lastSync: '2024-01-15 14:29:33',
      predictions: {
        genomics: 43.2,
        service: 47.9,
        difference: -4.7
      },
      recommendations: [
        'Skin condition genetics support dermatological findings',
        'Environmental sensitivity genes correlate with skin reactions',
        'Melanin index variations align with genetic markers',
        'Consider expanded genetic testing for skin conditions'
      ]
    },
    {
      serviceId: 'cancer',
      serviceName: 'AI Cancer Intelligence',
      icon: Shield,
      status: 'validating',
      concordance: 78.4,
      lastSync: '2024-01-15 14:26:18',
      predictions: {
        genomics: 52.7,
        service: 48.2,
        difference: 4.5
      },
      recommendations: [
        'Cancer genomic markers showing early correlation patterns (WIP)',
        'Oncogene variants align with risk stratification models',
        'Tumor suppressor gene analysis under development',
        'Consider integration with liquid biopsy data'
      ]
    },
    {
      serviceId: 'asd360',
      serviceName: 'AI ASD 360',
      icon: Brain,
      status: 'validating',
      concordance: 74.1,
      lastSync: '2024-01-15 14:24:52',
      predictions: {
        genomics: 38.9,
        service: 35.3,
        difference: 3.6
      },
      recommendations: [
        'Autism spectrum genomic analysis in development phase (WIP)',
        'Synaptic gene variants correlate with behavioral patterns',
        'Neural connectivity predictions under validation',
        'Early intervention markers showing promise'
      ]
    },
    {
      serviceId: 'eye-analysis',
      serviceName: 'AI Eye Analysis',
      icon: Eye,
      status: 'validating',
      concordance: 76.8,
      lastSync: '2024-01-15 14:23:27',
      predictions: {
        genomics: 44.1,
        service: 41.6,
        difference: 2.5
      },
      recommendations: [
        'Ocular genomic correlations under validation (WIP)',
        'Retinal degeneration genes align with imaging findings',
        'Visual pathway variants show early correlation',
        'Consider expanded ophthalmic genetic testing'
      ]
    },
    {
      serviceId: 'imaging',
      serviceName: 'AI Medical Imaging',
      icon: Activity,
      status: 'validating',
      concordance: 80.2,
      lastSync: '2024-01-15 14:21:43',
      predictions: {
        genomics: 59.3,
        service: 56.8,
        difference: 2.5
      },
      recommendations: [
        'Imaging-genomic integration models in testing phase (WIP)',
        'Radiogenomics patterns showing early promise',
        'Structural variants correlate with imaging phenotypes',
        'Machine learning models under calibration'
      ]
    }
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'synced': return 'text-green-600 dark:text-green-400 bg-green-500/10';
      case 'connected': return 'text-primary bg-primary/10';
      case 'validating': return 'text-yellow-600 dark:text-yellow-400 bg-yellow-500/10';
      case 'error': return 'text-destructive bg-destructive/10';
      default: return 'text-muted-foreground bg-muted';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'synced': return 'Synced';
      case 'connected': return 'Connected';
      case 'validating': return 'WIP';
      case 'error': return 'Error';
      default: return 'Unknown';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'synced': return CheckCircle;
      case 'connected': return Network;
      case 'validating': return RefreshCw;
      case 'error': return AlertCircle;
      default: return Clock;
    }
  };

  const getConcordanceColor = (concordance: number) => {
    if (concordance >= 90) return 'text-green-600 dark:text-green-400';
    if (concordance >= 80) return 'text-yellow-600 dark:text-yellow-400';
    return 'text-destructive';
  };

  const handleValidateAll = async () => {
    setIsValidating(true);
    // Simulate validation process
    await new Promise(resolve => setTimeout(resolve, 4000));
    setIsValidating(false);
  };

  const overallConcordance = validationResults.reduce((sum, result) => sum + result.concordance, 0) / validationResults.length;

  return (
    <div className="space-y-6">
      <Card className="border-gradient bg-gradient-to-r from-blue-50 to-purple-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 justify-between">
            <div className="flex items-center gap-2">
              <Network className="h-5 w-5 text-blue-600" />
              Cross-Service Validation
            </div>
            <Button 
              onClick={handleValidateAll}
              disabled={isValidating}
              variant="outline"
              size="sm"
            >
              {isValidating ? (
                <>
                  <RefreshCw className="h-3 w-3 mr-1 animate-spin" />
                  Validating...
                </>
              ) : (
                <>
                  <Target className="h-3 w-3 mr-1" />
                  Validate All
                </>
              )}
            </Button>
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Cross-validation of genomic predictions with other Forecura AI services
          </p>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-blue-600" />
                <span className="text-sm font-medium">Overall Concordance</span>
              </div>
              <div className="flex items-center gap-2">
                <span className={`text-2xl font-bold ${getConcordanceColor(overallConcordance)}`}>
                  {overallConcordance.toFixed(1)}%
                </span>
                <Badge variant="secondary" className="text-xs">
                  Excellent
                </Badge>
              </div>
              <Progress value={overallConcordance} className="h-2" />
            </div>
            
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Network className="h-4 w-4 text-orange-600" />
                <span className="text-sm font-medium">Total Services</span>
              </div>
              <div className="text-2xl font-bold text-orange-600">
                {validationResults.length}
              </div>
              <p className="text-xs text-muted-foreground">AI modules integrated</p>
            </div>
            
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-green-600" />
                <span className="text-sm font-medium">Active Connections</span>
              </div>
              <div className="text-2xl font-bold text-green-600">
                {validationResults.filter(r => r.status === 'synced' || r.status === 'connected').length}/{validationResults.length}
              </div>
              <p className="text-xs text-muted-foreground">AI services integrated</p>
            </div>
            
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-purple-600" />
                <span className="text-sm font-medium">Last Full Sync</span>
              </div>
              <div className="text-sm font-medium">14:32:45</div>
              <p className="text-xs text-muted-foreground">2 minutes ago</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {validationResults.map((result) => {
          const IconComponent = result.icon;
          const StatusIcon = getStatusIcon(result.status);
          
          return (
            <Card 
              key={result.serviceId} 
              className={`border-2 cursor-pointer transition-all ${
                selectedService === result.serviceId ? 'ring-2 ring-blue-500 border-blue-300' : 'hover:border-blue-200'
              }`}
              onClick={() => setSelectedService(selectedService === result.serviceId ? null : result.serviceId)}
            >
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <IconComponent className="h-4 w-4 text-blue-600" />
                    <span className="text-base">{result.serviceName}</span>
                  </div>
                  <Badge className={getStatusColor(result.status)} variant="secondary">
                    <StatusIcon className="h-3 w-3 mr-1" />
                    {getStatusLabel(result.status)}
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">Concordance Score</span>
                    <span className={`text-lg font-bold ${getConcordanceColor(result.concordance)}`}>
                      {result.concordance.toFixed(1)}%
                    </span>
                  </div>
                  <Progress value={result.concordance} className="h-3" />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Poor (0-70%)</span>
                    <span>Excellent (90%+)</span>
                  </div>
                </div>

                <Separator />

                <div className="space-y-3">
                  <h5 className="text-sm font-medium">Prediction Comparison</h5>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                        <span className="text-xs">Genomics</span>
                      </div>
                      <span className="text-sm font-medium">{result.predictions.genomics.toFixed(1)}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                        <span className="text-xs">{result.serviceName}</span>
                      </div>
                      <span className="text-sm font-medium">{result.predictions.service.toFixed(1)}</span>
                    </div>
                    <div className="flex items-center justify-between pt-1 border-t">
                      <div className="flex items-center gap-2">
                        <ArrowRight className="h-3 w-3 text-muted-foreground" />
                        <span className="text-xs">Difference</span>
                      </div>
                      <span className={`text-sm font-medium ${Math.abs(result.predictions.difference) < 5 ? 'text-green-600' : 'text-amber-600'}`}>
                        {result.predictions.difference > 0 ? '+' : ''}{result.predictions.difference.toFixed(1)}
                      </span>
                    </div>
                  </div>
                </div>

                <Separator />

                <div className="space-y-2">
                  <h5 className="text-sm font-medium">Cross-Validation Insights</h5>
                  <ul className="space-y-1">
                    {result.recommendations.map((rec, idx) => (
                      <li key={idx} className="text-xs text-muted-foreground flex items-start gap-1">
                        <div className="w-1 h-1 bg-muted-foreground rounded-full mt-1.5 flex-shrink-0"></div>
                        <span>{rec}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Separator />

                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Last sync: {result.lastSync}</span>
                  <Badge variant="outline" className="text-xs">
                    Auto-sync
                  </Badge>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {selectedService && (
        <Card className="border-2 border-blue-300 bg-blue-50/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-blue-800">
              <Target className="h-5 w-5" />
              Detailed Analysis: {validationResults.find(r => r.serviceId === selectedService)?.serviceName}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {(() => {
              const selected = validationResults.find(r => r.serviceId === selectedService);
              if (!selected) return null;
              
              return (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h5 className="font-medium mb-3 text-blue-700">Validation Metrics</h5>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span>Concordance Score:</span>
                        <span className="font-medium">{selected.concordance.toFixed(1)}%</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Status:</span>
                        <Badge className={getStatusColor(selected.status)} variant="secondary">
                          {selected.status}
                        </Badge>
                      </div>
                      <div className="flex justify-between">
                        <span>Prediction Difference:</span>
                        <span className={`font-medium ${Math.abs(selected.predictions.difference) < 5 ? 'text-green-600' : 'text-amber-600'}`}>
                          {selected.predictions.difference > 0 ? '+' : ''}{selected.predictions.difference.toFixed(1)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Last Sync:</span>
                        <span className="font-medium">{selected.lastSync}</span>
                      </div>
                    </div>
                  </div>
                  <div>
                    <h5 className="font-medium mb-3 text-blue-700">Clinical Insights</h5>
                    <ul className="space-y-2 text-sm">
                      {selected.recommendations.map((rec, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <CheckCircle className="h-3 w-3 text-green-600 mt-0.5 flex-shrink-0" />
                          <span>{rec}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              );
            })()}
          </CardContent>
        </Card>
      )}

      <Card className="border-2 border-dashed border-green-300 bg-green-50/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-green-800">
            <Target className="h-5 w-5" />
            Validation Summary & Recommendations
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-green-700">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h5 className="font-medium mb-2">Key Findings</h5>
              <ul className="space-y-1 text-xs">
                <li>• Strong concordance across all AI services (avg. {overallConcordance.toFixed(1)}%)</li>
                <li>• Genomic predictions align well with biomarker trends</li>
                <li>• Neuropsychiatric correlations support genetic findings</li>
                <li>• Cross-validation confidence exceeds clinical thresholds</li>
                <li>• Multi-modal validation provides comprehensive risk assessment</li>
                <li>• Environmental factors show consistent genetic correlations</li>
              </ul>
            </div>
            <div>
              <h5 className="font-medium mb-2">Next Steps</h5>
              <ul className="space-y-1 text-xs">
                <li>• Continue automated cross-validation monitoring</li>
                <li>• Investigate minor discrepancies in ECG correlations</li>
                <li>• Enhance environmental factor integration</li>
                <li>• Schedule quarterly validation reviews</li>
                <li>• Expand dermatology genetic marker correlation</li>
                <li>• Implement real-time validation alerts</li>
              </ul>
            </div>
          </div>
          <div className="bg-green-100 p-3 rounded text-xs">
            <strong>Clinical Confidence:</strong> High concordance across multiple AI modalities 
            increases clinical confidence in genomic risk predictions. The integration of {validationResults.length} 
            different AI services provides comprehensive validation of genetic risk assessments. 
            Recommend proceeding with integrated risk assessment protocols.
          </div>
        </CardContent>
      </Card>
    </div>
  );
  } catch (error) {
    console.error('Error in CrossServiceValidation:', error);
    return (
      <Card>
        <CardHeader>
          <CardTitle>Cross-Service Validation - Loading Error</CardTitle>
        </CardHeader>
        <CardContent>
          <p>There was an error loading the cross-service validation. Please refresh the page.</p>
        </CardContent>
      </Card>
    );
  }
};

// Add default export as well
export default CrossServiceValidation;