import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
  Play, 
  Square, 
  Download, 
  Settings, 
  TrendingUp, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle,
  Brain,
  Target,
  Activity
} from 'lucide-react';
import { fdaSyntheticDataGenerator } from '@/services/fdaSyntheticDataGenerator';
import { fdaModelFineTuner, ModelFineTuningConfig, FineTuningSession } from '@/services/fdaModelFineTuner';
import { toast } from 'sonner';

const FDAModelFineTuningPanel: React.FC = () => {
  const [selectedBiomarker, setSelectedBiomarker] = useState<string>('bloodPressure');
  const [isTraining, setIsTraining] = useState(false);
  const [currentSession, setCurrentSession] = useState<FineTuningSession | null>(null);
  const [config, setConfig] = useState<ModelFineTuningConfig | null>(null);
  const [sessions, setSessions] = useState<FineTuningSession[]>([]);

  useEffect(() => {
    // Load default config when biomarker changes
    const defaultConfig = fdaModelFineTuner.getDefaultConfig(selectedBiomarker);
    setConfig(defaultConfig);
  }, [selectedBiomarker]);

  useEffect(() => {
    // Polling for training progress
    let interval: NodeJS.Timeout;
    
    if (isTraining && currentSession) {
      interval = setInterval(() => {
        const updatedSession = fdaModelFineTuner.getSession(currentSession.id);
        if (updatedSession) {
          setCurrentSession(updatedSession);
          if (updatedSession.status === 'completed' || updatedSession.status === 'failed') {
            setIsTraining(false);
            setSessions(fdaModelFineTuner.getAllSessions());
            
            if (updatedSession.status === 'completed') {
              const finalCompliance = updatedSession.finalMetrics?.fdaCompliance.overallCompliant;
              toast.success(
                finalCompliance 
                  ? `🎉 FDA Compliance Achieved! Model ready for deployment.`
                  : `Training completed. Compliance: ${updatedSession.finalMetrics?.fdaCompliance.complianceScore}%`
              );
            }
          }
        }
      }, 1000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isTraining, currentSession]);

  const handleStartTraining = async () => {
    if (!config) return;
    
    setIsTraining(true);
    try {
      toast.info('Generating FDA-compliant training dataset...');
      
      // Generate training data
      const datasets = fdaSyntheticDataGenerator.generateComprehensiveDataset();
      const trainingData = datasets[selectedBiomarker];
      
      toast.info('Starting model fine-tuning for FDA compliance...');
      
      // Start fine-tuning
      const sessionId = await fdaModelFineTuner.startFineTuning(
        selectedBiomarker,
        trainingData,
        config
      );
      
      const session = fdaModelFineTuner.getSession(sessionId);
      setCurrentSession(session || null);
      
      toast.success('Fine-tuning started successfully!');
    } catch (error) {
      console.error('Fine-tuning failed:', error);
      toast.error('Failed to start fine-tuning');
      setIsTraining(false);
    }
  };

  const handleStopTraining = async () => {
    if (currentSession) {
      const success = await fdaModelFineTuner.stopTraining(currentSession.id);
      if (success) {
        setIsTraining(false);
        toast.info('Training stopped');
      }
    }
  };

  const handleExportModel = () => {
    if (!currentSession) return;
    
    const result = fdaModelFineTuner.exportModel(currentSession.id);
    if (result.success && result.modelData) {
      const blob = new Blob([JSON.stringify(result.modelData, null, 2)], { 
        type: 'application/json' 
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `fda_compliant_${selectedBiomarker}_model_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      toast.success('FDA-compliant model exported successfully!');
    } else {
      toast.error(result.error || 'Export failed');
    }
  };

  const updateConfig = (field: string, value: any) => {
    if (!config) return;
    
    setConfig(prev => ({
      ...prev!,
      [field]: value
    }));
  };

  const updateTargetMetric = (metric: string, value: number) => {
    if (!config) return;
    
    setConfig(prev => ({
      ...prev!,
      targetMetrics: {
        ...prev!.targetMetrics,
        [metric]: value
      }
    }));
  };

  const getComplianceIcon = (compliant: boolean) => {
    return compliant ? (
      <CheckCircle2 className="h-4 w-4 text-green-600" />
    ) : (
      <XCircle className="h-4 w-4 text-red-600" />
    );
  };

  const getBiomarkerName = (type: string) => {
    const names = {
      bloodPressure: 'Blood Pressure',
      hba1c: 'HbA1c',
      hemoglobin: 'Hemoglobin',
      cholesterol: 'Total Cholesterol'
    };
    return names[type as keyof typeof names] || type;
  };

  return (
    <div className="space-y-6">
      <Card className="border-green-200 bg-gradient-to-r from-green-50 to-emerald-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-green-900">
            <Target className="h-6 w-6" />
            FDA Model Fine-Tuning System
          </CardTitle>
          <p className="text-sm text-green-700">
            Fine-tune biomarker estimation models to meet FDA performance standards using synthetic validation data
          </p>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4 items-center">
            <div className="space-y-2">
              <Label htmlFor="biomarker-select">Target Biomarker</Label>
              <Select value={selectedBiomarker} onValueChange={setSelectedBiomarker}>
                <SelectTrigger className="w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="bloodPressure">Blood Pressure</SelectItem>
                  <SelectItem value="hba1c">HbA1c</SelectItem>
                  <SelectItem value="hemoglobin">Hemoglobin</SelectItem>
                  <SelectItem value="cholesterol">Total Cholesterol</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex gap-2">
              <Button 
                onClick={handleStartTraining}
                disabled={isTraining || !config}
                className="flex items-center gap-2"
              >
                {isTraining ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                    Training...
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" />
                    Start Fine-Tuning
                  </>
                )}
              </Button>

              {isTraining && (
                <Button 
                  variant="outline" 
                  onClick={handleStopTraining}
                  className="flex items-center gap-2"
                >
                  <Square className="h-4 w-4" />
                  Stop
                </Button>
              )}

              {currentSession?.status === 'completed' && (
                <Button 
                  variant="outline" 
                  onClick={handleExportModel}
                  className="flex items-center gap-2"
                >
                  <Download className="h-4 w-4" />
                  Export Model
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="training" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="training">Training Progress</TabsTrigger>
          <TabsTrigger value="config">Configuration</TabsTrigger>
          <TabsTrigger value="results">Results & Export</TabsTrigger>
        </TabsList>

        <TabsContent value="training" className="space-y-6">
          {currentSession ? (
            <>
              {/* Training Overview */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      <Brain className="h-5 w-5" />
                      {getBiomarkerName(currentSession.biomarkerType)} Model Training
                    </span>
                    <Badge variant={
                      currentSession.status === 'completed' ? 'default' :
                      currentSession.status === 'training' ? 'secondary' : 'outline'
                    }>
                      {currentSession.status}
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="space-y-2">
                      <p className="text-sm font-medium">Dataset Size</p>
                      <p className="text-2xl font-bold">{currentSession.datasetSize.toLocaleString()}</p>
                    </div>
                    
                    <div className="space-y-2">
                      <p className="text-sm font-medium">Current Epoch</p>
                      <p className="text-2xl font-bold">
                        {currentSession.progress.length} / {currentSession.config.epochs}
                      </p>
                    </div>
                    
                    <div className="space-y-2">
                      <p className="text-sm font-medium">FDA Compliance</p>
                      <div className="flex items-center gap-2">
                        {currentSession.progress.length > 0 && (
                          <>
                            {getComplianceIcon(currentSession.progress[currentSession.progress.length - 1].fdaCompliance.overallCompliant)}
                            <span className="text-2xl font-bold">
                              {currentSession.progress[currentSession.progress.length - 1].fdaCompliance.complianceScore}%
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <p className="text-sm font-medium">Training Progress</p>
                      <div className="space-y-1">
                        <Progress 
                          value={(currentSession.progress.length / currentSession.config.epochs) * 100} 
                          className="h-2" 
                        />
                        <p className="text-xs text-muted-foreground">
                          {((currentSession.progress.length / currentSession.config.epochs) * 100).toFixed(1)}%
                        </p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Real-time Metrics */}
              {currentSession.progress.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Activity className="h-5 w-5" />
                      Real-time FDA Compliance Metrics
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                      {(() => {
                        const latest = currentSession.progress[currentSession.progress.length - 1];
                        const target = currentSession.config.targetMetrics;
                        
                        return [
                          {
                            label: 'Bias',
                            current: latest.metrics.bias.toFixed(3),
                            target: target.bias.toFixed(3),
                            unit: currentSession.biomarkerType === 'bloodPressure' ? 'mmHg' : 
                                  currentSession.biomarkerType === 'hba1c' ? '% HbA1c' : 
                                  currentSession.biomarkerType === 'hemoglobin' ? 'g/dL' : 'mg/dL',
                            compliant: latest.fdaCompliance.biasCompliant
                          },
                          {
                            label: 'Std Dev',
                            current: latest.metrics.stdDev.toFixed(3),
                            target: target.stdDev.toFixed(3),
                            unit: currentSession.biomarkerType === 'bloodPressure' ? 'mmHg' : 
                                  currentSession.biomarkerType === 'hba1c' ? '% HbA1c' : 
                                  currentSession.biomarkerType === 'hemoglobin' ? 'g/dL' : 'mg/dL',
                            compliant: latest.fdaCompliance.stdDevCompliant
                          },
                          {
                            label: 'Correlation',
                            current: latest.metrics.correlation.toFixed(3),
                            target: target.correlation.toFixed(3),
                            unit: 'R',
                            compliant: latest.fdaCompliance.correlationCompliant
                          },
                          {
                            label: 'Sensitivity',
                            current: latest.metrics.sensitivity.toFixed(1),
                            target: target.sensitivity.toFixed(1),
                            unit: '%',
                            compliant: latest.metrics.sensitivity >= target.sensitivity
                          },
                          {
                            label: 'Specificity',
                            current: latest.metrics.specificity.toFixed(1),
                            target: target.specificity.toFixed(1),
                            unit: '%',
                            compliant: latest.metrics.specificity >= target.specificity
                          }
                        ];
                      })().map((metric, index) => (
                        <Card key={index} className={`border ${
                          metric.compliant ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'
                        }`}>
                          <CardContent className="pt-4">
                            <div className="space-y-2">
                              <div className="flex items-center justify-between">
                                <p className="text-sm font-medium">{metric.label}</p>
                                {getComplianceIcon(metric.compliant)}
                              </div>
                              <p className="text-lg font-bold">
                                {metric.current} {metric.unit}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                Target: ≤{metric.target} {metric.unit}
                              </p>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Training Loss Chart */}
              {currentSession.progress.length > 5 && (
                <Card>
                  <CardHeader>
                    <CardTitle>Training Progress Chart</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="h-64 w-full bg-gray-50 rounded-lg flex items-center justify-center">
                      <div className="text-center">
                        <TrendingUp className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                        <p className="text-sm text-gray-500">
                          Training loss decreasing from {currentSession.progress[0].loss.toFixed(3)} to{' '}
                          {currentSession.progress[currentSession.progress.length - 1].loss.toFixed(3)}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </>
          ) : (
            <Card>
              <CardContent className="pt-6">
                <div className="text-center space-y-4">
                  <Brain className="h-12 w-12 mx-auto text-gray-400" />
                  <div>
                    <h3 className="text-lg font-semibold">No Active Training Session</h3>
                    <p className="text-sm text-muted-foreground">
                      Start fine-tuning a model to see real-time progress and FDA compliance metrics
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="config" className="space-y-6">
          {config && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings className="h-5 w-5" />
                  Fine-Tuning Configuration
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Training Parameters */}
                  <div className="space-y-4">
                    <h4 className="font-medium">Training Parameters</h4>
                    
                    <div className="space-y-2">
                      <Label htmlFor="learning-rate">Learning Rate</Label>
                      <Input
                        id="learning-rate"
                        type="number"
                        step="0.0001"
                        value={config.learningRate}
                        onChange={(e) => updateConfig('learningRate', parseFloat(e.target.value))}
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="epochs">Epochs</Label>
                      <Input
                        id="epochs"
                        type="number"
                        value={config.epochs}
                        onChange={(e) => updateConfig('epochs', parseInt(e.target.value))}
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="batch-size">Batch Size</Label>
                      <Input
                        id="batch-size"
                        type="number"
                        value={config.batchSize}
                        onChange={(e) => updateConfig('batchSize', parseInt(e.target.value))}
                      />
                    </div>
                  </div>

                  {/* FDA Target Metrics */}
                  <div className="space-y-4">
                    <h4 className="font-medium">FDA Target Metrics</h4>
                    
                    <div className="space-y-2">
                      <Label htmlFor="target-bias">Target Bias</Label>
                      <Input
                        id="target-bias"
                        type="number"
                        step="0.1"
                        value={config.targetMetrics.bias}
                        onChange={(e) => updateTargetMetric('bias', parseFloat(e.target.value))}
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="target-stddev">Target Std Dev</Label>
                      <Input
                        id="target-stddev"
                        type="number"
                        step="0.1"
                        value={config.targetMetrics.stdDev}
                        onChange={(e) => updateTargetMetric('stdDev', parseFloat(e.target.value))}
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="target-correlation">Target Correlation</Label>
                      <Input
                        id="target-correlation"
                        type="number"
                        step="0.01"
                        value={config.targetMetrics.correlation}
                        onChange={(e) => updateTargetMetric('correlation', parseFloat(e.target.value))}
                      />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="results" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Training Sessions & Results</CardTitle>
            </CardHeader>
            <CardContent>
              {sessions.length > 0 ? (
                <div className="space-y-4">
                  {sessions.slice(0, 5).map((session) => (
                    <div key={session.id} className="border rounded-lg p-4">
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="font-medium">{getBiomarkerName(session.biomarkerType)}</h4>
                          <p className="text-sm text-muted-foreground">
                            {new Date(session.startTime).toLocaleString()}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant={session.status === 'completed' ? 'default' : 'outline'}>
                            {session.status}
                          </Badge>
                          {session.finalMetrics?.fdaCompliance.overallCompliant && (
                            <Badge variant="default" className="bg-green-600">
                              FDA Compliant
                            </Badge>
                          )}
                        </div>
                      </div>
                      
                      {session.finalMetrics && (
                        <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                          <div>
                            <p className="font-medium">Final Compliance</p>
                            <p>{session.finalMetrics.fdaCompliance.complianceScore}%</p>
                          </div>
                          <div>
                            <p className="font-medium">Bias</p>
                            <p>{session.finalMetrics.metrics.bias.toFixed(3)}</p>
                          </div>
                          <div>
                            <p className="font-medium">Correlation</p>
                            <p>{session.finalMetrics.metrics.correlation.toFixed(3)}</p>
                          </div>
                          <div>
                            <p className="font-medium">Epochs</p>
                            <p>{session.progress.length}</p>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Target className="h-12 w-12 mx-auto text-gray-400 mb-4" />
                  <p className="text-muted-foreground">No training sessions yet</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default FDAModelFineTuningPanel;