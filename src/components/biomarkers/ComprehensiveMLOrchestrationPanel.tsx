/**
 * Comprehensive ML Orchestration Panel
 * Combines HRV ML Training, FDA Validation, Accuracy Calibration, RAI Fine-Tuning, and LLM Interpretation
 * Access restricted to: asubramanian@forecura.ai and asubramanian@trustr.ai
 */

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Brain, 
  Zap, 
  Activity, 
  CheckCircle2, 
  Settings, 
  TrendingUp,
  Database,
  Shield,
  AlertCircle
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { useMLAccess } from '@/hooks/useMLAccess';
import { 
  ComprehensiveMLOrchestrator, 
  ComprehensiveTrainingData,
  OrchestrationSession 
} from '@/services/comprehensiveMLOrchestrator';

const ComprehensiveMLOrchestrationPanel: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { hasMLAccess, loading: accessLoading } = useMLAccess();
  
  const [trainingData, setTrainingData] = useState<ComprehensiveTrainingData | null>(null);
  const [currentSession, setCurrentSession] = useState<OrchestrationSession | null>(null);
  const [isTraining, setIsTraining] = useState(false);
  const [trainingProgress, setTrainingProgress] = useState(0);
  const [trainingMessage, setTrainingMessage] = useState('');
  const [enabledSources, setEnabledSources] = useState<string[]>([
    'HRV ML Training',
    'FDA Validation',
    'Accuracy Calibration',
    'ML Training',
    'RAI Fine-Tuning',
    'LLM Interpretation'
  ]);

  useEffect(() => {
    if (hasMLAccess && user?.id) {
      loadTrainingData();
    }
  }, [hasMLAccess, user]);

  const loadTrainingData = async () => {
    if (!user?.id) return;

    try {
      const data = await ComprehensiveMLOrchestrator.aggregateTrainingData(user.id);
      setTrainingData(data);
    } catch (error) {
      console.error('Failed to load training data:', error);
      toast({
        title: "Error",
        description: "Failed to load training data",
        variant: "destructive"
      });
    }
  };

  const startIntegratedTraining = async () => {
    if (!user?.id || !trainingData) return;

    setIsTraining(true);
    setTrainingProgress(0);
    
    try {
      // Create orchestration session
      const session = await ComprehensiveMLOrchestrator.createOrchestrationSession(
        user.id,
        `Comprehensive ML Training ${new Date().toISOString()}`,
        enabledSources
      );
      setCurrentSession(session);

      // Run integrated training
      await ComprehensiveMLOrchestrator.runIntegratedTraining(
        session.id || '',
        trainingData,
        (progress, message) => {
          setTrainingProgress(progress);
          setTrainingMessage(message);
        }
      );

      toast({
        title: "Training Complete",
        description: "Comprehensive ML training completed successfully. Live scans will now use enhanced models.",
      });
    } catch (error) {
      console.error('Training failed:', error);
      toast({
        title: "Training Failed",
        description: "Failed to complete integrated training",
        variant: "destructive"
      });
    } finally {
      setIsTraining(false);
    }
  };

  const toggleSource = (source: string) => {
    setEnabledSources(prev =>
      prev.includes(source)
        ? prev.filter(s => s !== source)
        : [...prev, source]
    );
  };

  if (accessLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Checking access permissions...</p>
        </div>
      </div>
    );
  }

  if (!hasMLAccess) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium mb-2">Access Restricted</h3>
          <p className="text-gray-500">
            This comprehensive ML orchestration module is restricted to authorized super users only.
          </p>
        </CardContent>
      </Card>
    );
  }

  if (!trainingData) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4" />
          <p>Loading training data...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-6 w-6 text-blue-500" />
            Comprehensive ML Orchestration
          </CardTitle>
          <CardDescription>
            Integrated training system combining HRV ML, FDA Validation, Accuracy Calibration, RAI Fine-Tuning, and LLM Interpretation
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            <Badge variant="outline" className="flex items-center gap-1">
              <Activity className="h-3 w-3" />
              Live Scan Enhancement
            </Badge>
            <Badge variant="outline" className="flex items-center gap-1">
              <Shield className="h-3 w-3" />
              FDA Compliant
            </Badge>
            <Badge variant="outline" className="flex items-center gap-1">
              <TrendingUp className="h-3 w-3" />
              95%+ Accuracy Target
            </Badge>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="orchestration" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="orchestration">
            <Settings className="h-4 w-4 mr-2" />
            Orchestration
          </TabsTrigger>
          <TabsTrigger value="status">
            <Database className="h-4 w-4 mr-2" />
            Data Status
          </TabsTrigger>
          <TabsTrigger value="training">
            <Zap className="h-4 w-4 mr-2" />
            Training
          </TabsTrigger>
        </TabsList>

        <TabsContent value="orchestration" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Training Source Selection</CardTitle>
              <CardDescription>
                Select which training data sources to include in the integrated model
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {[
                { id: 'HRV ML Training', icon: Activity, color: 'text-red-500' },
                { id: 'FDA Validation', icon: CheckCircle2, color: 'text-green-500' },
                { id: 'Accuracy Calibration', icon: TrendingUp, color: 'text-blue-500' },
                { id: 'ML Training', icon: Brain, color: 'text-purple-500' },
                { id: 'RAI Fine-Tuning', icon: Shield, color: 'text-orange-500' },
                { id: 'LLM Interpretation', icon: Zap, color: 'text-yellow-500' },
              ].map(source => {
                const Icon = source.icon;
                const isEnabled = enabledSources.includes(source.id);
                
                return (
                  <div
                    key={source.id}
                    className={`flex items-center justify-between p-4 border rounded-lg cursor-pointer transition-colors ${
                      isEnabled ? 'border-primary bg-primary/5' : 'border-gray-200'
                    }`}
                    onClick={() => toggleSource(source.id)}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`h-5 w-5 ${source.color}`} />
                      <span className="font-medium">{source.id}</span>
                    </div>
                    <Badge variant={isEnabled ? 'default' : 'outline'}>
                      {isEnabled ? 'Enabled' : 'Disabled'}
                    </Badge>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="status" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Training Data Status</CardTitle>
              <CardDescription>
                Overview of available training data from each source
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 border rounded-lg">
                  <h4 className="font-medium mb-2 flex items-center gap-2">
                    <Activity className="h-4 w-4 text-red-500" />
                    HRV ML Training
                  </h4>
                  <p className="text-sm text-gray-600">
                    Sessions: {trainingData?.hrvTrainingData.sessions.length || 0}
                  </p>
                  <p className="text-sm text-gray-600">
                    Synthetic Data Points: {trainingData?.hrvTrainingData.syntheticData.length || 0}
                  </p>
                </div>

                <div className="p-4 border rounded-lg">
                  <h4 className="font-medium mb-2 flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-green-500" />
                    FDA Validation
                  </h4>
                  <p className="text-sm text-gray-600">
                    Validation Reports: {Object.keys(trainingData?.fdaValidationData.validationReports || {}).length}
                  </p>
                  <p className="text-sm text-gray-600">
                    Compliance Score: {(trainingData?.fdaValidationData.complianceMetrics?.specificity || 0) * 100}%
                  </p>
                </div>

                <div className="p-4 border rounded-lg">
                  <h4 className="font-medium mb-2 flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-blue-500" />
                    Accuracy Calibration
                  </h4>
                  <p className="text-sm text-gray-600">
                    Calibration Points: {trainingData?.accuracyCalibrationData.calibrationPoints.length || 0}
                  </p>
                </div>

                <div className="p-4 border rounded-lg">
                  <h4 className="font-medium mb-2 flex items-center gap-2">
                    <Brain className="h-4 w-4 text-purple-500" />
                    ML Training
                  </h4>
                  <p className="text-sm text-gray-600">
                    Training Metrics: {trainingData?.mlTrainingMetrics.trainingProgress.length || 0}
                  </p>
                  <p className="text-sm text-gray-600">
                    Model Accuracy: {(trainingData?.mlTrainingMetrics.modelAccuracy?.overall_accuracy || 0) * 100}%
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="training" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Integrated Training</CardTitle>
              <CardDescription>
                Run comprehensive training to enhance live scan results
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {isTraining ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">{trainingMessage}</span>
                    <span className="text-sm text-gray-600">{Math.round(trainingProgress)}%</span>
                  </div>
                  <Progress value={trainingProgress} />
                  <p className="text-sm text-gray-600 text-center">
                    Training in progress... This may take a few minutes.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                    <p className="text-sm text-blue-800">
                      <strong>Ready to train:</strong> {enabledSources.length} data sources selected. 
                      Training will enhance live scan accuracy and confidence.
                    </p>
                  </div>
                  <Button
                    onClick={startIntegratedTraining}
                    disabled={!trainingData || enabledSources.length === 0}
                    className="w-full"
                  >
                    <Zap className="h-4 w-4 mr-2" />
                    Start Integrated Training
                  </Button>
                </div>
              )}

              {currentSession && !isTraining && (
                <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                  <p className="text-sm text-green-800">
                    <CheckCircle2 className="h-4 w-4 inline mr-2" />
                    Training completed successfully. Enhanced models are now active for live scans.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default ComprehensiveMLOrchestrationPanel;
