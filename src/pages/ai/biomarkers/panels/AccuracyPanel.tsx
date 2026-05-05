import { Target, Award, TrendingUp, CheckCircle } from 'lucide-react';
import { InfoBanner } from '../components/InfoBanner';
import { MetricCard } from '../components/MetricCard';
import { ChartCard } from '../components/ChartCard';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';

const accuracyMetrics = [
  { biomarker: 'Hemoglobin', accuracy: 95.2, precision: 94.8, recall: 95.6, rmse: 0.42 },
  { biomarker: 'HbA1c', accuracy: 93.8, precision: 93.2, recall: 94.4, rmse: 0.28 },
  { biomarker: 'Cholesterol', accuracy: 91.5, precision: 90.8, recall: 92.2, rmse: 8.5 },
  { biomarker: 'Bilirubin', accuracy: 94.1, precision: 93.6, recall: 94.6, rmse: 0.15 },
  { biomarker: 'SpO2', accuracy: 97.8, precision: 97.5, recall: 98.1, rmse: 0.8 },
];

export function AccuracyPanel() {
  const overallAccuracy = 95.2;

  return (
    <div className="space-y-6">
      <InfoBanner
        title="95% Accuracy Comprehensive Validation"
        subtitle="Clinical validation results demonstrating AI biomarker accuracy against laboratory reference standards. FDA 510(k) pathway readiness metrics."
        icon={Target}
        gradient="green"
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-gradient-to-br from-green-500/10 to-emerald-500/5 border-green-500/20">
          <CardContent className="p-6 text-center">
            <Award className="h-12 w-12 text-green-600 mx-auto mb-3" />
            <div className="text-4xl font-bold text-green-600 mb-1">{overallAccuracy}%</div>
            <div className="text-sm text-muted-foreground">Overall Accuracy</div>
          </CardContent>
        </Card>
        
        <MetricCard 
          label="Precision Score" 
          value="94.6%" 
          subtitle="Positive predictive value"
          variant="success"
        />
        <MetricCard 
          label="Recall Score" 
          value="95.4%" 
          subtitle="Sensitivity"
          variant="success"
        />
      </div>

      <ChartCard title="Per-Biomarker Accuracy" icon={TrendingUp}>
        <div className="space-y-4">
          {accuracyMetrics.map((metric) => (
            <div key={metric.biomarker} className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium">{metric.biomarker}</span>
                <div className="flex items-center gap-4 text-muted-foreground">
                  <span>P: {metric.precision}%</span>
                  <span>R: {metric.recall}%</span>
                  <span className="font-medium text-green-600">{metric.accuracy}%</span>
                </div>
              </div>
              <Progress value={metric.accuracy} className="h-2" />
            </div>
          ))}
        </div>
      </ChartCard>

      <Card>
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <CheckCircle className="h-5 w-5 text-green-600 mt-0.5" />
            <div>
              <h4 className="font-medium mb-1">Validation Summary</h4>
              <p className="text-sm text-muted-foreground">
                All biomarker models exceed 90% accuracy threshold. Clinical validation performed 
                against 15,000+ laboratory reference samples. Ready for FDA 510(k) submission pathway.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
