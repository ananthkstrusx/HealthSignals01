import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CalendarDays, TrendingUp, TrendingDown, Minus, Trophy } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface WeeklyInsightsProps {
  patientId: string;
}

interface Insight {
  metric: string;
  value: string;
  change: number;
  trend: 'up' | 'down' | 'stable';
  isGood: boolean;
}

const insights: Insight[] = [
  { metric: 'Avg Blood Pressure', value: '138/85', change: -4, trend: 'down', isGood: true },
  { metric: 'Avg Heart Rate', value: '72 bpm', change: -2, trend: 'down', isGood: true },
  { metric: 'Steps/Day', value: '6,420', change: 18, trend: 'up', isGood: true },
  { metric: 'Sleep Quality', value: '78%', change: 5, trend: 'up', isGood: true },
  { metric: 'Glucose Avg', value: '118 mg/dL', change: 3, trend: 'up', isGood: false },
];

export function WeeklyInsights({ patientId }: WeeklyInsightsProps) {
  const achievements = ['7-day streak!', 'BP Goal Met'];
  
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <div className="p-1.5 rounded-lg bg-amber-500/10">
            <CalendarDays className="h-4 w-4 text-amber-500" />
          </div>
          Weekly Health Summary
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {achievements.length > 0 && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-amber-500/10 border border-amber-200">
              <Trophy className="h-5 w-5 text-amber-600" />
              <div className="flex gap-2 flex-wrap">
                {achievements.map((a, i) => (
                  <Badge key={i} className="bg-amber-500">{a}</Badge>
                ))}
              </div>
            </div>
          )}
          
          <div className="space-y-2">
            {insights.map((insight, i) => (
              <div key={i} className="flex items-center justify-between p-2 rounded-lg hover:bg-muted/50 transition-colors">
                <span className="text-sm">{insight.metric}</span>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium">{insight.value}</span>
                  <div className={`flex items-center gap-1 text-xs ${
                    insight.isGood ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {insight.trend === 'up' ? (
                      <TrendingUp className="h-3 w-3" />
                    ) : insight.trend === 'down' ? (
                      <TrendingDown className="h-3 w-3" />
                    ) : (
                      <Minus className="h-3 w-3" />
                    )}
                    {insight.change > 0 ? '+' : ''}{insight.change}%
                  </div>
                </div>
              </div>
            ))}
          </div>
          
          <div className="text-xs text-muted-foreground text-center pt-2">
            Week of Dec 4 - Dec 10, 2025
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
