import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Activity, Heart, Droplets, Thermometer, TrendingUp } from 'lucide-react';
import { 
  interpretBloodPressure, 
  interpretHeartRate, 
  interpretBloodOxygen, 
  interpretRespiratoryRate,
  interpretHRV,
  interpretHemoglobin,
  interpretHbA1c,
  interpretTotalCholesterol,
  interpretBloodGlucose
} from '@/utils/vitalInterpretation';

interface SummaryDashboardProps {
  readings: any;
  className?: string;
}

export const SummaryDashboard: React.FC<SummaryDashboardProps> = ({ readings, className = "" }) => {
  if (!readings) return null;

  const vitals = readings.vitals || {};
  const biomarkers = readings.biomarkers || {};

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'normal': return 'bg-green-100 text-green-800 border-green-200';
      case 'elevated': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'high': return 'bg-red-100 text-red-800 border-red-200';
      case 'low': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'critical': return 'bg-red-100 text-red-900 border-red-300';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const vitalsSummary = [
    {
      label: 'Heart Rate',
      value: vitals.heart_rate || vitals.pulse,
      unit: 'bpm',
      icon: Heart,
      interpretation: vitals.heart_rate ? interpretHeartRate(vitals.heart_rate) : null
    },
    {
      label: 'Blood Pressure',
      value: vitals.systolic_bp && vitals.diastolic_bp ? `${vitals.systolic_bp}/${vitals.diastolic_bp}` : null,
      unit: 'mmHg',
      icon: Activity,
      interpretation: vitals.systolic_bp && vitals.diastolic_bp ? interpretBloodPressure(vitals.systolic_bp, vitals.diastolic_bp) : null
    },
    {
      label: 'SpO₂',
      value: vitals.spo2 || vitals.blood_oxygen,
      unit: '%',
      icon: Droplets,
      interpretation: vitals.spo2 ? interpretBloodOxygen(vitals.spo2) : null
    },
    {
      label: 'Respiration',
      value: vitals.respiratory_rate || vitals.respiration,
      unit: 'rpm',
      icon: TrendingUp,
      interpretation: vitals.respiratory_rate ? interpretRespiratoryRate(vitals.respiratory_rate) : null
    },
    {
      label: 'HRV',
      value: vitals.hrv,
      unit: 'ms',
      icon: Heart,
      interpretation: vitals.hrv ? interpretHRV(vitals.hrv) : null
    }
  ];

  const biomarkersSummary = [
    {
      label: 'Hemoglobin',
      value: biomarkers.hemoglobin,
      unit: 'g/dL',
      interpretation: biomarkers.hemoglobin ? interpretHemoglobin(biomarkers.hemoglobin) : null
    },
    {
      label: 'HbA1c',
      value: biomarkers.hba1c,
      unit: '%',
      interpretation: biomarkers.hba1c ? interpretHbA1c(biomarkers.hba1c) : null
    },
    {
      label: 'Total Cholesterol',
      value: biomarkers.total_cholesterol || biomarkers.totalChol,
      unit: 'mg/dL',
      interpretation: biomarkers.total_cholesterol ? interpretTotalCholesterol(biomarkers.total_cholesterol) : null
    },
    {
      label: 'Blood Glucose',
      value: biomarkers.blood_glucose || biomarkers.glucose,
      unit: 'mg/dL',
      interpretation: biomarkers.blood_glucose ? interpretBloodGlucose(biomarkers.blood_glucose) : null
    }
  ];

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Vitals Summary */}
      <Card className="border-united-blue-light">
        <CardHeader className="bg-united-blue-muted/10">
          <CardTitle className="flex items-center gap-2 text-united-navy">
            <Activity className="h-5 w-5 text-united-gold" />
            Vital Signs Summary
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {vitalsSummary.map((vital, index) => {
              if (!vital.value) return null;
              const Icon = vital.icon;
              
              return (
                <div key={index} className="p-4 border border-united-blue-light rounded-lg bg-background hover:border-united-gold transition-colors">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Icon className="h-4 w-4 text-united-navy" />
                      <span className="text-sm font-medium text-united-navy">{vital.label}</span>
                    </div>
                    {vital.interpretation && (
                      <Badge 
                        variant="outline" 
                        className={getStatusColor(vital.interpretation.status)}
                      >
                        {vital.interpretation.status}
                      </Badge>
                    )}
                  </div>
                  <div className="text-2xl font-bold text-united-navy">
                    {vital.value} <span className="text-sm text-muted-foreground">{vital.unit}</span>
                  </div>
                  {vital.interpretation && (
                    <p className="text-xs text-muted-foreground mt-1">
                      {vital.interpretation.message}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Biomarkers Summary */}
      <Card className="border-united-blue-light">
        <CardHeader className="bg-united-blue-muted/10">
          <CardTitle className="flex items-center gap-2 text-united-navy">
            <Thermometer className="h-5 w-5 text-united-gold" />
            Biomarkers Summary
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {biomarkersSummary.map((biomarker, index) => {
              if (!biomarker.value) return null;
              
              return (
                <div key={index} className="p-4 border border-united-blue-light rounded-lg bg-background hover:border-united-gold transition-colors">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-united-navy">{biomarker.label}</span>
                    {biomarker.interpretation && (
                      <Badge 
                        variant="outline" 
                        className={getStatusColor(biomarker.interpretation.status)}
                      >
                        {biomarker.interpretation.status}
                      </Badge>
                    )}
                  </div>
                  <div className="text-2xl font-bold text-united-navy">
                    {biomarker.value} <span className="text-sm text-muted-foreground">{biomarker.unit}</span>
                  </div>
                  {biomarker.interpretation && (
                    <p className="text-xs text-muted-foreground mt-1">
                      {biomarker.interpretation.message}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Circadian and Risk Summary */}
      {readings.risk_scores && (
        <Card className="border-united-blue-light">
          <CardHeader className="bg-united-blue-muted/10">
            <CardTitle className="text-united-navy">Risk Assessment & Circadian Analysis</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {Object.entries(readings.risk_scores).map(([key, value]) => (
                <div key={key} className="p-4 border border-united-blue-light rounded-lg bg-background hover:border-united-gold transition-colors">
                  <span className="text-sm font-medium capitalize text-united-navy">{key.replace('_', ' ')}</span>
                  <div className="text-xl font-bold mt-1 text-united-navy">
                    {typeof value === 'number' ? value.toFixed(1) : String(value)}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};