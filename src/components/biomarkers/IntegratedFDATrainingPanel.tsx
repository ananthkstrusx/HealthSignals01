import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { 
  Brain, 
  Database, 
  TrendingUp, 
  CheckCircle2, 
  Clock, 
  Users, 
  Globe, 
  BarChart3,
  Zap,
  FileText
} from 'lucide-react';
import { fdaIntegratedTrainingService, TrainingProgress, IntegratedTrainingSession } from '@/services/fdaIntegratedTrainingService';
import { toast } from 'sonner';
import { AITrainingMonitor } from '@/components/ai-training/AITrainingMonitor';
import { useAuth } from '@/contexts/auth/AuthProvider';
import { useSecurePermissions } from '@/hooks/useSecurePermissions';

const IntegratedFDATrainingPanel: React.FC = () => {
  const { user } = useAuth();
  const { hasRole } = useSecurePermissions(user?.id);
  const [currentSession, setCurrentSession] = useState<IntegratedTrainingSession | null>(null);
  const [progress, setProgress] = useState<TrainingProgress | null>(null);
  const [isTraining, setIsTraining] = useState(false);
  const [trainingStats, setTrainingStats] = useState<any>(null);

  const startIntegratedTraining = async () => {
    setIsTraining(true);
    
    try {
      const sessionId = await fdaIntegratedTrainingService.startIntegratedTraining(
        ['bloodPressure', 'hba1c', 'hemoglobin', 'cholesterol'],
        'FDA Integrated ML Training - 25K Points',
        25000
      );

      // Subscribe to progress updates
      fdaIntegratedTrainingService.subscribeToProgress(sessionId, (progressUpdate) => {
        setProgress(progressUpdate);
        
        // Update session data
        const session = fdaIntegratedTrainingService.getSession(sessionId);
        if (session) {
          setCurrentSession(session);
          
          // Get training statistics if completed
          if (progressUpdate.phase === 'completed') {
            const stats = fdaIntegratedTrainingService.getTrainingStatistics(sessionId);
            setTrainingStats(stats);
            setIsTraining(false);
          }
        }
      });

      toast.success('Integrated FDA training started!');
    } catch (error) {
      console.error('Failed to start integrated training:', error);
      toast.error('Failed to start training');
      setIsTraining(false);
    }
  };

  const getPhaseDisplay = (phase: string) => {
    switch (phase) {
      case 'data_generation':
        return { label: 'Data Generation', icon: Database, color: 'text-blue-600' };
      case 'validation':
        return { label: 'FDA Validation', icon: CheckCircle2, color: 'text-green-600' };
      case 'fine_tuning':
        return { label: 'Model Fine-Tuning', icon: Brain, color: 'text-purple-600' };
      case 'completed':
        return { label: 'Completed', icon: CheckCircle2, color: 'text-green-600' };
      default:
        return { label: 'Unknown', icon: Clock, color: 'text-gray-600' };
    }
  };

  const formatNumber = (num: number) => {
    return num.toLocaleString();
  };

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <Card className="border-purple-200 bg-gradient-to-r from-purple-50 to-indigo-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-purple-900">
            <Zap className="h-6 w-6" />
            Integrated FDA ML Training Pipeline
          </CardTitle>
          <p className="text-sm text-purple-700">
            Generate 20,000+ synthetic data points across demographics, validate FDA compliance, and fine-tune models
          </p>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <Button 
              onClick={startIntegratedTraining}
              disabled={isTraining}
              className="flex items-center gap-2"
              size="lg"
            >
              {isTraining ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                  Training in Progress...
                </>
              ) : (
                <>
                  <TrendingUp className="h-4 w-4" />
                  Start Integrated Training (25K+ Points)
                </>
              )}
            </Button>
            
            {currentSession && (
              <div className="flex gap-2">
                <Badge variant="outline" className="text-purple-700 border-purple-300">
                  <Database className="w-3 h-3 mr-1" />
                  {formatNumber(currentSession.totalDataPoints)} Target Points
                </Badge>
                <Badge variant="outline" className="text-blue-700 border-blue-300">
                  <Brain className="w-3 h-3 mr-1" />
                  {currentSession.biomarkerTypes.length} Biomarkers
                </Badge>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Progress Display */}
      {progress && currentSession && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {React.createElement(getPhaseDisplay(progress.phase).icon, {
                className: `h-5 w-5 ${getPhaseDisplay(progress.phase).color}`
              })}
              Training Progress - {getPhaseDisplay(progress.phase).label}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>{progress.message}</span>
                <span>{progress.percentage.toFixed(1)}%</span>
              </div>
              <Progress value={progress.percentage} className="h-2" />
              {progress.currentBiomarker && (
                <p className="text-xs text-muted-foreground">
                  Processing: {progress.currentBiomarker}
                </p>
              )}
            </div>

            {progress.error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-md">
                <p className="text-sm text-red-600">{progress.error}</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Training Statistics */}
      {trainingStats && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Session Overview */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5" />
                Training Session Overview
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <p className="text-sm font-medium">Total Data Points</p>
                  <p className="text-2xl font-bold text-blue-600">
                    {formatNumber(trainingStats.sessionInfo.totalDataPoints)}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium">Biomarker Types</p>
                  <p className="text-2xl font-bold text-purple-600">
                    {trainingStats.sessionInfo.biomarkerTypes.length}
                  </p>
                </div>
              </div>

              <Separator />

              <div className="space-y-3">
                <p className="text-sm font-medium">Dataset Breakdown</p>
                {trainingStats.datasetBreakdown.map((item: any) => (
                  <div key={item.biomarker} className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span className="capitalize">{item.biomarker}</span>
                      <span>{formatNumber(item.count)} ({item.percentage.toFixed(1)}%)</span>
                    </div>
                    <Progress value={item.percentage} className="h-1" />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* FDA Compliance Overview */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5" />
                FDA Compliance Status
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {trainingStats.fdaCompliance.map((item: any) => (
                <div key={item.biomarker} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="space-y-1">
                    <p className="font-medium capitalize">{item.biomarker}</p>
                    <div className="flex items-center gap-2">
                      <Badge variant={item.compliant ? 'default' : 'destructive'}>
                        Grade {item.grade}
                      </Badge>
                      <span className="text-sm text-muted-foreground">
                        {item.complianceScore.toFixed(1)}% compliant
                      </span>
                    </div>
                  </div>
                  {item.compliant ? (
                    <CheckCircle2 className="h-5 w-5 text-green-600" />
                  ) : (
                    <Clock className="h-5 w-5 text-yellow-600" />
                  )}
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Demographic Distribution */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Demographic Coverage
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <div>
                  <p className="text-sm font-medium mb-2">Ethnicities</p>
                  <div className="grid grid-cols-2 gap-1 text-xs">
                    {Object.entries(trainingStats.demographicCoverage.ethnicities).map(([ethnicity, count]) => (
                      <div key={ethnicity} className="flex justify-between">
                        <span>{ethnicity}</span>
                        <span>{formatNumber(count as number)}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <Separator />

                <div>
                  <p className="text-sm font-medium mb-2">Regions</p>
                  <div className="grid grid-cols-2 gap-1 text-xs">
                    {Object.entries(trainingStats.demographicCoverage.regions).map(([region, count]) => (
                      <div key={region} className="flex justify-between">
                        <span>{region}</span>
                        <span>{formatNumber(count as number)}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <Separator />

                <div>
                  <p className="text-sm font-medium mb-2">Age Groups</p>
                  <div className="grid grid-cols-2 gap-1 text-xs">
                    {Object.entries(trainingStats.demographicCoverage.ageGroups).map(([age, count]) => (
                      <div key={age} className="flex justify-between">
                        <span>{age}</span>
                        <span>{formatNumber(count as number)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Chronic Conditions Coverage */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Chronic Conditions Coverage
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {Object.entries(trainingStats.demographicCoverage.chronicConditions).map(([condition, count]) => (
                  <div key={condition} className="flex justify-between items-center text-sm">
                    <span>{condition}</span>
                    <Badge variant="outline">
                      {formatNumber(count as number)} patients
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* AI Training Monitor - Super Users Only */}
      {hasRole('super_user') && <AITrainingMonitor />}

      {/* Information Card */}
      {!currentSession && (
        <Card className="border-gray-200">
          <CardContent className="pt-6">
            <div className="text-center space-y-3">
              <div className="flex justify-center gap-4 text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Database className="h-4 w-4" />
                  <span className="text-sm">25,000+ Data Points</span>
                </div>
                <div className="flex items-center gap-2">
                  <Globe className="h-4 w-4" />
                  <span className="text-sm">Multi-Ethnic Coverage</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4" />
                  <span className="text-sm">FDA Compliant</span>
                </div>
              </div>
              <p className="text-sm text-muted-foreground max-w-md mx-auto">
                Generate comprehensive synthetic datasets across ethnicities, regions, age groups, 
                and chronic conditions for FDA-compliant ML model fine-tuning.
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default IntegratedFDATrainingPanel;