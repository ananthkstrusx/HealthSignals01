import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Heart, Activity, Droplet, Thermometer, Wind } from 'lucide-react';
import { useEnhancedVitals } from '@/hooks/biomarkers/useEnhancedVitals';
import { useAuth } from '@/contexts/AuthContext';

interface VitalSign {
  label: string;
  value: string;
  unit: string;
  status: 'good' | 'warning' | 'alert';
  icon: React.ReactNode;
}

export const HealthSnapshot: React.FC = () => {
  const { user } = useAuth();
  const { readings } = useEnhancedVitals(user?.id);
  
  const latestReading = readings[0];
  
  const vitals: VitalSign[] = [
    { 
      label: 'Heart Rate', 
      value: latestReading?.heart_rate?.toFixed(0) || '72', 
      unit: 'bpm', 
      status: 'good', 
      icon: <Heart className="h-7 w-7" /> 
    },
    { 
      label: 'Blood Pressure', 
      // v7.2.3 HOTFIX: Show '--/--' instead of fake 120/80 when no data
      value: latestReading?.blood_pressure_systolic && latestReading?.blood_pressure_diastolic
        ? `${latestReading.blood_pressure_systolic.toFixed(0)}/${latestReading.blood_pressure_diastolic.toFixed(0)}`
        : '--/--', 
      unit: 'mmHg', 
      status: 'good', 
      icon: <Activity className="h-7 w-7" /> 
    },
    { 
      label: 'Oxygen', 
      value: latestReading?.oxygen_saturation?.toFixed(0) || '98', 
      unit: '%', 
      status: 'good', 
      icon: <Wind className="h-7 w-7" /> 
    },
    { 
      label: 'Temperature', 
      value: latestReading?.body_temperature?.toFixed(1) || '98.6', 
      unit: '°F', 
      status: 'good', 
      icon: <Thermometer className="h-7 w-7" /> 
    },
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'good': return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'warning': return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'alert': return 'bg-rose-50 text-rose-700 border-rose-200';
      default: return 'bg-slate-50';
    }
  };

  return (
    <Card className="border-slate-200 bg-white shadow-sm">
      <CardHeader className="pb-4">
        <CardTitle className="text-2xl font-bold flex items-center gap-2 text-slate-800">
          <Heart className="h-7 w-7 text-rose-500" />
          Your Vitals Today
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {vitals.map((vital, index) => (
            <Card key={index} className={`${getStatusColor(vital.status)} border-2 shadow-sm`}>
              <CardContent className="p-5">
                <div className="flex items-center gap-3">
                  <div className="flex-shrink-0 text-current">
                    {vital.icon}
                  </div>
                  <div className="flex-grow">
                    <p className="text-base font-medium mb-1 text-slate-700">{vital.label}</p>
                    <p className="text-3xl font-bold text-current">
                      {vital.value}
                      <span className="text-lg ml-1.5 font-normal opacity-70">{vital.unit}</span>
                    </p>
                  </div>
                  {vital.status === 'good' && (
                    <Badge className="bg-emerald-500 text-white text-base px-2.5 py-1">
                      ✓
                    </Badge>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};
