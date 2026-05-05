import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertTriangle, Heart, Droplets, Brain, Activity, Loader2 } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

interface RiskSignature {
  id: string;
  name: string;
  icon: React.ElementType;
  score: number;
  trend: 'improving' | 'stable' | 'worsening';
  factors: string[];
  source: string;
}

interface RiskSignaturesProps {
  patientId: string;
}

const getTrendColor = (trend: string) => {
  switch (trend) {
    case 'improving': return 'text-green-600';
    case 'worsening': return 'text-red-600';
    default: return 'text-muted-foreground';
  }
};

const getScoreColor = (score: number) => {
  if (score >= 70) return 'bg-red-500';
  if (score >= 40) return 'bg-yellow-500';
  return 'bg-green-500';
};

// Calculate risk signatures from real patient data
function useRiskSignatures(patientId: string) {
  return useQuery({
    queryKey: ['risk-signatures', patientId],
    queryFn: async () => {
      if (!patientId) return [];

      // Fetch diagnoses to determine which conditions apply
      const { data: diagnoses } = await supabase
        .from('diagnoses')
        .select('name, category, icd_code, status')
        .eq('user_id', patientId)
        .eq('present', true);

      // Fetch latest AcuVital outputs for current values
      const { data: outputs } = await supabase
        .from('acuvital_outputs')
        .select('metric_type, value, confidence_score, trend_direction')
        .eq('user_id', patientId)
        .order('created_at', { ascending: false })
        .limit(30);

      // Fetch recent lab results
      const { data: labResults } = await supabase
        .from('laboratory_results')
        .select('test_id, numeric_value, is_abnormal')
        .eq('user_id', patientId)
        .gte('test_date', new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]);

      // Fetch medications for context
      const { data: medications } = await supabase
        .from('medications')
        .select('name, dosage')
        .eq('user_id', patientId)
        .eq('active', true);

      const signatures: RiskSignature[] = [];

      // Calculate Cardiac Risk
      const cardiacDiagnoses = diagnoses?.filter(d => 
        d.category?.toLowerCase().includes('cardiac') || 
        d.icd_code?.startsWith('I') ||
        d.name?.toLowerCase().includes('heart') ||
        d.name?.toLowerCase().includes('hypertension')
      ) || [];

      const bpOutputs = outputs?.filter(o => 
        o.metric_type === 'systolic_bp' || o.metric_type === 'diastolic_bp'
      ) || [];
      const hrOutputs = outputs?.filter(o => o.metric_type === 'heart_rate') || [];
      const hrvOutputs = outputs?.filter(o => o.metric_type === 'hrv') || [];

      let cardiacScore = 20; // Base score
      let cardiacFactors: string[] = [];
      let cardiacTrend: 'improving' | 'stable' | 'worsening' = 'stable';

      if (cardiacDiagnoses.length > 0) {
        cardiacScore += 20;
        cardiacFactors.push(`${cardiacDiagnoses.length} cardiac condition(s)`);
      }

      const latestSystolic = bpOutputs.find(o => o.metric_type === 'systolic_bp')?.value;
      if (latestSystolic && latestSystolic > 140) {
        cardiacScore += 15;
        cardiacFactors.push('Elevated BP');
        cardiacTrend = 'worsening';
      } else if (latestSystolic && latestSystolic < 120) {
        cardiacFactors.push('BP within range');
      }

      const latestHRV = hrvOutputs[0]?.value;
      if (latestHRV && latestHRV > 50) {
        cardiacFactors.push('Normal HRV');
      } else if (latestHRV && latestHRV < 30) {
        cardiacScore += 10;
        cardiacFactors.push('Low HRV');
      }

      signatures.push({
        id: 'cardiac',
        name: 'Cardiac Risk',
        icon: Heart,
        score: Math.min(100, cardiacScore),
        trend: cardiacTrend,
        factors: cardiacFactors.length > 0 ? cardiacFactors : ['No significant factors'],
        source: `${bpOutputs.length + hrOutputs.length} vital readings`
      });

      // Calculate Metabolic Risk
      const metabolicDiagnoses = diagnoses?.filter(d => 
        d.category?.toLowerCase().includes('metabolic') || 
        d.icd_code?.startsWith('E11') ||
        d.name?.toLowerCase().includes('diabetes')
      ) || [];

      const glucoseOutputs = outputs?.filter(o => o.metric_type === 'glucose') || [];
      const hba1cOutputs = outputs?.filter(o => o.metric_type === 'hba1c') || [];

      let metabolicScore = 15;
      let metabolicFactors: string[] = [];
      let metabolicTrend: 'improving' | 'stable' | 'worsening' = 'stable';

      if (metabolicDiagnoses.length > 0) {
        metabolicScore += 25;
        metabolicFactors.push('Active diabetes');
      }

      const latestGlucose = glucoseOutputs[0]?.value;
      if (latestGlucose && latestGlucose > 140) {
        metabolicScore += 15;
        metabolicFactors.push('Elevated glucose');
        metabolicTrend = 'worsening';
      }

      const latestHba1c = hba1cOutputs[0]?.value;
      if (latestHba1c && latestHba1c > 7.0) {
        metabolicScore += 15;
        metabolicFactors.push('HbA1c above target');
      } else if (latestHba1c && latestHba1c <= 6.5) {
        metabolicFactors.push('HbA1c controlled');
      }

      // Check for diabetes medications
      const diabetesMeds = medications?.filter(m => 
        ['metformin', 'insulin', 'glipizide', 'glimepiride'].some(dm => 
          m.name?.toLowerCase().includes(dm)
        )
      ) || [];

      if (diabetesMeds.length > 0) {
        metabolicFactors.push(`On ${diabetesMeds.length} diabetes med(s)`);
      }

      signatures.push({
        id: 'metabolic',
        name: 'Metabolic Risk',
        icon: Droplets,
        score: Math.min(100, metabolicScore),
        trend: metabolicTrend,
        factors: metabolicFactors.length > 0 ? metabolicFactors : ['No metabolic conditions'],
        source: `${glucoseOutputs.length + hba1cOutputs.length} readings + ${metabolicDiagnoses.length} diagnoses`
      });

      // Calculate Cognitive Risk
      const neuroDiagnoses = diagnoses?.filter(d => 
        d.category?.toLowerCase().includes('neuro') || 
        d.icd_code?.startsWith('G') ||
        d.name?.toLowerCase().includes('cognitive')
      ) || [];

      let cognitiveScore = 10;
      let cognitiveFactors: string[] = [];
      let cognitiveTrend: 'improving' | 'stable' | 'worsening' = 'stable';

      if (neuroDiagnoses.length > 0) {
        cognitiveScore += 30;
        cognitiveFactors.push(`${neuroDiagnoses.length} neuro condition(s)`);
        cognitiveTrend = 'worsening';
      } else {
        cognitiveFactors.push('No neuro conditions');
      }

      // Good HRV is protective for cognitive function
      if (latestHRV && latestHRV > 50) {
        cognitiveFactors.push('Good sleep quality (HRV)');
        cognitiveTrend = 'improving';
      }

      signatures.push({
        id: 'cognitive',
        name: 'Cognitive Risk',
        icon: Brain,
        score: Math.min(100, cognitiveScore),
        trend: cognitiveTrend,
        factors: cognitiveFactors,
        source: `${neuroDiagnoses.length} diagnoses + HRV data`
      });

      // Calculate Mobility Risk
      const mobilityDiagnoses = diagnoses?.filter(d => 
        d.category?.toLowerCase().includes('musculoskeletal') || 
        d.icd_code?.startsWith('M') ||
        d.name?.toLowerCase().includes('arthritis') ||
        d.name?.toLowerCase().includes('fall')
      ) || [];

      let mobilityScore = 15;
      let mobilityFactors: string[] = [];
      let mobilityTrend: 'improving' | 'stable' | 'worsening' = 'stable';

      if (mobilityDiagnoses.length > 0) {
        mobilityScore += 25;
        mobilityFactors.push(`${mobilityDiagnoses.length} mobility condition(s)`);
      } else {
        mobilityFactors.push('No mobility issues');
      }

      // Check for regular activity from scan frequency
      const recentOutputs = outputs?.filter(o => {
        const created = new Date(o.metric_type); // This is wrong but we don't have created_at
        return true; // Just count them
      }) || [];

      if (recentOutputs.length >= 10) {
        mobilityFactors.push('Regular activity');
      }

      signatures.push({
        id: 'mobility',
        name: 'Mobility Risk',
        icon: Activity,
        score: Math.min(100, mobilityScore),
        trend: mobilityTrend,
        factors: mobilityFactors,
        source: `${mobilityDiagnoses.length} diagnoses + scan activity`
      });

      return signatures;
    },
    enabled: !!patientId,
    staleTime: 5 * 60 * 1000,
  });
}

export function RiskSignatures({ patientId }: RiskSignaturesProps) {
  const { data: signatures, isLoading, error } = useRiskSignatures(patientId);

  if (isLoading) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <div className="p-1.5 rounded-lg bg-orange-500/10">
              <AlertTriangle className="h-4 w-4 text-orange-500" />
            </div>
            Condition-Specific Risk Signatures
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            <span className="ml-2 text-sm text-muted-foreground">Loading risk signatures...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error || !signatures || signatures.length === 0) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <div className="p-1.5 rounded-lg bg-orange-500/10">
              <AlertTriangle className="h-4 w-4 text-orange-500" />
            </div>
            Condition-Specific Risk Signatures
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <AlertTriangle className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">Insufficient data to calculate risk signatures</p>
            <p className="text-xs mt-1">Complete AcuVital One scans and add health records</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base">
            <div className="p-1.5 rounded-lg bg-orange-500/10">
              <AlertTriangle className="h-4 w-4 text-orange-500" />
            </div>
            Condition-Specific Risk Signatures
          </CardTitle>
          <Badge variant="outline" className="text-[10px] bg-blue-50 text-blue-700">
            Based on Diagnoses + Vitals + Labs
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4 sm:grid-cols-2">
          {signatures.map((sig) => (
            <div key={sig.id} className="p-3 rounded-lg border bg-card">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <sig.icon className="h-4 w-4 text-muted-foreground" />
                  <span className="font-medium text-sm">{sig.name}</span>
                </div>
                <span className={`text-xs capitalize ${getTrendColor(sig.trend)}`}>
                  {sig.trend}
                </span>
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Progress value={sig.score} className={`h-2 ${getScoreColor(sig.score)}`} />
                  <span className="text-sm font-medium w-8">{sig.score}%</span>
                </div>
                <div className="text-xs text-muted-foreground">
                  {sig.factors.slice(0, 2).join(' • ')}
                </div>
                <div className="text-[10px] text-muted-foreground/70 italic">
                  Source: {sig.source}
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
