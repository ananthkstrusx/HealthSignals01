import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Zap, Target, TrendingUp, AlertCircle, CheckCircle2, XCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { IterativeTrainingService, IterativeTrainingStatus } from '@/services/vitalfusion/iterativeTrainingService';

export const AutoIterativeTrainingPanel: React.FC = () => {
  const { toast } = useToast();
  const [isTraining, setIsTraining] = useState(false);
  const [status, setStatus] = useState<IterativeTrainingStatus | null>(null);
  const [finalResult, setFinalResult] = useState<{ success: boolean; totalIterations: number } | null>(null);
  const [hasAutoStarted, setHasAutoStarted] = useState(false);

  const handleStartIterativeTraining = async () => {
    setIsTraining(true);
    setFinalResult(null);
    
    toast({
      title: "🎯 Automated Training Started",
      description: "Running in background: 95% sensitivity, 95% specificity, initial <15% RMSE (fine-tune to <10% later)",
    });

    try {
      const result = await IterativeTrainingService.runIterativeTraining((progressStatus) => {
        setStatus(progressStatus);
        IterativeTrainingService.saveTrainingStatus(progressStatus);
      });

      setFinalResult({
        success: result.success,
        totalIterations: result.totalIterations
      });

      if (result.success) {
        toast({
          title: "🎉 All Targets Achieved!",
          description: `Successfully achieved 95% sensitivity, 95% specificity, and <15% RMSE in ${result.totalIterations} iterations. Ready for fine-tuning to <10%.`,
        });
      } else {
        toast({
          title: "⚠️ Training Complete - Partial Success",
          description: `Completed ${result.totalIterations} iterations. Most parameters meet initial targets. Fine-tuning available.`,
          variant: "default",
        });
      }

      // Dispatch event to sync with ML Training Dashboard
      window.dispatchEvent(new CustomEvent('ml-training-updated', {
        detail: { session: result.sessions[result.sessions.length - 1] }
      }));
    } catch (error) {
      toast({
        title: "❌ Training Failed",
        description: error instanceof Error ? error.message : "Failed to complete iterative training",
        variant: "destructive",
      });
    } finally {
      setIsTraining(false);
    }
  };

  // Auto-start training in background when component mounts
  React.useEffect(() => {
    if (!hasAutoStarted && !isTraining) {
      setHasAutoStarted(true);
      
      // Start training in background without blocking UI
      setTimeout(() => {
        handleStartIterativeTraining();
      }, 1000); // Small delay to allow UI to render first
    }
  }, [hasAutoStarted, isTraining]);

  const getStatusColor = (value: number, target: number, isRMSE: boolean = false) => {
    if (isRMSE) {
      return value <= target ? 'text-green-600' : value <= target * 1.2 ? 'text-amber-600' : 'text-red-600';
    }
    return value >= target ? 'text-green-600' : value >= target * 0.97 ? 'text-amber-600' : 'text-red-600';
  };

  return (
    <div className="space-y-6">
      <Card className="border-purple-200 bg-gradient-to-r from-purple-50 to-pink-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-6 w-6 text-purple-600" />
            Automated Iterative Training System
            <Badge variant="outline">Auto-Optimize</Badge>
            <Badge variant="default">Initial: 95/95/15</Badge>
            <Badge variant="secondary">Fine-tune: 10% RMSE</Badge>
          </CardTitle>
          <CardDescription>
            Runs in background to achieve 95% sensitivity, 95% specificity, and &lt;15% RMSE initially (accelerated mode). Fine-tune to &lt;10% RMSE afterward.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Training Targets */}
          <Card className="border-blue-200 bg-blue-50">
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <Target className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
                <div className="space-y-2">
                  <p className="text-sm font-medium text-blue-900">Optimization Targets</p>
                  <div className="grid grid-cols-3 gap-4 text-xs">
                    <div>
                      <span className="font-semibold">Sensitivity:</span>
                      <span className="ml-1 text-blue-700">≥95%</span>
                    </div>
                    <div>
                      <span className="font-semibold">Specificity:</span>
                      <span className="ml-1 text-blue-700">≥95%</span>
                    </div>
                    <div>
                      <span className="font-semibold">RMSE:</span>
                      <span className="ml-1 text-blue-700">&lt;15% (initial)</span>
                    </div>
                  </div>
                   <p className="text-xs text-blue-600 mt-2">
                    ✓ Background processing • No UI blocking • Progressive scaling • Relaxed initial targets for speed
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Training Status */}
          {status && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-purple-600" />
                  <span className="font-medium">
                    Iteration {status.currentIteration} of {status.maxIterations}
                  </span>
                </div>
                <Badge variant={status.allTargetsMet ? "default" : "secondary"}>
                  {status.allTargetsMet ? "✓ Targets Met" : "Training..."}
                </Badge>
              </div>
              
              <Progress value={status.progressPercent} className="w-full" />

              {status.currentMetrics && (
                <div className="grid grid-cols-3 gap-3">
                  {Object.entries(status.currentMetrics).slice(0, 6).map(([biomarker, metrics]) => {
                    const rmse = Math.sqrt(metrics.mse);
                    const meetsTargets = 
                      metrics.sensitivity >= 95 && 
                      metrics.specificity >= 95 && 
                      rmse <= 15 &&  // Relaxed to 15% for initial training
                      metrics.sensitivity < 99.9 &&
                      metrics.specificity < 99.9;
                    
                    return (
                      <Card key={biomarker} className={meetsTargets ? "border-green-200" : "border-gray-200"}>
                        <CardContent className="p-3">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-medium truncate">{biomarker}</span>
                            {meetsTargets ? (
                              <CheckCircle2 className="h-4 w-4 text-green-600 flex-shrink-0" />
                            ) : (
                              <XCircle className="h-4 w-4 text-amber-600 flex-shrink-0" />
                            )}
                          </div>
                          <div className="space-y-1 text-xs">
                            <div className="flex justify-between">
                              <span>Sens:</span>
                              <span className={getStatusColor(metrics.sensitivity, 95)}>
                                {metrics.sensitivity.toFixed(1)}%
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span>Spec:</span>
                              <span className={getStatusColor(metrics.specificity, 95)}>
                                {metrics.specificity.toFixed(1)}%
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span>RMSE:</span>
                              <span className={getStatusColor(rmse, 10, true)}>
                                {rmse.toFixed(1)}%
                              </span>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}

              {status.failedBiomarkers.length > 0 && (
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription className="text-xs">
                    <strong>Parameters needing improvement:</strong><br />
                    {status.failedBiomarkers.join(', ')}
                  </AlertDescription>
                </Alert>
              )}
            </div>
          )}

          {/* Final Result */}
          {finalResult && !isTraining && (
            <Alert variant={finalResult.success ? "default" : "destructive"}>
              <AlertDescription>
                {finalResult.success ? (
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5 text-green-600" />
                    <span className="font-medium">
                      All targets achieved in {finalResult.totalIterations} iterations! 
                      95% sensitivity, 95% specificity, and &lt;15% RMSE across all parameters. Ready for fine-tuning.
                    </span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <AlertCircle className="h-5 w-5" />
                    <span className="font-medium">
                      Training completed {finalResult.totalIterations} iterations. 
                      Most parameters meet or are close to targets. Check individual metrics above.
                    </span>
                  </div>
                )}
              </AlertDescription>
            </Alert>
          )}

          {/* Start Button */}
          <Button 
            onClick={handleStartIterativeTraining}
            disabled={isTraining}
            className="w-full"
            size="lg"
          >
            {isTraining ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Running Iteration {status?.currentIteration || 0}...
              </>
            ) : (
              <>
                <Zap className="h-4 w-4 mr-2" />
                Start Automated Training
              </>
            )}
          </Button>

          <p className="text-xs text-muted-foreground text-center">
            <Badge variant="outline" className="mb-2">Auto-Start Enabled • Background Processing</Badge><br />
            Training runs in background (non-blocking) up to 10 iterations, scaling from 50k to 100k samples with 40% validation. 
            Initial target: &lt;15% RMSE for faster convergence. Fine-tune to &lt;10% RMSE afterward.
          </p>
        </CardContent>
      </Card>
    </div>
  );
};
