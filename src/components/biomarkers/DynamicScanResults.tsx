
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { AlertTriangle, Activity, Heart, Droplets, Thermometer, Wind, Zap, Info } from 'lucide-react';
import { getParameterRange, isParameterOutOfRange } from '@/utils/biomarkerRanges';
import { RedFlagIndicator } from './RedFlagIndicator';
import { getTooltip } from '@/utils/biomarkerTooltips';
import { HypertensiveCrisisAlert } from './HypertensiveCrisisAlert';

interface DynamicScanResultsProps {
  data: {
    duration: number;
    confidence: number;
    vitals: {
      bloodPressure: { systolic: number; diastolic: number };
      heartRate: number;
      pulse: number;
      hrv: number;
      spO2: number;
      temperature: number;
    };
    biomarkers: {
      hemoglobin: number;
      hbA1c: number;
      totalCholesterol: number;
      glucose: number;
      bilirubin: number;
      hydration: number;
    };
    riskScores: {
      cardiac: number;
      cardiovascular: number;
      diabetes: number;
      metabolic: number;
      overall: number;
    };
  };
  onSave: () => void;
  isComplete: boolean;
}

export const DynamicScanResults: React.FC<DynamicScanResultsProps> = ({
  data,
  onSave,
  isComplete
}) => {
  const getRiskColor = (score: number) => {
    if (score <= 20) return 'bg-green-100 text-green-800 border-green-200';
    if (score <= 40) return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    if (score <= 60) return 'bg-orange-100 text-orange-800 border-orange-200';
    return 'bg-red-100 text-red-800 border-red-200';
  };

  const checkVitalFlag = (parameterName: string, value: number, parameterType: 'vital' | 'biomarker') => {
    const range = getParameterRange(parameterName, parameterType);
    if (!range) return { isFlagged: false, reason: '' };
    
    const isOutOfRange = value < range.min || value > range.max;
    const reason = isOutOfRange 
      ? `${value} ${range.unit} (Normal: ${range.min}-${range.max} ${range.unit})`
      : '';
    
    return { isFlagged: isOutOfRange, reason };
  };

  const VitalCard = ({ icon: Icon, title, value, unit, parameterName, parameterType, tooltipKey }: {
    icon: React.ComponentType<any>;
    title: string;
    value: number;
    unit: string;
    parameterName: string;
    parameterType: 'vital' | 'biomarker';
    tooltipKey: string;
  }) => {
    const flag = checkVitalFlag(parameterName, value, parameterType);
    const tooltip = getTooltip(tooltipKey);
    
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg hover:bg-muted/50 transition-colors cursor-help">
              <div className="flex items-center gap-2">
                <div>
                  <Icon className="h-4 w-4 text-primary" />
                </div>
                <span className="text-sm font-medium">{title}</span>
                <Info className="h-3 w-3 text-muted-foreground" />
                {flag.isFlagged && (
                  <RedFlagIndicator 
                    isFlagged={true} 
                    flagReason={flag.reason}
                    size="sm"
                  />
                )}
              </div>
              <span className="text-sm font-semibold">
                {typeof value === 'number' ? value.toFixed(1) : value} {unit}
              </span>
            </div>
          </TooltipTrigger>
          <TooltipContent className="max-w-xs">
            <p className="font-semibold mb-1">{tooltip.title}</p>
            <p className="text-sm text-muted-foreground">{tooltip.description}</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  };

  return (
    <div className="mt-8 space-y-6">
      {/* Hypertensive Crisis Alert - Show at top if critical */}
      <HypertensiveCrisisAlert 
        systolic={data.vitals.bloodPressure.systolic} 
        diastolic={data.vitals.bloodPressure.diastolic}
      />

      {/* Scan Summary Header */}
      <Card className="border-green-200 bg-green-50">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg text-green-800 flex items-center gap-2">
            <Activity className="h-5 w-5" />
            60-Second Spectral Analysis Complete
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-green-700">{data.duration}s</div>
              <div className="text-sm text-green-600">Scan Duration</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-700">{data.confidence.toFixed(1)}%</div>
              <div className="text-sm text-green-600">Confidence</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Vitals Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Heart className="h-5 w-5 text-red-500" />
            Vital Signs
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <VitalCard
            icon={Heart}
            title="Blood Pressure"
            value={data.vitals.bloodPressure.systolic}
            unit={`/${data.vitals.bloodPressure.diastolic.toFixed(1)} mmHg`}
            parameterName="blood_pressure_systolic"
            parameterType="vital"
            tooltipKey="bloodPressure"
          />
          <VitalCard
            icon={Activity}
            title="Heart Rate"
            value={data.vitals.heartRate}
            unit="bpm"
            parameterName="heart_rate"
            parameterType="vital"
            tooltipKey="heartRate"
          />
          <VitalCard
            icon={Wind}
            title="Respiration"
            value={data.vitals.pulse}
            unit="/min"
            parameterName="respiration_rate"
            parameterType="vital"
            tooltipKey="respirationRate"
          />
          <VitalCard
            icon={Zap}
            title="HRV"
            value={data.vitals.hrv}
            unit="ms"
            parameterName="hrv"
            parameterType="vital"
            tooltipKey="hrv"
          />
          <VitalCard
            icon={Droplets}
            title="SpO2"
            value={data.vitals.spO2}
            unit="%"
            parameterName="oxygen_saturation"
            parameterType="vital"
            tooltipKey="spO2"
          />
          <VitalCard
            icon={Thermometer}
            title="Temperature"
            value={data.vitals.temperature}
            unit="°F"
            parameterName="body_temperature"
            parameterType="vital"
            tooltipKey="temperature"
          />
        </CardContent>
      </Card>

      {/* Biomarkers Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-purple-500" />
            Biomarkers
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <VitalCard
            icon={Droplets}
            title="Hemoglobin"
            value={data.biomarkers.hemoglobin}
            unit="g/dL"
            parameterName="hemoglobin"
            parameterType="biomarker"
            tooltipKey="hemoglobin"
          />
          <VitalCard
            icon={Activity}
            title="HbA1c"
            value={data.biomarkers.hbA1c}
            unit="%"
            parameterName="hba1c"
            parameterType="biomarker"
            tooltipKey="hbA1c"
          />
          <VitalCard
            icon={Heart}
            title="Total Cholesterol"
            value={data.biomarkers.totalCholesterol}
            unit="mg/dL"
            parameterName="total_cholesterol"
            parameterType="biomarker"
            tooltipKey="totalCholesterol"
          />
          <VitalCard
            icon={Droplets}
            title="Blood Glucose"
            value={data.biomarkers.glucose}
            unit="mg/dL"
            parameterName="blood_glucose"
            parameterType="biomarker"
            tooltipKey="bloodGlucose"
          />
          <VitalCard
            icon={Activity}
            title="Bilirubin"
            value={data.biomarkers.bilirubin}
            unit="mg/dL"
            parameterName="bilirubin"
            parameterType="biomarker"
            tooltipKey="bilirubin"
          />
          <VitalCard
            icon={Droplets}
            title="Hydration"
            value={data.biomarkers.hydration}
            unit="%"
            parameterName="hydration_percentage"
            parameterType="vital"
            tooltipKey="hydration"
          />
        </CardContent>
      </Card>

      {/* Risk Scores Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-orange-500" />
            Risk Assessment
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-3">
            {Object.entries(data.riskScores).map(([key, value]) => {
              const tooltipKey = key === 'cardiac' ? 'cardiacRisk' :
                                key === 'cardiovascular' ? 'cardiovascularRisk' :
                                key === 'diabetes' ? 'diabetesRisk' :
                                key === 'metabolic' ? 'metabolicRisk' :
                                'overallHealthRisk';
              const tooltip = getTooltip(tooltipKey);
              
              return (
                <TooltipProvider key={key}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Badge
                        variant="outline"
                        className={`p-2 justify-between cursor-help ${getRiskColor(value)}`}
                      >
                        <span className="capitalize font-medium flex items-center gap-1">
                          {key.replace(/([A-Z])/g, ' $1').trim()}
                          <Info className="h-3 w-3" />
                        </span>
                        <span className="font-bold">{value.toFixed(1)}%</span>
                      </Badge>
                    </TooltipTrigger>
                    <TooltipContent className="max-w-xs">
                      <p className="font-semibold mb-1">{tooltip.title}</p>
                      <p className="text-sm text-muted-foreground">{tooltip.description}</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Save Results Button */}
      <div className="flex justify-center pt-4">
        <Button
          onClick={onSave}
          className="px-8 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-lg"
        >
          Save Results to Past Data
        </Button>
      </div>
    </div>
  );
};
