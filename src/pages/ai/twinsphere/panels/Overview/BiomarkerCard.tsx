import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Droplets } from "lucide-react";
import { TwinState } from "../../types/TwinState";

interface BiomarkerCardProps {
  twinState: TwinState;
}

export function BiomarkerCard({ twinState }: BiomarkerCardProps) {
  const { biomarkers } = twinState;
  const hasData = biomarkers.hemoglobin !== null || biomarkers.glucose !== null;

  // Normalize confidence: if > 1, assume it's already a percentage; if <= 1, multiply by 100
  const normalizedConfidence = biomarkers.confidence > 1 
    ? Math.min(100, Math.round(biomarkers.confidence)) 
    : Math.round(biomarkers.confidence * 100);

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Droplets className="h-4 w-4 text-blue-500" />
            Biomarkers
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
              <span className="text-xs text-muted-foreground">Hemoglobin</span>
              <span className="font-semibold">{biomarkers.hemoglobin?.toFixed(1) ?? '--'} g/dL</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-xs text-muted-foreground">Glucose</span>
              <span className="font-semibold">{biomarkers.glucose?.toFixed(0) ?? '--'} mg/dL</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-xs text-muted-foreground">HbA1c</span>
              <span className="font-semibold">{biomarkers.hba1c?.toFixed(1) ?? '--'}%</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-xs text-muted-foreground">Cholesterol</span>
              <span className="font-semibold">{biomarkers.cholesterol?.toFixed(0) ?? '--'} mg/dL</span>
            </div>
            {biomarkers.lastUpdated && (
              <div className="text-xs text-muted-foreground pt-2 border-t">
                Updated: {new Date(biomarkers.lastUpdated).toLocaleTimeString()}
              </div>
            )}
          </div>
        ) : (
          <div className="text-center py-4">
            <Droplets className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
            <p className="text-xs text-muted-foreground">No biomarker data</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
