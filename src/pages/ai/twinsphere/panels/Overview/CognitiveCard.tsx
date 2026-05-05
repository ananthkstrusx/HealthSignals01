import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Brain } from "lucide-react";
import { TwinState } from "../../types/TwinState";
export function CognitiveCard({ twinState }: { twinState: TwinState }) {
  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="pb-2"><CardTitle className="text-sm font-medium flex items-center gap-2"><Brain className="h-4 w-4 text-purple-500" />Cognitive</CardTitle></CardHeader>
      <CardContent><div className="space-y-2"><div className="flex justify-between"><span className="text-xs text-muted-foreground">MMSE</span><span className="font-semibold">{twinState.cognitive.mmseScore ?? '--'}/30</span></div></div></CardContent>
    </Card>
  );
}
