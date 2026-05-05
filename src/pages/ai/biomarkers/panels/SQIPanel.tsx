import { Gauge, AlertTriangle, CheckCircle, TrendingUp } from 'lucide-react';
import { InfoBanner } from '../components/InfoBanner';
import { MetricCard } from '../components/MetricCard';
import { ChartCard } from '../components/ChartCard';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';

const sqiComponents = [
  { name: 'Signal Strength', value: 92, threshold: 70, status: 'good' },
  { name: 'Motion Artifact', value: 8, threshold: 20, status: 'good', inverted: true },
  { name: 'Lighting Quality', value: 88, threshold: 60, status: 'good' },
  { name: 'Face Detection', value: 95, threshold: 80, status: 'good' },
  { name: 'Pulse Waveform', value: 85, threshold: 70, status: 'good' },
  { name: 'Color Channel SNR', value: 78, threshold: 65, status: 'good' },
];

export function SQIPanel() {
  const overallSQI = 89;

  return (
    <div className="space-y-6">
      <InfoBanner
        title="Signal Quality Index (SQI)"
        subtitle="Real-time assessment of scan quality factors that affect biomarker accuracy. High SQI scores indicate reliable measurements."
        icon={Gauge}
        gradient="blue"
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className={`${overallSQI >= 80 ? 'bg-green-500/5 border-green-500/20' : 'bg-yellow-500/5 border-yellow-500/20'}`}>
          <CardContent className="p-4 text-center">
            <Gauge className={`h-8 w-8 mx-auto mb-2 ${overallSQI >= 80 ? 'text-green-600' : 'text-yellow-600'}`} />
            <div className={`text-3xl font-bold ${overallSQI >= 80 ? 'text-green-600' : 'text-yellow-600'}`}>
              {overallSQI}%
            </div>
            <div className="text-xs text-muted-foreground">Overall SQI</div>
          </CardContent>
        </Card>
        <MetricCard label="Valid Scans" value="94.2%" subtitle="Last 100 scans" variant="success" />
        <MetricCard label="Avg Duration" value="58.3s" subtitle="Scan time" />
        <MetricCard label="Rejection Rate" value="5.8%" subtitle="Quality failures" />
      </div>

      <ChartCard title="SQI Components" icon={TrendingUp}>
        <div className="space-y-4">
          {sqiComponents.map((component) => {
            const isGood = component.inverted 
              ? component.value <= component.threshold 
              : component.value >= component.threshold;
            
            return (
              <div key={component.name} className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    {isGood ? (
                      <CheckCircle className="h-4 w-4 text-green-600" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 text-yellow-600" />
                    )}
                    <span className="font-medium">{component.name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-muted-foreground text-xs">
                      Threshold: {component.inverted ? '≤' : '≥'}{component.threshold}%
                    </span>
                    <Badge 
                      variant="outline" 
                      className={isGood ? 'bg-green-500/10 text-green-600' : 'bg-yellow-500/10 text-yellow-600'}
                    >
                      {component.value}%
                    </Badge>
                  </div>
                </div>
                <Progress 
                  value={component.inverted ? 100 - component.value : component.value} 
                  className={`h-2 ${isGood ? '' : '[&>div]:bg-yellow-500'}`} 
                />
              </div>
            );
          })}
        </div>
      </ChartCard>
    </div>
  );
}
