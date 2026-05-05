import { Activity, Heart, Zap, Moon, Sun, TrendingUp } from 'lucide-react';
import { InfoBanner } from '../components/InfoBanner';
import { MetricCard } from '../components/MetricCard';
import { ChartCard } from '../components/ChartCard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';

const hrvMetrics = [
  { name: 'SDNN', value: 42, unit: 'ms', status: 'normal', range: '30-60' },
  { name: 'RMSSD', value: 38, unit: 'ms', status: 'normal', range: '25-50' },
  { name: 'pNN50', value: 12, unit: '%', status: 'normal', range: '5-25' },
  { name: 'LF/HF Ratio', value: 1.8, unit: '', status: 'normal', range: '1.0-2.5' },
];

const mlModels = [
  { name: 'Time-Domain HRV', accuracy: 94.5, status: 'trained' },
  { name: 'Frequency-Domain HRV', accuracy: 92.8, status: 'trained' },
  { name: 'Non-Linear HRV', accuracy: 89.2, status: 'training' },
  { name: 'Stress Predictor', accuracy: 91.4, status: 'trained' },
];

export function HRVMLPanel() {
  return (
    <div className="space-y-6">
      <InfoBanner
        title="HRV Machine Learning Analysis"
        subtitle="Heart rate variability analysis with ML-powered stress detection, autonomic balance assessment, and recovery status prediction."
        icon={Activity}
        gradient="purple"
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {hrvMetrics.map((metric) => (
          <Card key={metric.name}>
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <Heart className="h-4 w-4 text-red-500" />
                <span className="text-xs text-muted-foreground">{metric.name}</span>
              </div>
              <div className="text-2xl font-bold">
                {metric.value}
                <span className="text-sm font-normal text-muted-foreground ml-1">{metric.unit}</span>
              </div>
              <div className="text-xs text-muted-foreground">Range: {metric.range}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Zap className="h-4 w-4 text-yellow-500" />
              Autonomic Balance
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm flex items-center gap-2">
                  <Sun className="h-4 w-4 text-orange-500" />
                  Sympathetic
                </span>
                <span className="font-medium">45%</span>
              </div>
              <Progress value={45} className="h-2" />
              
              <div className="flex items-center justify-between">
                <span className="text-sm flex items-center gap-2">
                  <Moon className="h-4 w-4 text-blue-500" />
                  Parasympathetic
                </span>
                <span className="font-medium">55%</span>
              </div>
              <Progress value={55} className="h-2" />
              
              <Badge variant="outline" className="bg-green-500/10 text-green-600 mt-2">
                Balanced Recovery State
              </Badge>
            </div>
          </CardContent>
        </Card>

        <ChartCard title="HRV ML Models" icon={TrendingUp}>
          <div className="space-y-3">
            {mlModels.map((model) => (
              <div key={model.name} className="flex items-center justify-between p-2 rounded-lg bg-muted/50">
                <span className="text-sm font-medium">{model.name}</span>
                <div className="flex items-center gap-2">
                  <Badge 
                    variant="outline" 
                    className={model.status === 'trained' ? 'bg-green-500/10 text-green-600' : 'bg-blue-500/10 text-blue-600'}
                  >
                    {model.accuracy}%
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </ChartCard>
      </div>
    </div>
  );
}
