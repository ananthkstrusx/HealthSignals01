
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/use-toast';
import { cn } from '@/lib/utils';
import { Brain, Zap, TrendingUp, Database, Users, Target, LucideIcon } from 'lucide-react';
import { FoggWeightedPredictiveReinforcement, MultimodalInput } from '@/services/nudging/FoggWeightedPredictiveReinforcement';
import { useAuth } from '@/contexts/AuthContext';
import SyntheticDataManager from './SyntheticDataManager';

type FWPRPanel = 'test' | 'synthetic' | 'analytics';

interface PanelConfig {
  id: FWPRPanel;
  label: string;
  icon: LucideIcon;
}

const panels: PanelConfig[] = [
  { id: 'test', label: 'Test FWPR', icon: Target },
  { id: 'synthetic', label: 'Synthetic Data', icon: Database },
  { id: 'analytics', label: 'Analytics', icon: TrendingUp },
];

const FWPRAdvancedNudgingDashboard: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [fwprEngine] = useState(() => new FoggWeightedPredictiveReinforcement({}, user?.id));
  const [isProcessing, setIsProcessing] = useState(false);
  const [nudgeResult, setNudgeResult] = useState<any>(null);
  const [activePanel, setActivePanel] = useState<FWPRPanel>('test');
  const [testInput, setTestInput] = useState({
    nudgeType: 'reminder' as const,
    heartRate: 75,
    stressLevel: 30,
    appUsage: 45,
    engagementScore: 70
  });

  const runFWPRNudgeTest = async () => {
    if (!user) {
      toast({ variant: 'destructive', title: 'Authentication Required', description: 'Please log in to test FWPR nudging' });
      return;
    }
    setIsProcessing(true);
    try {
      const multimodalInput: MultimodalInput = {
        rppgData: { heartRate: testInput.heartRate, hrv: 45, stressLevel: testInput.stressLevel },
        speechTone: { arousal: 0.6, valence: 0.7, confidence: 0.8 },
        eegData: { alpha: 0.4, beta: 0.6, gamma: 0.3, attention: 0.7 },
        behavioralSignals: { appUsageMinutes: testInput.appUsage, lastInteractionHours: 2, complianceRate: 0.8, engagementScore: testInput.engagementScore }
      };
      const result = await fwprEngine.calculateOptimalNudge(testInput.nudgeType, multimodalInput, new Date().getHours(), true);
      setNudgeResult(result);
      toast({ title: 'FWPR Analysis Complete', description: `Nudge score: ${(result.nudgeScore * 100).toFixed(1)}% - ${result.recommendedModality} recommended` });
    } catch (error) {
      toast({ variant: 'destructive', title: 'Test Failed', description: 'Failed to run FWPR nudge analysis' });
    } finally {
      setIsProcessing(false);
    }
  };

  const renderButton = (panel: PanelConfig) => {
    const Icon = panel.icon;
    const isActive = activePanel === panel.id;
    return (
      <Button key={panel.id} variant={isActive ? "default" : "outline"} size="sm" onClick={() => setActivePanel(panel.id)} className={cn("flex items-center gap-2 whitespace-nowrap", isActive && "bg-primary text-primary-foreground")}>
        <Icon className="h-4 w-4" /><span>{panel.label}</span>
      </Button>
    );
  };

  const renderPanel = () => {
    switch (activePanel) {
      case 'test':
        return (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader><CardTitle>FWPR Test Input</CardTitle><CardDescription>Configure multimodal inputs to test the FWPR formula</CardDescription></CardHeader>
              <CardContent className="space-y-4">
                <div><Label htmlFor="nudgeType">Nudge Type</Label><select id="nudgeType" value={testInput.nudgeType} onChange={(e) => setTestInput(prev => ({ ...prev, nudgeType: e.target.value as typeof testInput.nudgeType }))} className="w-full mt-1 p-2 border rounded-md"><option value="reminder">Reminder</option><option value="encouragement">Encouragement</option><option value="milestone">Milestone</option><option value="education">Education</option></select></div>
                <div><Label htmlFor="heartRate">Heart Rate (BPM)</Label><Input id="heartRate" type="number" value={testInput.heartRate} onChange={(e) => setTestInput(prev => ({ ...prev, heartRate: parseInt(e.target.value) || 75 }))} min="50" max="120" /></div>
                <div><Label htmlFor="stressLevel">Stress Level (%)</Label><Input id="stressLevel" type="number" value={testInput.stressLevel} onChange={(e) => setTestInput(prev => ({ ...prev, stressLevel: parseInt(e.target.value) || 30 }))} min="0" max="100" /></div>
                <div><Label htmlFor="appUsage">App Usage (minutes/day)</Label><Input id="appUsage" type="number" value={testInput.appUsage} onChange={(e) => setTestInput(prev => ({ ...prev, appUsage: parseInt(e.target.value) || 45 }))} min="0" max="200" /></div>
                <div><Label htmlFor="engagementScore">Engagement Score (%)</Label><Input id="engagementScore" type="number" value={testInput.engagementScore} onChange={(e) => setTestInput(prev => ({ ...prev, engagementScore: parseInt(e.target.value) || 70 }))} min="0" max="100" /></div>
                <Button onClick={runFWPRNudgeTest} disabled={isProcessing} className="w-full">{isProcessing ? <><Zap className="h-4 w-4 mr-2 animate-spin" />Processing FWPR...</> : <><Brain className="h-4 w-4 mr-2" />Run FWPR Analysis</>}</Button>
              </CardContent>
            </Card>
            {nudgeResult && (
              <Card>
                <CardHeader><CardTitle>FWPR Results</CardTitle><CardDescription>Analysis results from the hybrid Fogg-PyTorch framework</CardDescription></CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="text-center"><div className="text-3xl font-bold text-blue-600">{(nudgeResult.nudgeScore * 100).toFixed(1)}%</div><div className="text-sm text-muted-foreground">Nudge Score</div></div>
                    <div className="text-center"><div className="text-3xl font-bold text-green-600">{(nudgeResult.confidence * 100).toFixed(1)}%</div><div className="text-sm text-muted-foreground">Confidence</div></div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between"><span>PyTorch Prediction:</span><Badge variant="outline">{(nudgeResult.predictedSuccess * 100).toFixed(1)}%</Badge></div>
                    <div className="flex justify-between"><span>Dynamic Motivation:</span><Badge variant="outline">{(nudgeResult.dynamicMotivation * 100).toFixed(1)}%</Badge></div>
                    <div className="flex justify-between"><span>Dynamic Ability:</span><Badge variant="outline">{(nudgeResult.dynamicAbility * 100).toFixed(1)}%</Badge></div>
                    <div className="flex justify-between"><span>Friction Level:</span><Badge variant="destructive">{(nudgeResult.frictionLevel * 100).toFixed(1)}%</Badge></div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between"><span>Recommended Modality:</span><Badge>{nudgeResult.recommendedModality}</Badge></div>
                    <div className="flex justify-between"><span>Optimal Timing:</span><Badge variant="secondary">{nudgeResult.optimalTiming.toFixed(1)}h</Badge></div>
                  </div>
                  <div className="mt-4"><h4 className="font-medium mb-2">Reasoning:</h4><div className="space-y-1">{nudgeResult.reasoning.map((reason: string, index: number) => <div key={index} className="text-sm text-muted-foreground">• {reason}</div>)}</div></div>
                </CardContent>
              </Card>
            )}
          </div>
        );
      case 'synthetic':
        return <SyntheticDataManager />;
      case 'analytics':
        return (
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><TrendingUp className="h-5 w-5" />FWPR Performance Analytics</CardTitle><CardDescription>Model performance across different demographic segments</CardDescription></CardHeader>
            <CardContent><div className="text-center py-8 text-muted-foreground"><Users className="h-12 w-12 mx-auto mb-4 opacity-50" /><p>Analytics will be available once real user data is collected</p></div></CardContent>
          </Card>
        );
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><Brain className="h-6 w-6 text-purple-600" />FWPR Advanced Nudging Framework</CardTitle><CardDescription>Fogg-Weighted Predictive Reinforcement: α·P̂_success + β·Motivation + γ·Ability - δ·Friction</CardDescription></CardHeader>
      </Card>

      {/* Panel Navigator */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-xs font-medium text-purple-600 uppercase tracking-wide"><Brain className="h-3 w-3" />FWPR</div>
        <div className="flex flex-wrap gap-2">{panels.map(renderButton)}</div>
      </div>

      {/* Panel Content */}
      <div className="min-h-[300px]">{renderPanel()}</div>
    </div>
  );
};

export default FWPRAdvancedNudgingDashboard;
