import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingDown, TrendingUp, Activity, Loader2, AlertTriangle, MinusCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

interface DiseaseProgressionCardProps {
  patientId: string;
}

interface ProgressionModel {
  condition: string;
  status: 'controlled' | 'improving' | 'worsening' | 'stable';
  projection: string;
  rationale: string;
  medications: string[];
  biomarkerTrend: 'up' | 'down' | 'stable';
  daysOfData: number;
}

// Calculate disease progression from real patient data
function useDiseaseProgression(patientId: string) {
  return useQuery({
    queryKey: ['disease-progression', patientId],
    queryFn: async (): Promise<ProgressionModel[]> => {
      if (!patientId) return [];

      // Get patient's active chronic conditions
      const { data: conditions } = await supabase
        .from('diagnoses')
        .select('name, category, status, diagnosed_on, icd_code')
        .eq('user_id', patientId)
        .eq('present', true);

      // Get relevant biomarker trends
      const { data: biomarkers } = await supabase
        .from('acuvital_outputs')
        .select('metric_type, value, created_at')
        .eq('user_id', patientId)
        .in('metric_type', ['hba1c', 'glucose', 'systolic_bp', 'diastolic_bp', 'cholesterol'])
        .order('created_at', { ascending: true });

      // Get active medications for context
      const { data: meds } = await supabase
        .from('medications')
        .select('name, dosage, frequency')
        .eq('user_id', patientId)
        .eq('active', true);

      const progressionModels: ProgressionModel[] = [];

      // Check for diabetes
      const hasDiabetes = conditions?.some(c => 
        c.name?.toLowerCase().includes('diabetes') || 
        c.icd_code?.startsWith('E11')
      );

      if (hasDiabetes) {
        const hba1cReadings = biomarkers?.filter(b => b.metric_type === 'hba1c') || [];
        const glucoseReadings = biomarkers?.filter(b => b.metric_type === 'glucose') || [];
        
        const diabetesMeds = meds?.filter(m => 
          ['metformin', 'insulin', 'glipizide', 'glimepiride', 'sitagliptin', 'empagliflozin']
            .some(dm => m.name?.toLowerCase().includes(dm))
        ) || [];

        let status: 'controlled' | 'improving' | 'worsening' | 'stable' = 'stable';
        let projection = 'Continue monitoring';
        let biomarkerTrend: 'up' | 'down' | 'stable' = 'stable';
        let rationale = '';

        const latestHba1c = hba1cReadings[hba1cReadings.length - 1]?.value;
        const previousHba1c = hba1cReadings.length > 1 ? hba1cReadings[hba1cReadings.length - 2]?.value : null;

        if (latestHba1c) {
          if (latestHba1c <= 6.5) {
            status = 'controlled';
            projection = 'Maintain current regimen';
            rationale = `HbA1c at ${latestHba1c}% is within target range.`;
          } else if (latestHba1c <= 7.5) {
            status = 'stable';
            projection = `HbA1c may reach ${(latestHba1c - 0.3).toFixed(1)}% in 3 months with adherence`;
            rationale = `Current HbA1c ${latestHba1c}% is slightly above target. `;
            if (diabetesMeds.length > 0) {
              rationale += `On ${diabetesMeds.map(m => m.name).join(', ')}.`;
            }
          } else {
            status = 'worsening';
            projection = 'Medication review recommended';
            rationale = `HbA1c at ${latestHba1c}% indicates suboptimal control.`;
            biomarkerTrend = 'up';
          }

          if (previousHba1c) {
            if (latestHba1c < previousHba1c - 0.3) {
              status = 'improving';
              biomarkerTrend = 'down';
              projection = `Projected HbA1c in 3 months: ${(latestHba1c - 0.4).toFixed(1)}% (current: ${latestHba1c}%)`;
              rationale = `HbA1c improved from ${previousHba1c}% to ${latestHba1c}%. `;
            } else if (latestHba1c > previousHba1c + 0.3) {
              status = 'worsening';
              biomarkerTrend = 'up';
              rationale = `HbA1c increased from ${previousHba1c}% to ${latestHba1c}%. `;
            }
          }
        } else {
          rationale = 'No HbA1c readings available. Complete an AcuVital One scan to track.';
        }

        // Calculate days of data
        const firstReading = hba1cReadings[0]?.created_at || glucoseReadings[0]?.created_at;
        const daysOfData = firstReading 
          ? Math.floor((Date.now() - new Date(firstReading).getTime()) / (1000 * 60 * 60 * 24))
          : 0;

        progressionModels.push({
          condition: 'Type 2 Diabetes',
          status,
          projection,
          rationale,
          medications: diabetesMeds.map(m => m.name || ''),
          biomarkerTrend,
          daysOfData
        });
      }

      // Check for hypertension
      const hasHypertension = conditions?.some(c => 
        c.name?.toLowerCase().includes('hypertension') || 
        c.icd_code?.startsWith('I10')
      );

      if (hasHypertension) {
        const bpReadings = biomarkers?.filter(b => 
          b.metric_type === 'systolic_bp' || b.metric_type === 'diastolic_bp'
        ) || [];
        
        const bpMeds = meds?.filter(m => 
          ['lisinopril', 'amlodipine', 'losartan', 'metoprolol', 'atenolol', 'hydrochlorothiazide']
            .some(bp => m.name?.toLowerCase().includes(bp))
        ) || [];

        const systolicReadings = bpReadings.filter(b => b.metric_type === 'systolic_bp');
        const latestSystolic = systolicReadings[systolicReadings.length - 1]?.value;
        const previousSystolic = systolicReadings.length > 1 
          ? systolicReadings[systolicReadings.length - 2]?.value 
          : null;

        let status: 'controlled' | 'improving' | 'worsening' | 'stable' = 'stable';
        let projection = 'Continue current management';
        let biomarkerTrend: 'up' | 'down' | 'stable' = 'stable';
        let rationale = '';

        if (latestSystolic) {
          if (latestSystolic < 120) {
            status = 'controlled';
            projection = 'Optimal BP - maintain regimen';
            rationale = `Systolic BP at ${latestSystolic} mmHg is within optimal range.`;
          } else if (latestSystolic < 130) {
            status = 'stable';
            projection = 'Target BP expected in 6 weeks with current regimen';
            rationale = `Systolic ${latestSystolic} mmHg is elevated but manageable.`;
          } else if (latestSystolic < 140) {
            status = 'stable';
            projection = 'May need medication adjustment';
            rationale = `Stage 1 hypertension (${latestSystolic} mmHg).`;
            if (bpMeds.length > 0) {
              rationale += ` Currently on ${bpMeds.map(m => m.name).join(', ')}.`;
            }
          } else {
            status = 'worsening';
            projection = 'Medication review urgently needed';
            rationale = `Stage 2 hypertension (${latestSystolic} mmHg) requires attention.`;
            biomarkerTrend = 'up';
          }

          if (previousSystolic) {
            if (latestSystolic < previousSystolic - 10) {
              status = 'improving';
              biomarkerTrend = 'down';
              rationale = `BP improved from ${previousSystolic} to ${latestSystolic} mmHg.`;
            } else if (latestSystolic > previousSystolic + 10) {
              status = 'worsening';
              biomarkerTrend = 'up';
              rationale = `BP increased from ${previousSystolic} to ${latestSystolic} mmHg.`;
            }
          }
        } else {
          rationale = 'No BP readings available. Complete an AcuVital One scan to track.';
        }

        const firstReading = systolicReadings[0]?.created_at;
        const daysOfData = firstReading 
          ? Math.floor((Date.now() - new Date(firstReading).getTime()) / (1000 * 60 * 60 * 24))
          : 0;

        progressionModels.push({
          condition: 'Hypertension',
          status,
          projection,
          rationale,
          medications: bpMeds.map(m => m.name || ''),
          biomarkerTrend,
          daysOfData
        });
      }

      return progressionModels;
    },
    enabled: !!patientId,
    staleTime: 5 * 60 * 1000,
  });
}

const getStatusBadge = (status: string) => {
  switch (status) {
    case 'controlled':
      return <Badge variant="outline" className="bg-green-500/10 text-green-600">Controlled</Badge>;
    case 'improving':
      return <Badge variant="outline" className="bg-blue-500/10 text-blue-600">Improving</Badge>;
    case 'worsening':
      return <Badge variant="outline" className="bg-red-500/10 text-red-600">Worsening</Badge>;
    default:
      return <Badge variant="outline" className="bg-yellow-500/10 text-yellow-600">Stable</Badge>;
  }
};

const getTrendIcon = (trend: 'up' | 'down' | 'stable') => {
  switch (trend) {
    case 'up':
      return <TrendingUp className="h-3.5 w-3.5 text-red-500" />;
    case 'down':
      return <TrendingDown className="h-3.5 w-3.5 text-green-500" />;
    default:
      return <MinusCircle className="h-3.5 w-3.5 text-muted-foreground" />;
  }
};

export function DiseaseProgressionCard({ patientId }: DiseaseProgressionCardProps) {
  const { data: progressionModels, isLoading, error } = useDiseaseProgression(patientId);

  if (isLoading) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <div className="p-1.5 rounded-lg bg-blue-500/10">
              <TrendingDown className="h-4 w-4 text-blue-500" />
            </div>
            Disease Progression Model
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-6">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            <span className="ml-2 text-sm text-muted-foreground">Building progression models...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error || !progressionModels || progressionModels.length === 0) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <div className="p-1.5 rounded-lg bg-blue-500/10">
              <TrendingDown className="h-4 w-4 text-blue-500" />
            </div>
            Disease Progression Model
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-6 text-muted-foreground">
            <Activity className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No chronic conditions to model</p>
            <p className="text-xs mt-1">Add diagnoses in your health records to enable progression tracking</p>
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
            <div className="p-1.5 rounded-lg bg-blue-500/10">
              <TrendingDown className="h-4 w-4 text-blue-500" />
            </div>
            Disease Progression Model
          </CardTitle>
          <Badge variant="outline" className="text-[10px] bg-purple-50 text-purple-700">
            Based on Diagnoses + Vitals
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {progressionModels.map((model, idx) => (
            <div key={idx} className="p-3 rounded-lg bg-muted/50">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">{model.condition}</span>
                  {getTrendIcon(model.biomarkerTrend)}
                </div>
                {getStatusBadge(model.status)}
              </div>
              
              <div className="text-xs text-muted-foreground mb-2">
                {model.projection}
              </div>

              {/* Rationale section */}
              <div className="mt-2 p-2 bg-blue-50 rounded border border-blue-100">
                <div className="text-[10px] font-medium text-blue-700 mb-1">Rationale</div>
                <div className="text-[11px] text-blue-600">
                  {model.rationale}
                </div>
              </div>

              {/* Medications */}
              {model.medications.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {model.medications.map((med, medIdx) => (
                    <Badge key={medIdx} variant="outline" className="text-[9px] bg-white">
                      {med}
                    </Badge>
                  ))}
                </div>
              )}

              {/* Data basis */}
              <div className="mt-2 text-[10px] text-muted-foreground/70 italic">
                Based on {model.daysOfData > 0 ? `${model.daysOfData}-day trend analysis` : 'latest readings'}
              </div>
            </div>
          ))}
          
          <div className="flex items-center gap-2 pt-2 text-xs text-muted-foreground">
            <Activity className="h-3.5 w-3.5" />
            <span>AI Estimate – Not for Diagnostics</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
