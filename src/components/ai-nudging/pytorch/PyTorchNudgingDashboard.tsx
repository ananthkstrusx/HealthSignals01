
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { Brain, TrendingUp, Users, Target, AlertTriangle, LucideIcon } from 'lucide-react';
import { 
  PyTorchNudgeEffectivenessPredictor, 
  NudgeEffectivenessInput, 
  NudgeEffectivenessPrediction 
} from '@/services/pytorch/nudgeEffectivenessPredictor';
import { 
  PyTorchBehavioralPatternRecognizer, 
  UserBehavioralData, 
  BehavioralPattern,
  BehavioralCluster 
} from '@/services/pytorch/behavioralPatternRecognition';

type PyTorchPanel = 'effectiveness' | 'patterns' | 'clusters';

interface PanelConfig {
  id: PyTorchPanel;
  label: string;
  icon: LucideIcon;
}

const panels: PanelConfig[] = [
  { id: 'effectiveness', label: 'Effectiveness Prediction', icon: Target },
  { id: 'patterns', label: 'Behavioral Patterns', icon: TrendingUp },
  { id: 'clusters', label: 'User Clusters', icon: Users },
];

const PyTorchNudgingDashboard: React.FC = () => {
  const { toast } = useToast();
  const [effectivenessPredictor] = useState(new PyTorchNudgeEffectivenessPredictor());
  const [patternRecognizer] = useState(new PyTorchBehavioralPatternRecognizer());
  const [currentPrediction, setCurrentPrediction] = useState<NudgeEffectivenessPrediction | null>(null);
  const [detectedPatterns, setDetectedPatterns] = useState<BehavioralPattern[]>([]);
  const [behavioralClusters, setBehavioralClusters] = useState<BehavioralCluster[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [activePanel, setActivePanel] = useState<PyTorchPanel>('effectiveness');

  const sampleUserData: NudgeEffectivenessInput = {
    userId: 'user123',
    nudgeType: 'reminder',
    timeOfDay: new Date().getHours(),
    dayOfWeek: new Date().getDay(),
    userEngagementScore: 75,
    recentComplianceRate: 0.8,
    biomarkerTrends: { heartRate: 72, stressLevel: 45, activityLevel: 60 },
    historicalResponseRate: 0.7,
    personalityProfile: { motivation: 7, routine: 8, social: 6 }
  };

  const sampleBehavioralData: UserBehavioralData[] = [{
    userId: 'user123',
    timestamp: new Date(),
    biomarkers: { heartRate: 72, stressLevel: 45, sleepQuality: 7, activityLevel: 60, hrv: 35 },
    engagement: { appUsage: 45, nudgeResponses: 3, goalsCompleted: 2, dataEntries: 5 },
    compliance: { medicationAdherence: 0.9, appointmentAttendance: 1.0, exerciseCompliance: 0.7, dietCompliance: 0.8 },
    contextual: { timeOfDay: new Date().getHours(), dayOfWeek: new Date().getDay(), season: 'winter' }
  }];

  const handlePredictEffectiveness = async () => {
    setIsAnalyzing(true);
    try {
      const prediction = effectivenessPredictor.predict(sampleUserData);
      setCurrentPrediction(prediction);
      toast({
        title: "Effectiveness Prediction Complete",
        description: `Predicted effectiveness: ${(prediction.effectivenessScore * 100).toFixed(1)}%`,
      });
    } catch (error) {
      toast({ title: "Prediction Error", description: "Failed to predict nudge effectiveness", variant: "destructive" });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleAnalyzeBehavior = async () => {
    setIsAnalyzing(true);
    try {
      const patterns = patternRecognizer.analyzeUserBehavior('user123', sampleBehavioralData);
      setDetectedPatterns(patterns);
      const sampleUserMap = new Map([['user123', sampleBehavioralData]]);
      const clusters = patternRecognizer.clusterUsers(sampleUserMap);
      setBehavioralClusters(clusters);
      toast({ title: "Behavioral Analysis Complete", description: `Detected ${patterns.length} behavioral patterns` });
    } catch (error) {
      toast({ title: "Analysis Error", description: "Failed to analyze behavioral patterns", variant: "destructive" });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const getEffectivenessColor = (score: number) => {
    if (score >= 0.8) return 'text-green-600';
    if (score >= 0.6) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getPatternSeverityColor = (severity: string) => {
    switch (severity) {
      case 'high': return 'destructive';
      case 'medium': return 'secondary';
      default: return 'outline';
    }
  };

  const renderButton = (panel: PanelConfig) => {
    const Icon = panel.icon;
    const isActive = activePanel === panel.id;
    return (
      <Button
        key={panel.id}
        variant={isActive ? "default" : "outline"}
        size="sm"
        onClick={() => setActivePanel(panel.id)}
        className={cn("flex items-center gap-2 whitespace-nowrap", isActive && "bg-primary text-primary-foreground")}
      >
        <Icon className="h-4 w-4" />
        <span>{panel.label}</span>
      </Button>
    );
  };

  const renderPanel = () => {
    switch (activePanel) {
      case 'effectiveness':
        return currentPrediction ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  Effectiveness Score
                  <Badge className={getEffectivenessColor(currentPrediction.effectivenessScore)}>
                    {(currentPrediction.effectivenessScore * 100).toFixed(1)}%
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Progress value={currentPrediction.effectivenessScore * 100} className="mb-4" />
                <div className="space-y-2">
                  <div className="flex justify-between text-sm"><span>Confidence:</span><span>{(currentPrediction.confidence * 100).toFixed(1)}%</span></div>
                  <div className="flex justify-between text-sm"><span>Recommended Timing:</span><span>{currentPrediction.recommendedTiming}h</span></div>
                  {currentPrediction.alternativeNudgeType && (
                    <div className="flex justify-between text-sm"><span>Alternative Type:</span><Badge variant="outline">{currentPrediction.alternativeNudgeType}</Badge></div>
                  )}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>AI Reasoning</CardTitle></CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {currentPrediction.reasoning.map((reason, index) => (
                    <div key={index} className="flex items-start gap-2">
                      <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 flex-shrink-0" />
                      <p className="text-sm text-muted-foreground">{reason}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        ) : (
          <Card>
            <CardContent className="py-8 text-center">
              <Brain className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">Click "Predict Nudge Effectiveness" to analyze optimal nudging strategies</p>
            </CardContent>
          </Card>
        );

      case 'patterns':
        return detectedPatterns.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {detectedPatterns.map((pattern, index) => (
              <Card key={index}>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span className="capitalize">{pattern.patternType.replace('_', ' ')}</span>
                    <Badge variant={getPatternSeverityColor(pattern.severity)}>{pattern.severity}</Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground mb-4">{pattern.description}</p>
                  <div className="space-y-3">
                    <div><h4 className="font-medium text-sm mb-2">Confidence</h4><Progress value={pattern.confidence * 100} className="h-2" /><span className="text-xs text-muted-foreground">{(pattern.confidence * 100).toFixed(1)}%</span></div>
                    <div><h4 className="font-medium text-sm mb-2">Triggers</h4><div className="flex flex-wrap gap-1">{pattern.triggers.map((trigger, i) => <Badge key={i} variant="outline" className="text-xs">{trigger}</Badge>)}</div></div>
                    <div><h4 className="font-medium text-sm mb-2">Recommendations</h4><ul className="text-xs text-muted-foreground space-y-1">{pattern.recommendations.map((rec, i) => <li key={i}>• {rec}</li>)}</ul></div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card><CardContent className="py-8 text-center"><TrendingUp className="h-12 w-12 text-muted-foreground mx-auto mb-4" /><p className="text-muted-foreground">Click "Analyze Behavioral Patterns" to detect user behavioral patterns</p></CardContent></Card>
        );

      case 'clusters':
        return behavioralClusters.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {behavioralClusters.map((cluster, index) => (
              <Card key={index}>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span>{cluster.clusterName}</span>
                    <Badge variant="secondary"><Users className="h-3 w-3 mr-1" />{cluster.memberCount}</Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div><h4 className="font-medium text-sm mb-2">Characteristics</h4><div className="flex flex-wrap gap-1">{cluster.characteristics.map((char, i) => <Badge key={i} variant="outline" className="text-xs">{char}</Badge>)}</div></div>
                    <div><h4 className="font-medium text-sm mb-2">Intervention Strategies</h4><ul className="text-xs text-muted-foreground space-y-1">{cluster.interventionStrategies.map((strategy, i) => <li key={i}>• {strategy}</li>)}</ul></div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card><CardContent className="py-8 text-center"><Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" /><p className="text-muted-foreground">User clustering will appear here after behavioral analysis</p></CardContent></Card>
        );

      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Brain className="h-6 w-6 text-purple-600" />PyTorch-Enhanced AI Nudging & Behavioral Analytics</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground mb-4">Advanced machine learning models for nudge effectiveness prediction and behavioral pattern recognition</p>
          <div className="flex gap-3">
            <Button onClick={handlePredictEffectiveness} disabled={isAnalyzing}><Target className="h-4 w-4 mr-2" />Predict Nudge Effectiveness</Button>
            <Button onClick={handleAnalyzeBehavior} disabled={isAnalyzing} variant="outline"><TrendingUp className="h-4 w-4 mr-2" />Analyze Behavioral Patterns</Button>
          </div>
        </CardContent>
      </Card>

      {/* Panel Navigator */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-xs font-medium text-purple-600 uppercase tracking-wide"><Brain className="h-3 w-3" />Analysis</div>
        <div className="flex flex-wrap gap-2">{panels.map(renderButton)}</div>
      </div>

      {/* Panel Content */}
      <div className="min-h-[300px]">{renderPanel()}</div>

      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><AlertTriangle className="h-5 w-5 text-amber-600" />PyTorch Model Architecture</CardTitle></CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div><h4 className="font-medium mb-2">Nudge Effectiveness Predictor</h4><ul className="text-muted-foreground space-y-1"><li>• Input Features: 20 behavioral & contextual variables</li><li>• Architecture: Feedforward Neural Network</li><li>• Hidden Layers: 50 neurons with ReLU activation</li><li>• Output: Effectiveness probability (0-1)</li></ul></div>
            <div><h4 className="font-medium mb-2">Behavioral Pattern Recognition</h4><ul className="text-muted-foreground space-y-1"><li>• Feature Extraction: 20D behavioral vectors</li><li>• Pattern Classification: 5 pattern types</li><li>• Clustering: K-means with 5 behavioral clusters</li><li>• Confidence: Uncertainty quantification</li></ul></div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default PyTorchNudgingDashboard;
