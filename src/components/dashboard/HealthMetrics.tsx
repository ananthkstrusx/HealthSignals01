
import React from 'react';
import { 
  Card, 
  CardContent
} from "@/components/ui/card";
import { Skeleton } from '@/components/ui/skeleton';

interface HealthMetricsProps {
  latestReading: any;
  isLoading: boolean;
}

const HealthMetrics: React.FC<HealthMetricsProps> = ({ latestReading, isLoading }) => {
  const formatValue = (value: any) => {
    if (value === null || value === undefined) return "N/A";
    if (typeof value === 'number') return value.toFixed(1);
    return value;
  };

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {[...Array(6)].map((_, i) => (
          <Card key={i} className="p-4">
            <Skeleton className="h-4 w-24 mb-2" />
            <Skeleton className="h-8 w-16" />
          </Card>
        ))}
      </div>
    );
  }

  // If no reading is available
  if (!latestReading) {
    return (
      <div className="text-center py-4 text-muted-foreground">
        <p>No health metrics available. Generate sample data to see your metrics.</p>
      </div>
    );
  }

  const metrics = [
    { name: "Heart Rate", value: latestReading.vitals?.heartRate, unit: "bpm" },
    { name: "Systolic BP", value: latestReading.vitals?.systolicBP, unit: "mmHg" },
    { name: "Diastolic BP", value: latestReading.vitals?.diastolicBP, unit: "mmHg" },
    { name: "Respiratory Rate", value: latestReading.vitals?.respiratoryRate, unit: "rpm" },
    { name: "BMI", value: latestReading.vitals?.bmi, unit: "" },
    { name: "Blood Oxygen", value: latestReading.vitals?.bloodOxygen, unit: "%" },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
      {metrics.map((metric, index) => (
        <Card key={index} className="bg-muted/30">
          <CardContent className="pt-4">
            <div className="text-sm font-medium text-muted-foreground mb-1">{metric.name}</div>
            <div className="text-2xl font-bold">{formatValue(metric.value)} <span className="text-sm font-normal text-muted-foreground">{metric.unit}</span></div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

export default HealthMetrics;
