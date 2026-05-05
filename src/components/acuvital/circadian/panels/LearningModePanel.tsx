/**
 * Learning Mode Panel (Super User Only)
 * 
 * Continuous Learning / Auto-Fine-Tune controls
 * Tracks discrepancies and adaptive model state
 */

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { 
  Brain, 
  Zap, 
  Calendar, 
  TrendingUp, 
  AlertCircle,
  CheckCircle,
  Shield,
  RefreshCw
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

interface DiscrepancyLog {
  date: string;
  predicted: string;
  reported: string;
  delta: number;
}

export function LearningModePanel() {
  const { toast } = useToast();
  const [isAutoTuneEnabled, setIsAutoTuneEnabled] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  
  // Mock discrepancy data
  const [discrepancyLogs] = useState<DiscrepancyLog[]>([
    { date: '2026-01-25', predicted: 'Aligned', reported: 'Mildly Misaligned', delta: 15 },
    { date: '2026-01-24', predicted: 'Aligned', reported: 'Aligned', delta: 3 },
    { date: '2026-01-23', predicted: 'Mildly Misaligned', reported: 'Aligned', delta: 8 },
    { date: '2026-01-22', predicted: 'Aligned', reported: 'Aligned', delta: 2 },
    { date: '2026-01-21', predicted: 'Mildly Misaligned', reported: 'Mildly Misaligned', delta: 5 },
    { date: '2026-01-20', predicted: 'Aligned', reported: 'Disrupted', delta: 25 },
    { date: '2026-01-19', predicted: 'Aligned', reported: 'Aligned', delta: 1 },
  ]);
  
  // Learning progress metrics
  const learningProgress = 68;
  const modelAccuracy = 82;
  const lastUpdate = '2 hours ago';

  const handleToggleAutoTune = async (enabled: boolean) => {
    setIsUpdating(true);
    
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    setIsAutoTuneEnabled(enabled);
    setIsUpdating(false);
    
    toast({
      title: enabled ? "Adaptive Learning Enabled" : "Adaptive Learning Disabled",
      description: enabled 
        ? "The model will now learn from daily discrepancies" 
        : "Automatic model updates have been paused",
    });
  };

  const handleManualRefit = async () => {
    setIsUpdating(true);
    
    // Simulate API call - in production this would POST to /v1/rai/finetune_auto
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    setIsUpdating(false);
    
    toast({
      title: "Model Refitted",
      description: "RAI model has been updated with recent feedback data",
    });
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <Card className="border-united-gold/30 bg-united-blue-muted/20">
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            <div>
              <CardTitle className="text-lg text-united-navy flex items-center gap-2">
                <Brain className="h-5 w-5 text-united-gold" />
                Continuous Learning Mode
              </CardTitle>
              <CardDescription className="text-xs mt-1">
                Adaptive model fine-tuning based on user feedback
              </CardDescription>
            </div>
            <Badge className="bg-united-navy text-white">Super User</Badge>
          </div>
        </CardHeader>
      </Card>

      {/* Auto-Tune Toggle */}
      <Card className="border-united-blue-light/50">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={cn(
                "p-2 rounded-lg",
                isAutoTuneEnabled ? "bg-green-100" : "bg-gray-100"
              )}>
                <Zap className={cn(
                  "h-5 w-5",
                  isAutoTuneEnabled ? "text-green-600" : "text-gray-400"
                )} />
              </div>
              <div>
                <Label htmlFor="auto-tune" className="text-sm font-medium">
                  Auto-Fine-Tune
                </Label>
                <p className="text-xs text-muted-foreground">
                  Automatically adjust model based on daily discrepancies
                </p>
              </div>
            </div>
            <Switch
              id="auto-tune"
              checked={isAutoTuneEnabled}
              onCheckedChange={handleToggleAutoTune}
              disabled={isUpdating}
            />
          </div>
          
          {isAutoTuneEnabled && (
            <div className="mt-4 p-3 bg-green-50 dark:bg-green-900/20 rounded-lg flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <span className="text-sm text-green-700 dark:text-green-400">
                Adaptive model active
              </span>
              <Badge variant="outline" className="ml-auto text-xs border-green-500 text-green-600">
                Last update: {lastUpdate}
              </Badge>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Learning Progress */}
      <Card className="border-united-blue-light/50">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm text-united-navy flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-united-gold" />
            Learning Progress
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Model Personalization</span>
              <span className="font-medium">{learningProgress}%</span>
            </div>
            <Progress value={learningProgress} className="h-2" />
          </div>
          
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Prediction Accuracy</span>
              <span className="font-medium">{modelAccuracy}%</span>
            </div>
            <Progress 
              value={modelAccuracy} 
              className={cn(
                "h-2",
                modelAccuracy >= 80 ? "[&>div]:bg-green-500" : 
                modelAccuracy >= 60 ? "[&>div]:bg-amber-500" : "[&>div]:bg-red-500"
              )}
            />
          </div>
        </CardContent>
      </Card>

      {/* Discrepancy Log */}
      <Card className="border-united-blue-light/50">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm text-united-navy flex items-center gap-2">
              <Calendar className="h-4 w-4 text-united-gold" />
              7-Day Discrepancy Log
            </CardTitle>
            <Button
              variant="outline"
              size="sm"
              onClick={handleManualRefit}
              disabled={isUpdating}
              className="gap-1.5 text-xs"
            >
              <RefreshCw className={cn("h-3 w-3", isUpdating && "animate-spin")} />
              Refit Now
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {discrepancyLogs.map((log, index) => {
              const isMatch = log.predicted === log.reported;
              const isHighDelta = log.delta > 20;
              
              return (
                <div 
                  key={index}
                  className={cn(
                    "flex items-center justify-between p-2 rounded-lg text-sm",
                    isMatch ? "bg-green-50 dark:bg-green-900/20" : 
                    isHighDelta ? "bg-red-50 dark:bg-red-900/20" : 
                    "bg-amber-50 dark:bg-amber-900/20"
                  )}
                >
                  <span className="text-xs text-muted-foreground w-24">
                    {new Date(log.date).toLocaleDateString('en-US', { 
                      month: 'short', 
                      day: 'numeric' 
                    })}
                  </span>
                  <div className="flex items-center gap-2 flex-1">
                    <Badge variant="outline" className="text-xs">
                      {log.predicted}
                    </Badge>
                    <span className="text-xs text-muted-foreground">→</span>
                    <Badge variant="outline" className="text-xs">
                      {log.reported}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-1">
                    {isHighDelta ? (
                      <AlertCircle className="h-4 w-4 text-red-500" />
                    ) : isMatch ? (
                      <CheckCircle className="h-4 w-4 text-green-500" />
                    ) : null}
                    <span className={cn(
                      "text-xs font-medium",
                      isHighDelta ? "text-red-600" : 
                      isMatch ? "text-green-600" : "text-amber-600"
                    )}>
                      Δ{log.delta}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Compliance Footer */}
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground px-1">
        <Shield className="h-3 w-3" />
        <span>Super User Access Only. Models are not updated in real-time; changes require offline validation.</span>
      </div>
    </div>
  );
}

export default LearningModePanel;
