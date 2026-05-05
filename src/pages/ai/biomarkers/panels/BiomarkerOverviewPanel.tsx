import { Activity, Scan, History, BookOpen, Brain, Target, Layers, BarChart3, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { InfoBanner } from '../components/InfoBanner';
import { useBiomarkerPanels } from '../context/useBiomarkerPanels';
import { ResultCard } from '../components/ResultCard';
import type { BiomarkerPanel } from '../types/BiomarkerState';

interface ActionButton {
  id: BiomarkerPanel;
  label: string;
  description: string;
  icon: React.ElementType;
  superUserOnly?: boolean;
}

const actionButtons: ActionButton[] = [
  { id: 'single-scan', label: 'Forecura SpectraSense', description: '60-sec spectral analysis & real-time vitals', icon: Sparkles },
  { id: 'multi-scan', label: 'View History', description: 'Past scan results', icon: History },
  { id: 'research', label: 'Research', description: 'Understanding vitals', icon: BookOpen },
  { id: 'ml-training', label: 'ML Training', description: 'Model fine-tuning', icon: Brain, superUserOnly: true },
  { id: 'accuracy', label: '95% Accuracy', description: 'Validation metrics', icon: Target, superUserOnly: true },
  { id: 'layered-correction', label: 'Corrections', description: 'Calibration layers', icon: Layers, superUserOnly: true },
  { id: 'bland-altman', label: 'Bland-Altman', description: 'Statistical analysis', icon: BarChart3, superUserOnly: true },
];

export function BiomarkerOverviewPanel() {
  const { setActivePanel, isSuperUser, latestReading, isLoading } = useBiomarkerPanels();

  const visibleActions = actionButtons.filter(a => !a.superUserOnly || isSuperUser);

  return (
    <div className="space-y-6">
      <InfoBanner
        title="Real-Time AI Biomarker Analysis Platform"
        subtitle="60-second spectral scanning with DiffPhys OD reconstruction, multi-layer calibration, and ML validation. Powered by Forecura's proprietary SpectraSense technology."
        icon={Activity}
        gradient="purple"
      />

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {visibleActions.map((action, index) => {
          const Icon = action.icon;
          return (
            <Card 
              key={`${action.id}-${index}`}
              className="cursor-pointer hover:shadow-md transition-all hover:border-primary/50 group"
              onClick={() => setActivePanel(action.id)}
            >
              <CardContent className="p-4">
                <div className="p-2 rounded-lg bg-primary/10 w-fit mb-3 group-hover:bg-primary/20 transition-colors">
                  <Icon className="h-5 w-5 text-primary" />
                </div>
                <h3 className="font-medium text-sm mb-1">{action.label}</h3>
                <p className="text-xs text-muted-foreground">{action.description}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {latestReading && (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold">Latest Scan Results</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {latestReading.biomarkers?.hemoglobin && (
              <ResultCard 
                metric="Hemoglobin" 
                value={latestReading.biomarkers.hemoglobin} 
                unit="g/dL"
                confidence={latestReading.confidence_score ? latestReading.confidence_score / 100 : 0.85}
                normalRange={{ min: 12, max: 17 }}
              />
            )}
            {latestReading.biomarkers?.hbA1c && (
              <ResultCard 
                metric="HbA1c" 
                value={latestReading.biomarkers.hbA1c} 
                unit="%"
                confidence={latestReading.confidence_score ? latestReading.confidence_score / 100 : 0.85}
                normalRange={{ min: 4, max: 5.7 }}
              />
            )}
            {latestReading.biomarkers?.total_cholesterol && (
              <ResultCard 
                metric="Cholesterol" 
                value={latestReading.biomarkers.total_cholesterol} 
                unit="mg/dL"
                confidence={latestReading.confidence_score ? latestReading.confidence_score / 100 : 0.85}
                normalRange={{ min: 125, max: 200 }}
              />
            )}
            {latestReading.biomarkers?.bilirubin && (
              <ResultCard 
                metric="Bilirubin" 
                value={latestReading.biomarkers.bilirubin} 
                unit="mg/dL"
                confidence={latestReading.confidence_score ? latestReading.confidence_score / 100 : 0.85}
                normalRange={{ min: 0.1, max: 1.2 }}
              />
            )}
          </div>
        </div>
      )}

      {!latestReading && !isLoading && (
        <Card className="border-dashed">
          <CardContent className="py-12 text-center">
            <Scan className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="font-medium mb-2">No Scan Data Yet</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Start your first biomarker scan to see personalized health insights
            </p>
            <Button onClick={() => setActivePanel('single-scan')}>
              <Sparkles className="h-4 w-4 mr-2" />
              Start Forecura SpectraSense
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
