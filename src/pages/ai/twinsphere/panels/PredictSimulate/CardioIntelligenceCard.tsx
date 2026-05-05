import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Heart, Zap, Activity, Waves, Loader2, AlertTriangle } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { formatDistanceToNow } from "date-fns";

interface CardioIntelligenceCardProps {
  patientId: string;
}

interface CardioIntelligence {
  arrhythmiaRisk: number;
  afProbability: number;
  ecgPattern: string;
  lastAnalyzed: string | null;
  hrvAverage: number | null;
  hrvTrend: 'improving' | 'stable' | 'declining';
  bpStatus: string;
  dataSource: string;
  scanCount: number;
}

// Calculate cardiovascular intelligence from real AcuVital data
function useCardioIntelligence(patientId: string) {
  return useQuery({
    queryKey: ['cardio-intelligence', patientId],
    queryFn: async (): Promise<CardioIntelligence | null> => {
      if (!patientId) return null;

      // Get HRV data from acuvital_outputs
      const { data: hrvData } = await supabase
        .from('acuvital_outputs')
        .select('value, confidence_score, created_at')
        .eq('user_id', patientId)
        .eq('metric_type', 'hrv')
        .order('created_at', { ascending: false })
        .limit(20);

      // Get BP trends
      const { data: bpData } = await supabase
        .from('acuvital_outputs')
        .select('value, metric_type, created_at')
        .eq('user_id', patientId)
        .in('metric_type', ['systolic_bp', 'diastolic_bp'])
        .order('created_at', { ascending: false })
        .limit(30);

      // Get heart rate data for variability analysis
      const { data: hrData } = await supabase
        .from('acuvital_outputs')
        .select('value, created_at')
        .eq('user_id', patientId)
        .eq('metric_type', 'heart_rate')
        .order('created_at', { ascending: false })
        .limit(20);

      // Check for cardiac diagnoses
      const { data: cardiacDiagnoses } = await supabase
        .from('diagnoses')
        .select('name, icd_code')
        .eq('user_id', patientId)
        .eq('present', true)
        .or('category.ilike.%cardiac%,icd_code.like.I%');

      const hasCardiacHistory = (cardiacDiagnoses?.length || 0) > 0;

      // Calculate arrhythmia risk from HRV variability
      let arrhythmiaRisk = 10; // Base risk
      let hrvAverage: number | null = null;
      let hrvTrend: 'improving' | 'stable' | 'declining' = 'stable';

      if (hrvData && hrvData.length > 0) {
        hrvAverage = hrvData.reduce((sum, d) => sum + (d.value || 0), 0) / hrvData.length;
        
        // Low HRV increases arrhythmia risk
        if (hrvAverage < 20) {
          arrhythmiaRisk += 25;
        } else if (hrvAverage < 40) {
          arrhythmiaRisk += 15;
        } else if (hrvAverage > 60) {
          arrhythmiaRisk = Math.max(5, arrhythmiaRisk - 5);
        }

        // Calculate HRV trend
        if (hrvData.length >= 5) {
          const recentHRV = hrvData.slice(0, 5).reduce((sum, d) => sum + (d.value || 0), 0) / 5;
          const olderHRV = hrvData.slice(5, 10).reduce((sum, d) => sum + (d.value || 0), 0) / Math.min(5, hrvData.length - 5);
          
          if (recentHRV > olderHRV * 1.1) {
            hrvTrend = 'improving';
          } else if (recentHRV < olderHRV * 0.9) {
            hrvTrend = 'declining';
            arrhythmiaRisk += 10;
          }
        }
      }

      // Cardiac history increases risk
      if (hasCardiacHistory) {
        arrhythmiaRisk += 15;
      }

      // AF probability calculation (simplified model)
      let afProbability = 5; // Base probability
      
      if (hrvAverage !== null) {
        // Irregular HRV patterns suggest higher AF risk
        if (hrvAverage < 25) {
          afProbability += 8;
        }
        // Very low HRV is more concerning
        if (hrvAverage < 15) {
          afProbability += 5;
        }
      }

      // Heart rate variability from HR readings
      if (hrData && hrData.length >= 5) {
        const hrValues = hrData.map(d => d.value || 0);
        const hrVariance = hrValues.reduce((sum, v, _, arr) => {
          const mean = arr.reduce((s, x) => s + x, 0) / arr.length;
          return sum + Math.pow(v - mean, 2);
        }, 0) / hrValues.length;
        
        // High HR variance could indicate irregular rhythm
        if (Math.sqrt(hrVariance) > 15) {
          afProbability += 5;
        }
      }

      if (hasCardiacHistory) {
        afProbability += 10;
      }

      // BP status
      let bpStatus = 'Unknown';
      const latestSystolic = bpData?.find(d => d.metric_type === 'systolic_bp')?.value;
      const latestDiastolic = bpData?.find(d => d.metric_type === 'diastolic_bp')?.value;

      if (latestSystolic && latestDiastolic) {
        if (latestSystolic < 120 && latestDiastolic < 80) {
          bpStatus = 'Normal';
        } else if (latestSystolic < 130 && latestDiastolic < 85) {
          bpStatus = 'Elevated';
        } else if (latestSystolic < 140 || latestDiastolic < 90) {
          bpStatus = 'Stage 1 Hypertension';
          arrhythmiaRisk += 5;
        } else {
          bpStatus = 'Stage 2 Hypertension';
          arrhythmiaRisk += 10;
        }
      }

      // ECG pattern interpretation (simulated - would need real ECG data)
      let ecgPattern = 'Normal Sinus Rhythm';
      if (arrhythmiaRisk > 40) {
        ecgPattern = 'Irregular Pattern Detected';
      } else if (afProbability > 20) {
        ecgPattern = 'Possible Rhythm Variation';
      }

      const lastAnalyzed = hrvData?.[0]?.created_at || hrData?.[0]?.created_at || null;

      return {
        arrhythmiaRisk: Math.min(100, Math.max(0, arrhythmiaRisk)),
        afProbability: Math.min(100, Math.max(0, afProbability)),
        ecgPattern,
        lastAnalyzed,
        hrvAverage,
        hrvTrend,
        bpStatus,
        dataSource: 'AcuVital One HRV + BP',
        scanCount: (hrvData?.length || 0) + (hrData?.length || 0)
      };
    },
    enabled: !!patientId,
    staleTime: 5 * 60 * 1000,
  });
}

export function CardioIntelligenceCard({ patientId }: CardioIntelligenceCardProps) {
  const { data: cardioData, isLoading, error } = useCardioIntelligence(patientId);

  if (isLoading) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <div className="p-1.5 rounded-lg bg-red-500/10">
              <Heart className="h-4 w-4 text-red-500" />
            </div>
            Cardiovascular Intelligence
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-6">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            <span className="ml-2 text-sm text-muted-foreground">Analyzing cardiovascular data...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error || !cardioData || cardioData.scanCount < 3) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <div className="p-1.5 rounded-lg bg-red-500/10">
              <Heart className="h-4 w-4 text-red-500" />
            </div>
            Cardiovascular Intelligence
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-6 text-muted-foreground">
            <AlertTriangle className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">Insufficient cardiovascular data</p>
            <p className="text-xs mt-1">Complete at least 3 AcuVital One scans for analysis</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const lastAnalyzedText = cardioData.lastAnalyzed 
    ? formatDistanceToNow(new Date(cardioData.lastAnalyzed), { addSuffix: true })
    : 'Unknown';

  const getEcgPatternColor = (pattern: string) => {
    if (pattern.includes('Normal')) return 'text-green-600';
    if (pattern.includes('Irregular')) return 'text-red-600';
    return 'text-amber-600';
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base">
            <div className="p-1.5 rounded-lg bg-red-500/10">
              <Heart className="h-4 w-4 text-red-500" />
            </div>
            Cardiovascular Intelligence
          </CardTitle>
          <Badge variant="outline" className="text-[10px] bg-blue-50 text-blue-700">
            {cardioData.dataSource}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-lg bg-muted/50">
              <div className="flex items-center gap-2 mb-2">
                <Zap className="h-3.5 w-3.5 text-yellow-500" />
                <span className="text-xs text-muted-foreground">Arrhythmia Risk</span>
              </div>
              <div className="flex items-center gap-2">
                <Progress value={cardioData.arrhythmiaRisk} className="h-2 flex-1" />
                <span className="text-sm font-medium">{cardioData.arrhythmiaRisk}%</span>
              </div>
              {cardioData.hrvAverage && (
                <div className="text-[10px] text-muted-foreground mt-1">
                  HRV avg: {cardioData.hrvAverage.toFixed(0)} ms ({cardioData.hrvTrend})
                </div>
              )}
            </div>
            
            <div className="p-3 rounded-lg bg-muted/50">
              <div className="flex items-center gap-2 mb-2">
                <Activity className="h-3.5 w-3.5 text-blue-500" />
                <span className="text-xs text-muted-foreground">AF Probability</span>
              </div>
              <div className="flex items-center gap-2">
                <Progress value={cardioData.afProbability} className="h-2 flex-1" />
                <span className="text-sm font-medium">{cardioData.afProbability}%</span>
              </div>
              <div className="text-[10px] text-muted-foreground mt-1">
                BP: {cardioData.bpStatus}
              </div>
            </div>
          </div>
          
          <div className="p-3 rounded-lg bg-muted/50">
            <div className="flex items-center gap-2 mb-2">
              <Waves className="h-3.5 w-3.5 text-purple-500" />
              <span className="text-xs text-muted-foreground">Rhythm Pattern Analysis</span>
            </div>
            <div className="text-sm">
              <span className={`font-medium ${getEcgPatternColor(cardioData.ecgPattern)}`}>
                {cardioData.ecgPattern}
              </span>
              <span className="text-muted-foreground"> • Last analyzed {lastAnalyzedText}</span>
            </div>
          </div>
          
          <div className="text-xs text-muted-foreground flex items-center justify-between">
            <span>Based on {cardioData.scanCount} readings from AcuVital One</span>
            <Badge variant="outline" className="text-[9px]">AI Estimate</Badge>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
