import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Bandage } from "lucide-react";
import { TwinState } from "../../types/TwinState";
export function WoundCard({ twinState }: { twinState: TwinState }) {
  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="pb-2"><CardTitle className="text-sm font-medium flex items-center gap-2"><Bandage className="h-4 w-4 text-orange-500" />Wounds</CardTitle></CardHeader>
      <CardContent><div className="text-xs text-muted-foreground">{twinState.wounds.activeWounds} active wounds</div></CardContent>
    </Card>
  );
}
