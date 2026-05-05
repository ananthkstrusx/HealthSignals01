import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Activity, Heart, Brain, TrendingUp } from 'lucide-react';

export function OverviewPanel() {
  return (
    <div className="space-y-6">
      <Card className="border-primary/20 bg-primary/5">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-3">
            <Activity className="h-6 w-6 text-primary" />
            <div>
              <CardTitle className="text-lg">Health Overview</CardTitle>
              <CardDescription>
                Complete a SpectraSense Scan to view your comprehensive health metrics
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="border-muted">
              <CardContent className="p-4 flex items-center gap-3">
                <Heart className="h-8 w-8 text-red-500" />
                <div>
                  <p className="text-sm text-muted-foreground">Vitals</p>
                  <p className="text-lg font-semibold">--</p>
                </div>
              </CardContent>
            </Card>
            <Card className="border-muted">
              <CardContent className="p-4 flex items-center gap-3">
                <Activity className="h-8 w-8 text-amber-500" />
                <div>
                  <p className="text-sm text-muted-foreground">Metabolic</p>
                  <p className="text-lg font-semibold">--</p>
                </div>
              </CardContent>
            </Card>
            <Card className="border-muted">
              <CardContent className="p-4 flex items-center gap-3">
                <Brain className="h-8 w-8 text-purple-500" />
                <div>
                  <p className="text-sm text-muted-foreground">Cognitive</p>
                  <p className="text-lg font-semibold">--</p>
                </div>
              </CardContent>
            </Card>
          </div>
          <div className="mt-4 p-3 bg-muted/50 rounded-lg">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">
                Start a scan above to generate your personalized health insights
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
