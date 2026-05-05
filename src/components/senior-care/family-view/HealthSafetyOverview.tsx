import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Activity, Heart, Droplet, Wind, Thermometer, AlertTriangle, Loader2, CheckCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { useEnhancedVitals } from '@/hooks/biomarkers/useEnhancedVitals';
import { useAdvancedBiomarkers } from '@/hooks/biomarkers/useAdvancedBiomarkers';
import { useSeniorHealthAlerts } from '@/hooks/useSeniorHealthAlerts';

interface HealthSafetyOverviewProps {
  seniorId?: string;
}

export const HealthSafetyOverview: React.FC<HealthSafetyOverviewProps> = ({ seniorId }) => {
  const { readings: vitalReadings, isLoading: vitalsLoading } = useEnhancedVitals(seniorId);
  const { readings: biomarkerReadings, isLoading: biomarkersLoading } = useAdvancedBiomarkers(seniorId);
  const { alerts, isLoading: alertsLoading } = useSeniorHealthAlerts(seniorId);
  
  const latestVitals = vitalReadings[0];
  const latestBiomarkers = biomarkerReadings[0];
  const isLoading = vitalsLoading || biomarkersLoading;
  
  const hasVitalsData = !!latestVitals;
  const hasBiomarkersData = !!latestBiomarkers;
  
  const vitals = [
    { 
      label: 'Heart Rate', 
      value: latestVitals?.heart_rate?.toFixed(0), 
      unit: 'bpm', 
      icon: Heart, 
      status: 'normal',
      hasData: !!latestVitals?.heart_rate
    },
    { 
      label: 'Blood Pressure', 
      value: latestVitals?.blood_pressure_systolic && latestVitals?.blood_pressure_diastolic
        ? `${latestVitals.blood_pressure_systolic.toFixed(0)}/${latestVitals.blood_pressure_diastolic.toFixed(0)}`
        : undefined,
      unit: 'mmHg', 
      icon: Activity, 
      status: 'normal',
      hasData: !!(latestVitals?.blood_pressure_systolic && latestVitals?.blood_pressure_diastolic)
    },
    { 
      label: 'Oxygen', 
      value: latestVitals?.oxygen_saturation?.toFixed(0), 
      unit: '%', 
      icon: Wind, 
      status: 'normal',
      hasData: !!latestVitals?.oxygen_saturation
    },
    { 
      label: 'Temperature', 
      value: latestVitals?.body_temperature?.toFixed(1), 
      unit: '°F', 
      icon: Thermometer, 
      status: 'normal',
      hasData: !!latestVitals?.body_temperature
    },
    { 
      label: 'Glucose', 
      value: latestBiomarkers?.blood_glucose?.toFixed(0), 
      unit: 'mg/dL', 
      icon: Droplet, 
      status: 'normal',
      hasData: !!latestBiomarkers?.blood_glucose
    },
    { 
      label: 'HbA1c', 
      value: latestBiomarkers?.hba1c?.toFixed(1), 
      unit: '%', 
      icon: Activity, 
      status: 'normal',
      hasData: !!latestBiomarkers?.hba1c
    },
  ];

  const getAlertBgClass = (type: 'info' | 'warning' | 'critical') => {
    switch (type) {
      case 'critical':
        return 'bg-destructive/10 border-destructive/30';
      case 'warning':
        return 'bg-amber-50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800';
      default:
        return 'bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800';
    }
  };

  return (
    <Card>
      <CardHeader className="pb-3 md:pb-4">
        <CardTitle className="text-base md:text-lg flex items-center gap-2">
          <Activity className="h-4 w-4 md:h-5 md:w-5" />
          Health & Safety Overview
        </CardTitle>
        <CardDescription className="text-xs md:text-sm">
          Real-time health monitoring and alerts
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Vitals Grid */}
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : !hasVitalsData && !hasBiomarkersData ? (
          <div className="text-center py-8 text-muted-foreground">
            <Activity className="h-12 w-12 mx-auto mb-3 opacity-30" />
            <p className="text-sm">No health readings available yet.</p>
            <p className="text-xs mt-1">Complete a health scan to see vitals.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2 md:gap-4">
            {vitals.map((vital) => {
              const Icon = vital.icon;
              return (
                <div
                  key={vital.label}
                  className="p-3 md:p-4 rounded-lg border bg-card hover:bg-accent/50 transition-colors"
                >
                  <div className="flex items-center gap-2 mb-2">
                    <Icon className="h-3 w-3 md:h-4 md:w-4 text-primary" />
                    <span className="text-xs md:text-sm text-muted-foreground">
                      {vital.label}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-1">
                    {vital.hasData ? (
                      <>
                        <span className="text-lg md:text-2xl font-bold">
                          {vital.value}
                        </span>
                        <span className="text-xs md:text-sm text-muted-foreground">
                          {vital.unit}
                        </span>
                      </>
                    ) : (
                      <span className="text-sm text-muted-foreground italic">
                        No data
                      </span>
                    )}
                  </div>
                  {vital.hasData && (
                    <Badge 
                      variant={vital.status === 'normal' ? 'default' : 'destructive'} 
                      className="mt-2 text-xs"
                    >
                      {vital.status}
                    </Badge>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Alerts Section */}
        <div className="space-y-2">
          <h4 className="text-sm md:text-base font-semibold flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" />
            Recent Alerts
          </h4>
          {alertsLoading ? (
            <div className="flex items-center justify-center py-4">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : alerts.length === 0 ? (
            <div className="p-3 rounded-lg border bg-emerald-50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800">
              <div className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-emerald-600" />
                <p className="text-xs md:text-sm text-emerald-700 dark:text-emerald-300">
                  No recent alerts - all vitals appear normal
                </p>
              </div>
            </div>
          ) : (
            alerts.map((alert) => (
              <div
                key={alert.id}
                className={`p-3 rounded-lg border ${getAlertBgClass(alert.type)}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs md:text-sm">{alert.message}</p>
                  <span className="text-xs text-muted-foreground whitespace-nowrap">
                    {alert.time}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
};
