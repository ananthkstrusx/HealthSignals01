/**
 * LongitudinalBaselinePanel Component
 * Shows individual baseline trends using real clinical data from Health Data Management
 * No diagnostic outputs - observation only
 */

import { TrendingUp, Calendar, Activity, Heart, Wind, Thermometer, Droplets, Scale, Info } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { ClinicalVitalSigns, ClinicalMeasurements } from '@/hooks/useTwinSphereHealthData';
import { VitalFusionData } from '@/pages/ai/twinsphere/types/TwinState';

interface BaselineMetric {
  name: string;
  currentValue: number | null;
  baselineValue: number | null;
  unit: string;
  trend: 'up' | 'down' | 'stable';
  source: 'clinical' | 'ai';
}

interface LongitudinalBaselinePanelProps {
  clinicalVitals?: ClinicalVitalSigns;
  clinicalMeasurements?: ClinicalMeasurements;
  aiVitals?: VitalFusionData;
  metrics?: BaselineMetric[];
  baselineEstablishedDate?: Date | string;
  observationDays?: number;
  className?: string;
}

const getTrendIcon = (trend: 'up' | 'down' | 'stable') => {
  switch (trend) {
    case 'up': return '↑';
    case 'down': return '↓';
    default: return '→';
  }
};

const getRiskBand = (metricName: string, value: number | null): { band: string; color: string } => {
  if (value === null) return { band: 'No data', color: 'text-muted-foreground' };
  
  const name = metricName.toLowerCase();
  if (name.includes('heart') || name === 'resting hr') {
    if (value >= 60 && value <= 100) return { band: 'Normal', color: 'text-green-600' };
    if (value > 100 && value <= 110) return { band: 'Attention', color: 'text-amber-500' };
    return { band: 'Alert', color: 'text-destructive' };
  }
  if (name.includes('spo2') || name.includes('oxygen')) {
    if (value >= 95) return { band: 'Normal', color: 'text-green-600' };
    if (value >= 92) return { band: 'Attention', color: 'text-amber-500' };
    return { band: 'Alert', color: 'text-destructive' };
  }
  if (name.includes('hrv')) {
    if (value >= 30 && value <= 60) return { band: 'Normal', color: 'text-green-600' };
    if (value > 60) return { band: 'High', color: 'text-green-600' };
    return { band: 'Low', color: 'text-amber-500' };
  }
  if (name.includes('bp') || name.includes('systolic')) {
    if (value < 120) return { band: 'Normal', color: 'text-green-600' };
    if (value < 130) return { band: 'Elevated', color: 'text-amber-500' };
    return { band: 'High', color: 'text-destructive' };
  }
  return { band: 'Observed', color: 'text-muted-foreground' };
};

export const LongitudinalBaselinePanel = ({
  clinicalVitals,
  clinicalMeasurements,
  aiVitals,
  metrics,
  baselineEstablishedDate,
  observationDays = 30,
  className,
}: LongitudinalBaselinePanelProps) => {
  // Build metrics from clinical data if not provided
  const buildMetrics = (): BaselineMetric[] => {
    const builtMetrics: BaselineMetric[] = [];
    
    // Prioritize clinical data
    if (clinicalVitals?.heartRate) {
      builtMetrics.push({ name: 'Resting HR', currentValue: clinicalVitals.heartRate, baselineValue: clinicalVitals.heartRate, unit: 'bpm', trend: 'stable', source: 'clinical' });
    }
    if (clinicalVitals?.oxygenSaturation) {
      builtMetrics.push({ name: 'SpO2', currentValue: clinicalVitals.oxygenSaturation, baselineValue: clinicalVitals.oxygenSaturation, unit: '%', trend: 'stable', source: 'clinical' });
    }
    if (clinicalVitals?.bloodPressureSystolic) {
      builtMetrics.push({ name: 'Systolic BP', currentValue: clinicalVitals.bloodPressureSystolic, baselineValue: clinicalVitals.bloodPressureSystolic, unit: 'mmHg', trend: 'stable', source: 'clinical' });
    }
    if (clinicalMeasurements?.bmi) {
      builtMetrics.push({ name: 'BMI', currentValue: Number(clinicalMeasurements.bmi), baselineValue: Number(clinicalMeasurements.bmi), unit: 'kg/m²', trend: 'stable', source: 'clinical' });
    }

    // Fill gaps with AI data
    if (aiVitals && builtMetrics.length < 3) {
      if (!builtMetrics.find(m => m.name === 'Resting HR') && aiVitals.heartRate) {
        builtMetrics.push({ name: 'Resting HR', currentValue: aiVitals.heartRate, baselineValue: aiVitals.heartRate, unit: 'bpm', trend: 'stable', source: 'ai' });
      }
      if (!builtMetrics.find(m => m.name === 'SpO2') && aiVitals.spo2) {
        builtMetrics.push({ name: 'SpO2', currentValue: aiVitals.spo2, baselineValue: aiVitals.spo2, unit: '%', trend: 'stable', source: 'ai' });
      }
      if (!builtMetrics.find(m => m.name === 'HRV') && aiVitals.hrv) {
        builtMetrics.push({ name: 'HRV', currentValue: aiVitals.hrv, baselineValue: aiVitals.hrv, unit: 'ms', trend: 'stable', source: 'ai' });
      }
    }

    return builtMetrics;
  };

  const displayMetrics = metrics || buildMetrics();
  const hasClinicalData = displayMetrics.some(m => m.source === 'clinical');
  
  const establishedDate = baselineEstablishedDate 
    ? new Date(baselineEstablishedDate).toLocaleDateString()
    : clinicalVitals?.lastUpdated 
      ? new Date(clinicalVitals.lastUpdated).toLocaleDateString()
      : 'Building...';

  return (
    <Card className={cn("border-border/50", className)}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-primary" />
            Longitudinal Baseline
          </CardTitle>
          <div className="flex items-center gap-2">
            {hasClinicalData && (
              <Badge variant="default" className="text-xs bg-green-500/10 text-green-600 border-green-500/30">
                Clinical
              </Badge>
            )}
            <Badge variant="outline" className="text-xs">
              <Calendar className="h-3 w-3 mr-1" />
              {observationDays}d
            </Badge>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          Baseline established: {establishedDate}
        </p>
      </CardHeader>
      <CardContent className="space-y-3">
        {displayMetrics.length === 0 ? (
          <div className="text-center py-6 text-muted-foreground">
            <Info className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No baseline data available</p>
            <p className="text-xs mt-1">Add data via Health Data Management</p>
          </div>
        ) : (
          displayMetrics.map((metric, index) => {
            const riskBand = getRiskBand(metric.name, metric.currentValue);
            return (
              <div key={index} className="flex items-center justify-between py-2 border-b border-border/30 last:border-0">
                <div className="flex items-center gap-2">
                  <Activity className="h-3 w-3 text-muted-foreground" />
                  <span className="text-sm">{metric.name}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm">
                    <span className={cn("font-medium", riskBand.color)}>{riskBand.band}</span>
                    {metric.currentValue !== null && (
                      <span className="text-muted-foreground ml-1">(≈ {metric.currentValue} {metric.unit})</span>
                    )}
                  </span>
                  <Badge 
                    variant={metric.source === 'clinical' ? 'default' : 'secondary'} 
                    className={cn(
                      "text-xs",
                      metric.source === 'clinical' 
                        ? "bg-green-500/10 text-green-600 border-green-500/30" 
                        : "bg-blue-500/10 text-blue-600 border-blue-500/30"
                    )}
                  >
                    {metric.source === 'clinical' ? 'Clinical' : 'AI'}
                  </Badge>
                </div>
              </div>
            );
          })
        )}
        <p className="text-xs text-muted-foreground pt-2 italic">
          Observation only — consult physician for interpretation
        </p>
      </CardContent>
    </Card>
  );
};

export default LongitudinalBaselinePanel;
