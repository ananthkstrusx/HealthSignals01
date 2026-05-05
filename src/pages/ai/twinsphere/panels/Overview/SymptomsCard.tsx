import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Stethoscope } from "lucide-react";
import { TwinState } from "../../types/TwinState";
export function SymptomsCard({ twinState }: { twinState: TwinState }) {
  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="pb-2"><CardTitle className="text-sm font-medium flex items-center gap-2"><Stethoscope className="h-4 w-4 text-red-400" />Symptoms</CardTitle></CardHeader>
      <CardContent><div className="text-xs text-muted-foreground">{twinState.symptoms.recentSymptoms.length} recent symptoms</div></CardContent>
    </Card>
  );
}
