import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Signal, Waves, Sun, Activity } from 'lucide-react';

export function SignalQualityPanel() {
  return (
    <div className="space-y-6">
      <Card className="border-primary/20 bg-primary/5">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-3">
            <Signal className="h-6 w-6 text-primary" />
            <div>
              <CardTitle className="text-lg">Signal Quality Analysis</CardTitle>
              <CardDescription>
                Detailed signal quality metrics from your scan
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="border-muted">
              <CardContent className="p-4 flex items-center gap-3">
                <Waves className="h-8 w-8 text-green-500" />
                <div>
                  <p className="text-sm text-muted-foreground">SNR</p>
                  <p className="text-lg font-semibold">-- dB</p>
                  <Badge variant="outline" className="text-xs mt-1">Signal-to-Noise</Badge>
                </div>
              </CardContent>
            </Card>
            <Card className="border-muted">
              <CardContent className="p-4 flex items-center gap-3">
                <Activity className="h-8 w-8 text-blue-500" />
                <div>
                  <p className="text-sm text-muted-foreground">Motion</p>
                  <p className="text-lg font-semibold">--</p>
                  <Badge variant="outline" className="text-xs mt-1">Stability</Badge>
                </div>
              </CardContent>
            </Card>
            <Card className="border-muted">
              <CardContent className="p-4 flex items-center gap-3">
                <Sun className="h-8 w-8 text-yellow-500" />
                <div>
                  <p className="text-sm text-muted-foreground">Lighting</p>
                  <p className="text-lg font-semibold">-- %</p>
                  <Badge variant="outline" className="text-xs mt-1">Quality</Badge>
                </div>
              </CardContent>
            </Card>
          </div>
          <div className="mt-4 p-3 bg-muted/50 rounded-lg">
            <div className="flex items-center gap-2">
              <Signal className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">
                Complete a scan to view detailed signal quality metrics
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
