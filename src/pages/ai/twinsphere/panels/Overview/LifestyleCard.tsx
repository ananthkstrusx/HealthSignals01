import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Moon } from "lucide-react";
import { TwinState } from "../../types/TwinState";
export function LifestyleCard({ twinState }: { twinState: TwinState }) {
  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="pb-2"><CardTitle className="text-sm font-medium flex items-center gap-2"><Moon className="h-4 w-4 text-blue-400" />Lifestyle</CardTitle></CardHeader>
      <CardContent><div className="space-y-2"><div className="flex justify-between"><span className="text-xs text-muted-foreground">Sleep</span><span className="font-semibold">{twinState.lifestyle.sleepQuality ?? '--'}/100</span></div></div></CardContent>
    </Card>
  );
}
