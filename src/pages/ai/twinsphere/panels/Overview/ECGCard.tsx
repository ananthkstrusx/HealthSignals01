import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Activity } from "lucide-react";
import { TwinState } from "../../types/TwinState";

interface ECGCardProps { twinState: TwinState; }
export function ECGCard({ twinState }: ECGCardProps) {
  const { ecg } = twinState;
  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <Activity className="h-4 w-4 text-green-500" />ECG Analysis
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          <div className="flex justify-between"><span className="text-xs text-muted-foreground">Rhythm</span><span className="font-semibold text-sm">{ecg.rhythm ?? 'Normal Sinus'}</span></div>
          <div className="flex justify-between"><span className="text-xs text-muted-foreground">QRS</span><span className="font-semibold">{ecg.qrsWidth ?? '--'} ms</span></div>
        </div>
      </CardContent>
    </Card>
  );
}
