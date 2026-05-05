import { BarChart3, Info, Download, ChevronDown } from 'lucide-react';
import { InfoBanner } from '../components/InfoBanner';
import { MetricCard } from '../components/MetricCard';
import { ChartCard } from '../components/ChartCard';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { useState } from 'react';

const biomarkers = ['Hemoglobin', 'HbA1c', 'Cholesterol', 'Bilirubin', 'SpO2', 'Heart Rate'];

const mockMetrics = {
  sampleSize: 142,
  meanBias: 0.12,
  correlation: 0.94,
  loaUpper: 1.24,
  loaLower: -1.00,
  rmse: 0.68
};

export function BlandAltmanPanel() {
  const [selectedBiomarker, setSelectedBiomarker] = useState('Hemoglobin');
  const [isInfoOpen, setIsInfoOpen] = useState(false);

  return (
    <div className="space-y-6">
      <InfoBanner
        title="Bland-Altman Statistical Analysis"
        subtitle="Compare AI biomarker predictions against laboratory reference values using Bland-Altman methodology for clinical validation."
        icon={BarChart3}
        gradient="orange"
      />

      <Collapsible open={isInfoOpen} onOpenChange={setIsInfoOpen}>
        <Card>
          <CollapsibleTrigger asChild>
            <CardContent className="p-4 cursor-pointer hover:bg-muted/50 transition-colors">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Info className="h-4 w-4 text-primary" />
                  <span className="font-medium">How to Interpret Results</span>
                </div>
                <ChevronDown className={`h-4 w-4 transition-transform ${isInfoOpen ? 'rotate-180' : ''}`} />
              </div>
            </CardContent>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <CardContent className="pt-0 pb-4 px-4">
              <div className="text-sm text-muted-foreground space-y-2 border-t pt-4">
                <p><strong>Mean Bias:</strong> The average difference between AI and reference values. Closer to 0 is better.</p>
                <p><strong>Limits of Agreement (LOA):</strong> 95% of differences fall within these bounds.</p>
                <p><strong>Correlation:</strong> Strength of linear relationship (r &gt; 0.9 indicates strong agreement).</p>
                <p><strong>RMSE:</strong> Root Mean Square Error - lower values indicate better accuracy.</p>
              </div>
            </CardContent>
          </CollapsibleContent>
        </Card>
      </Collapsible>

      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <Select value={selectedBiomarker} onValueChange={setSelectedBiomarker}>
          <SelectTrigger className="w-full sm:w-[200px]">
            <SelectValue placeholder="Select Biomarker" />
          </SelectTrigger>
          <SelectContent>
            {biomarkers.map((bio) => (
              <SelectItem key={bio} value={bio}>{bio}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        
        <Button variant="outline" size="sm">
          <Download className="h-4 w-4 mr-2" />
          Export Data
        </Button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <MetricCard label="Sample Size" value={mockMetrics.sampleSize} subtitle="validated pairs" />
        <MetricCard label="Mean Bias" value={`${mockMetrics.meanBias.toFixed(2)}`} variant="success" />
        <MetricCard label="Correlation (r)" value={mockMetrics.correlation.toFixed(2)} variant="success" />
        <MetricCard label="LOA Upper" value={`+${mockMetrics.loaUpper.toFixed(2)}`} />
        <MetricCard label="LOA Lower" value={mockMetrics.loaLower.toFixed(2)} />
        <MetricCard label="RMSE" value={mockMetrics.rmse.toFixed(2)} />
      </div>

      <ChartCard 
        title={`Bland-Altman Plot: ${selectedBiomarker}`} 
        icon={BarChart3}
        action={
          <Button variant="ghost" size="sm">
            <Download className="h-4 w-4" />
          </Button>
        }
      >
        <div className="h-64 flex items-center justify-center bg-muted/30 rounded-lg">
          <div className="text-center text-muted-foreground">
            <BarChart3 className="h-12 w-12 mx-auto mb-2 opacity-50" />
            <p className="text-sm">Bland-Altman scatter plot</p>
            <p className="text-xs">Mean ± 1.96 SD limits shown</p>
          </div>
        </div>
      </ChartCard>
    </div>
  );
}
