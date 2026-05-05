import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Smile } from "lucide-react";
import { TwinState } from "../../types/TwinState";
export function WellbeingCard({ twinState }: { twinState: TwinState }) {
  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="pb-2"><CardTitle className="text-sm font-medium flex items-center gap-2"><Smile className="h-4 w-4 text-yellow-500" />Wellbeing</CardTitle></CardHeader>
      <CardContent><div className="space-y-2"><div className="flex justify-between"><span className="text-xs text-muted-foreground">Score</span><span className="font-semibold">{twinState.wellbeing.overallScore ?? '--'}/100</span></div></div></CardContent>
    </Card>
  );
}
