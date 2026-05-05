import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Scan } from "lucide-react";
import { TwinState } from "../../types/TwinState";
export function DermatologyCard({ twinState }: { twinState: TwinState }) {
  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="pb-2"><CardTitle className="text-sm font-medium flex items-center gap-2"><Scan className="h-4 w-4 text-pink-500" />Dermatology</CardTitle></CardHeader>
      <CardContent><div className="text-xs text-muted-foreground">{twinState.dermatology.conditions.length} conditions tracked</div></CardContent>
    </Card>
  );
}
