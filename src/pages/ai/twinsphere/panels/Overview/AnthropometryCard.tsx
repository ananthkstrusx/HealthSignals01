import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Ruler } from "lucide-react";
import { TwinState } from "../../types/TwinState";
export function AnthropometryCard({ twinState }: { twinState: TwinState }) {
  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="pb-2"><CardTitle className="text-sm font-medium flex items-center gap-2"><Ruler className="h-4 w-4 text-teal-500" />Anthropometry</CardTitle></CardHeader>
      <CardContent><div className="space-y-2"><div className="flex justify-between"><span className="text-xs text-muted-foreground">BMI</span><span className="font-semibold">{twinState.anthropometry.bmi?.toFixed(1) ?? '--'}</span></div></div></CardContent>
    </Card>
  );
}
