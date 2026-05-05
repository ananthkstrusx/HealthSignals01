import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Image } from "lucide-react";
import { TwinState } from "../../types/TwinState";
export function ImagingCard({ twinState }: { twinState: TwinState }) {
  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="pb-2"><CardTitle className="text-sm font-medium flex items-center gap-2"><Image className="h-4 w-4 text-indigo-500" />Imaging</CardTitle></CardHeader>
      <CardContent><div className="text-xs text-muted-foreground">{twinState.imaging.recentScans.length} recent scans</div></CardContent>
    </Card>
  );
}
