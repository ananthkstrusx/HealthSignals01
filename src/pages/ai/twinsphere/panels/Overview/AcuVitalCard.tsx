import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Heart } from "lucide-react";
import { TwinState } from "../../types/TwinState";

interface AcuVitalCardProps {
  twinState: TwinState;
}

export function AcuVitalCard({ twinState }: AcuVitalCardProps) {
  const { vitals } = twinState;
  const hasData = vitals.heartRate !== null || vitals.spo2 !== null;

  // Normalize confidence: if > 1, assume it's already a percentage; if <= 1, multiply by 100
  const normalizedConfidence = vitals.confidence > 1 
    ? Math.min(100, Math.round(vitals.confidence)) 
    : Math.round(vitals.confidence * 100);

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Heart className="h-4 w-4 text-red-500" />
            AcuVital One (Vitals & Biomarkers)
          </CardTitle>
          <Badge variant={normalizedConfidence >= 70 ? "default" : "secondary"} className="text-xs">
            {normalizedConfidence}%
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        {hasData ? (
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-xs text-muted-foreground">Heart Rate</span>
              <span className="font-semibold">{vitals.heartRate ?? '--'} bpm</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-xs text-muted-foreground">SpO₂</span>
              <span className="font-semibold">{vitals.spo2 ?? '--'}%</span>
            </div>
            {vitals.bloodPressure && (
              <div className="flex justify-between items-center">
                <span className="text-xs text-muted-foreground">Blood Pressure</span>
                <span className="font-semibold">
                  {Math.round(vitals.bloodPressure.systolic)}/{Math.round(vitals.bloodPressure.diastolic)}
                </span>
              </div>
            )}
            <div className="flex justify-between items-center">
              <span className="text-xs text-muted-foreground">HRV</span>
              <span className="font-semibold">{vitals.hrv != null ? Math.round(vitals.hrv) : '--'} ms</span>
            </div>
            {vitals.lastUpdated && (
              <div className="text-xs text-muted-foreground pt-2 border-t">
                Updated: {new Date(vitals.lastUpdated).toLocaleTimeString()}
              </div>
            )}
          </div>
        ) : (
          <div className="text-center py-4">
            <Heart className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
            <p className="text-xs text-muted-foreground">No vital data available</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
