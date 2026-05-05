import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Clock, TrendingUp, TrendingDown } from "lucide-react";

interface BioAgeCardProps {
  patientId: string;
}

export function BioAgeCard({ patientId }: BioAgeCardProps) {
  const chronologicalAge = 58;
  const biologicalAge = 54;
  const cardiacAge = 52;
  const ageDelta = biologicalAge - chronologicalAge;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <div className="p-1.5 rounded-lg bg-emerald-500/10">
            <Clock className="h-4 w-4 text-emerald-500" />
          </div>
          Biological Age Assessment
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-3 gap-4 text-center">
          <div className="p-3 rounded-lg bg-muted/50">
            <div className="text-2xl font-bold">{chronologicalAge}</div>
            <div className="text-xs text-muted-foreground">Chronological</div>
          </div>
          <div className="p-3 rounded-lg bg-green-500/10">
            <div className="text-2xl font-bold text-green-600">{biologicalAge}</div>
            <div className="text-xs text-muted-foreground">Biological</div>
            <div className="flex items-center justify-center gap-1 mt-1">
              <TrendingDown className="h-3 w-3 text-green-600" />
              <span className="text-xs text-green-600">{Math.abs(ageDelta)} yrs younger</span>
            </div>
          </div>
          <div className="p-3 rounded-lg bg-blue-500/10">
            <div className="text-2xl font-bold text-blue-600">{cardiacAge}</div>
            <div className="text-xs text-muted-foreground">Cardiac Age</div>
          </div>
        </div>
        
        <div className="mt-4 p-3 rounded-lg border">
          <div className="text-sm font-medium mb-1">Top Contributors</div>
          <div className="text-xs text-muted-foreground space-y-1">
            <div>✓ Regular physical activity (+2 yrs benefit)</div>
            <div>✓ Good HRV patterns (+1.5 yrs benefit)</div>
            <div>△ Sleep quality needs improvement (-0.5 yrs)</div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
