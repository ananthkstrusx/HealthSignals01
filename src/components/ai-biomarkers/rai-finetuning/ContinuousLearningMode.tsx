import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Brain, Activity, TrendingUp, Settings, AlertCircle, CheckCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';

interface LearningStats {
  totalSessions: number;
  accuracyImprovement: number;
  lastUpdate: string;
  averageDeviation: number;
  learningRate: number;
}

const ContinuousLearningMode: React.FC = () => {
  const { toast } = useToast();
  const { user } = useAuth();
  
  const [isAutoTuneEnabled, setIsAutoTuneEnabled] = useState(false);
  const [learningFrequency, setLearningFrequency] = useState<string>('daily');
  const [isUpdating, setIsUpdating] = useState(false);
  const [learningProgress, setLearningProgress] = useState(0);
  
  const [learningStats, setLearningStats] = useState<LearningStats>({
    totalSessions: 47,
    accuracyImprovement: 12.3,
    lastUpdate: '2 hours ago',
    averageDeviation: 8.2,
    learningRate: 0.85
  });

  const handleToggleAutoTune = async (enabled: boolean) => {
    setIsUpdating(true);
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      setIsAutoTuneEnabled(enabled);
      
      console.log('Toggling auto-tune:', {
        user_id: user?.id,
        enabled,
        frequency: learningFrequency
      });
      
      toast({
        title: enabled ? "Auto-Tune Enabled" : "Auto-Tune Disabled",
        description: enabled 
          ? `Continuous learning activated with ${learningFrequency} updates`
          : "Manual calibration mode activated",
      });
    } catch (error) {
      toast({
        title: "Update Failed",
        description: "Failed to update auto-tune settings. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsUpdating(false);
    }
  };

  const handleManualFineTune = async () => {
    if (!user?.id) return;
    
    setIsUpdating(true);
    setLearningProgress(0);
    
    try {
      // Simulate learning progress
      const progressInterval = setInterval(() => {
        setLearningProgress(prev => {
          if (prev >= 100) {
            clearInterval(progressInterval);
            return 100;
          }
          return prev + 10;
        });
      }, 200);
      
      // Wait for completion
      await new Promise(resolve => setTimeout(resolve, 2500));
      
      // Mock POST to /v1/rai/finetune_auto
      console.log('Manual fine-tuning:', {
        subject_id: user.id,
        sessions_processed: learningStats.totalSessions,
        learning_data: 'aggregated_feedback'
      });
      
      // Update stats
      setLearningStats(prev => ({
        ...prev,
        accuracyImprovement: prev.accuracyImprovement + 2.1,
        lastUpdate: 'Just now',
        averageDeviation: Math.max(5.0, prev.averageDeviation - 0.8),
        learningRate: Math.min(0.95, prev.learningRate + 0.03)
      }));
      
      toast({
        title: "Fine-tuning Complete",
        description: `Model updated using ${learningStats.totalSessions} feedback sessions. Accuracy improved by 2.1%`,
      });
    } catch (error) {
      toast({
        title: "Fine-tuning Failed",
        description: "Failed to complete fine-tuning. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsUpdating(false);
      setLearningProgress(0);
    }
  };

  const getFrequencyDescription = (frequency: string): string => {
    switch (frequency) {
      case 'realtime': return 'After each session';
      case 'hourly': return 'Every hour';
      case 'daily': return 'Once per day';
      case 'weekly': return 'Once per week';
      default: return 'Custom interval';
    }
  };

  return (
    <div className="space-y-6">
      {/* Auto-Tune Control */}
      <Card className={`border-2 ${isAutoTuneEnabled ? 'border-primary bg-primary/5' : 'border-muted'}`}>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Brain className="h-5 w-5" />
              Continuous Learning Mode
            </div>
            {isAutoTuneEnabled && (
              <Badge variant="default" className="animate-pulse">
                Adaptive Model Active
              </Badge>
            )}
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Automatically improve RAI accuracy by learning from prediction discrepancies and pilot feedback
          </p>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Main Toggle */}
          <div className="flex items-center justify-between p-4 rounded-lg bg-muted/50">
            <div className="space-y-1">
              <Label htmlFor="auto-tune-toggle" className="text-base font-medium">
                Enable Auto-Fine-Tune
              </Label>
              <p className="text-sm text-muted-foreground">
                Automatically log discrepancies and retrain the model periodically
              </p>
            </div>
            <Switch
              id="auto-tune-toggle"
              checked={isAutoTuneEnabled}
              onCheckedChange={handleToggleAutoTune}
              disabled={isUpdating}
            />
          </div>

          {/* Learning Frequency */}
          {isAutoTuneEnabled && (
            <div className="space-y-3">
              <Label htmlFor="learning-frequency">Learning Frequency</Label>
              <Select 
                value={learningFrequency} 
                onValueChange={setLearningFrequency}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="realtime">Real-time (After each session)</SelectItem>
                  <SelectItem value="hourly">Hourly</SelectItem>
                  <SelectItem value="daily">Daily (Recommended)</SelectItem>
                  <SelectItem value="weekly">Weekly</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                {getFrequencyDescription(learningFrequency)} - More frequent updates provide faster adaptation but may be less stable
              </p>
            </div>
          )}

          {/* Manual Fine-tune Button */}
          <div className="pt-4 border-t">
            <Button 
              onClick={handleManualFineTune}
              disabled={isUpdating}
              variant="outline"
              className="w-full"
            >
              <Settings className="h-4 w-4 mr-2" />
              {isUpdating ? 'Processing...' : 'Manual Fine-tune Now'}
            </Button>
            
            {learningProgress > 0 && (
              <div className="mt-3 space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Learning Progress</span>
                  <span>{learningProgress}%</span>
                </div>
                <Progress value={learningProgress} className="w-full" />
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Learning Statistics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-center space-y-1">
              <div className="text-2xl font-bold">{learningStats.totalSessions}</div>
              <div className="text-xs text-muted-foreground">Learning Sessions</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center space-y-1">
              <div className="text-2xl font-bold text-green-600">
                +{learningStats.accuracyImprovement}%
              </div>
              <div className="text-xs text-muted-foreground">Accuracy Gain</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center space-y-1">
              <div className="text-2xl font-bold">{learningStats.averageDeviation}</div>
              <div className="text-xs text-muted-foreground">Avg Deviation</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center space-y-1">
              <div className="text-2xl font-bold">{(learningStats.learningRate * 100).toFixed(0)}%</div>
              <div className="text-xs text-muted-foreground">Learning Rate</div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Learning Activity Log */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Recent Learning Activity
          </CardTitle>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span>Last update: {learningStats.lastUpdate}</span>
            {isAutoTuneEnabled ? (
              <Badge variant="default" className="text-xs">
                <CheckCircle className="h-3 w-3 mr-1" />
                Active
              </Badge>
            ) : (
              <Badge variant="outline" className="text-xs">
                <AlertCircle className="h-3 w-3 mr-1" />
                Manual
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[
              {
                time: '2 hours ago',
                event: 'Auto-calibration completed',
                improvement: '+1.2% accuracy',
                status: 'success'
              },
              {
                time: '1 day ago',
                event: 'Processed 12 feedback sessions',
                improvement: '+0.8% accuracy',
                status: 'success'
              },
              {
                time: '2 days ago',
                event: 'Learning threshold reached',
                improvement: 'Model updated',
                status: 'info'
              },
              {
                time: '3 days ago',
                event: 'Discrepancy detected',
                improvement: 'Logged for learning',
                status: 'warning'
              }
            ].map((activity, index) => (
              <div key={index} className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                <div className="flex items-center gap-3">
                  {activity.status === 'success' && <CheckCircle className="h-4 w-4 text-green-500" />}
                  {activity.status === 'info' && <Brain className="h-4 w-4 text-blue-500" />}
                  {activity.status === 'warning' && <AlertCircle className="h-4 w-4 text-orange-500" />}
                  <div>
                    <div className="text-sm font-medium">{activity.event}</div>
                    <div className="text-xs text-muted-foreground">{activity.time}</div>
                  </div>
                </div>
                <Badge variant="outline" className="text-xs">
                  {activity.improvement}
                </Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Learning Insights */}
      <Card className="border-blue-200 bg-blue-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-blue-600" />
            Learning Insights
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 text-sm">
            <div className="flex items-start gap-3">
              <CheckCircle className="h-4 w-4 text-green-600 mt-0.5" />
              <div>
                <div className="font-medium">Model Performance Improving</div>
                <div className="text-muted-foreground">
                  Prediction accuracy has increased by {learningStats.accuracyImprovement}% over the last 30 days
                </div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Brain className="h-4 w-4 text-blue-600 mt-0.5" />
              <div>
                <div className="font-medium">Adaptive Learning Active</div>
                <div className="text-muted-foreground">
                  Model is continuously learning from {isAutoTuneEnabled ? 'automatic' : 'manual'} feedback sessions
                </div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Activity className="h-4 w-4 text-purple-600 mt-0.5" />
              <div>
                <div className="font-medium">Personalization Strength</div>
                <div className="text-muted-foreground">
                  {learningStats.learningRate >= 0.8 ? 'Strong' : 'Moderate'} personalization achieved through {learningStats.totalSessions} learning sessions
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ContinuousLearningMode;