import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { GitBranch, Activity, Heart, Zap, AlertTriangle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { fuseEcgAndSpectraSense, getUserEcgSpectraSenseFusion } from '@/services/ecgBiomarkerService';
import { useToast } from '@/hooks/use-toast';
import { Progress } from '@/components/ui/progress';

export function MCMEDPanel() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [fusing, setFusing] = useState(false);
  const [fusions, setFusions] = useState<any[]>([]);

  const handleFuseSignals = async () => {
    if (!user?.id) return;

    try {
      setFusing(true);
      
      // Simulate ECG + SpectraSense signals
      const mockEcgSignal = {
        leads: {
          I: Array(500).fill(0).map(() => Math.random() * 2 - 1),
          II: Array(500).fill(0).map(() => Math.random() * 2 - 1)
        },
        sampling_rate: 500
      };

      const mockSpectraSenseSignal = {
        red: Array(500).fill(0).map(() => Math.random() * 0.1),
        green: Array(500).fill(0).map(() => Math.random() * 0.1),
        blue: Array(500).fill(0).map(() => Math.random() * 0.1),
        sampling_rate: 60
      };

      const demographics = {
        age_group: '30-40',
        gender: 'male',
        ethnicity: 'caucasian',
        region: 'north_america',
        fitzpatrick_scale: 'III'
      };

      const fusion = await fuseEcgAndSpectraSense(
        user.id,
        mockEcgSignal,
        mockSpectraSenseSignal,
        demographics
      );

      if (fusion) {
        toast({
          title: "Signal Fusion Complete",
          description: "ECG and SpectraSense signals fused successfully for multi-modal analysis."
        });
        
        await loadFusions();
      }
    } catch (error) {
      console.error('Error fusing signals:', error);
      toast({
        title: "Fusion Failed",
        description: "Failed to fuse ECG and SpectraSense signals.",
        variant: "destructive"
      });
    } finally {
      setFusing(false);
    }
  };

  const loadFusions = async () => {
    if (!user?.id) return;
    
    try {
      const data = await getUserEcgSpectraSenseFusion(user.id);
      setFusions(data);
    } catch (error) {
      console.error('Error loading fusions:', error);
    }
  };

  React.useEffect(() => {
    if (user?.id) {
      loadFusions();
    }
  }, [user?.id]);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <GitBranch className="h-5 w-5 text-primary" />
            MCMED: ECG + SpectraSense Cross-Modal Fusion
          </CardTitle>
          <CardDescription>
            Integrate ECG and SpectraSense signals for enhanced cardiovascular biomarker prediction and anomaly detection
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            <Badge variant="outline">
              <Activity className="h-3 w-3 mr-1" />
              Multi-Modal Fusion
            </Badge>
            <Badge variant="outline">
              <Heart className="h-3 w-3 mr-1" />
              Signal Alignment
            </Badge>
            <Badge variant="secondary">
              Model: MCMED-Fusion-v1.0
            </Badge>
          </div>

          <Button
            onClick={handleFuseSignals}
            disabled={fusing}
            className="w-full"
          >
            {fusing ? (
              <>
                <Zap className="h-4 w-4 mr-2 animate-pulse" />
                Fusing Signals...
              </>
            ) : (
              <>
                <GitBranch className="h-4 w-4 mr-2" />
                Fuse ECG + SpectraSense Signals
              </>
            )}
          </Button>

          {fusions.length > 0 && (
            <div className="mt-6 space-y-4">
              <h3 className="text-sm font-medium">Recent Fusion Results</h3>
              {fusions.slice(0, 3).map((fusion) => (
                <Card key={fusion.id} className="bg-muted/50">
                  <CardContent className="pt-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs text-muted-foreground">Fused HR</p>
                        <p className="text-sm font-medium">
                          {fusion.fused_heart_rate?.toFixed(0)} bpm
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Fused HRV</p>
                        <p className="text-sm font-medium">
                          {fusion.fused_hrv?.toFixed(1)} ms
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Fused SpO2</p>
                        <p className="text-sm font-medium">
                          {fusion.fused_spo2?.toFixed(1)}%
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Stress Index</p>
                        <p className="text-sm font-medium">
                          {fusion.predicted_stress_index?.toFixed(0)}/100
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-muted-foreground">Signal Quality</span>
                        <Progress value={fusion.signal_quality_score * 100} className="w-24 h-2" />
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-muted-foreground">Alignment</span>
                        <Progress value={fusion.alignment_confidence * 100} className="w-24 h-2" />
                      </div>
                    </div>

                    {fusion.motion_artifacts_detected && (
                      <div className="mt-3 flex items-center gap-2 p-2 bg-yellow-50 rounded border border-yellow-200">
                        <AlertTriangle className="h-3 w-3 text-yellow-600" />
                        <p className="text-xs text-yellow-900">Motion artifacts detected</p>
                      </div>
                    )}

                    {fusion.anomalies_detected && fusion.anomalies_detected.length > 0 && (
                      <div className="mt-3 pt-3 border-t">
                        <p className="text-xs text-muted-foreground mb-1">Detected Anomalies</p>
                        <div className="flex flex-wrap gap-1">
                          {fusion.anomalies_detected.map((anomaly: string, idx: number) => (
                            <Badge key={idx} variant="destructive" className="text-xs">
                              {anomaly}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
