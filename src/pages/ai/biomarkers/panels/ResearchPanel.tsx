import { BookOpen, Heart, Droplets, Activity, Brain, Thermometer, Wind } from 'lucide-react';
import { InfoBanner } from '../components/InfoBanner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ResearchBiomarkersHistoryTab } from '@/components/biomarkers/ResearchBiomarkersHistoryTab';
import { useBiomarkerPanels } from '../context/useBiomarkerPanels';

const vitalCategories = [
  {
    icon: Heart,
    title: 'Cardiovascular Vitals',
    description: 'Heart rate, blood pressure, and heart rate variability measurements',
    items: ['Heart Rate (HR)', 'Systolic BP', 'Diastolic BP', 'HRV (SDNN, RMSSD)']
  },
  {
    icon: Droplets,
    title: 'Blood Biomarkers',
    description: 'Non-invasive estimation of blood composition markers',
    items: ['Hemoglobin', 'Hematocrit', 'Blood Glucose', 'HbA1c', 'Bilirubin']
  },
  {
    icon: Activity,
    title: 'Metabolic Markers',
    description: 'Cholesterol profiles and metabolic health indicators',
    items: ['Total Cholesterol', 'LDL/HDL Ratio', 'Triglycerides', 'Metabolic Score']
  },
  {
    icon: Wind,
    title: 'Respiratory Function',
    description: 'Oxygen saturation and respiratory rate analysis',
    items: ['SpO2 (Oxygen Saturation)', 'Respiration Rate', 'Respiratory Variability']
  },
  {
    icon: Thermometer,
    title: 'Thermal Analysis',
    description: 'Core body temperature estimation from facial thermal patterns',
    items: ['Core Temperature', 'Peripheral Temperature', 'Thermal Gradient']
  },
  {
    icon: Brain,
    title: 'Stress & Wellbeing',
    description: 'Autonomic nervous system balance and stress indicators',
    items: ['Stress Index', 'Fatigue Score', 'Recovery Status', 'Wellbeing Score']
  }
];

export function ResearchPanel() {
  const { historicalReadings, isLoading } = useBiomarkerPanels();

  const historyContent = isLoading ? (
    <Card>
      <CardContent className="p-8 text-center">
        <div className="flex items-center justify-center gap-2">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" />
          <p className="text-muted-foreground">Loading research biomarkers history...</p>
        </div>
      </CardContent>
    </Card>
  ) : (
    <ResearchBiomarkersHistoryTab readings={historicalReadings} />
  );

  return (
    <div className="space-y-6">
      <InfoBanner
        title="Understanding Vitals Research"
        subtitle="Learn about the science behind non-invasive biomarker analysis using SpectraSense remote photoplethysmography and spectral analysis techniques."
        icon={BookOpen}
        gradient="green"
      />

      <div className="grid gap-4 md:grid-cols-2">
        {vitalCategories.map((category, index) => {
          const Icon = category.icon;
          return (
            <Card key={index} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  <div className="p-2 rounded-lg bg-primary/10">
                    <Icon className="h-4 w-4 text-primary" />
                  </div>
                  {category.title}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-3">{category.description}</p>
                <ul className="text-sm space-y-1">
                  {category.items.map((item, i) => (
                    <li key={i} className="flex items-center gap-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-primary/50" />
                      {item}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card className="bg-gradient-to-br from-primary/5 to-transparent">
        <CardContent className="p-6">
          <h3 className="font-semibold mb-3">About Forecura's Technology</h3>
          <div className="text-sm text-muted-foreground space-y-2">
            <p>
              Forecura uses advanced SpectraSense technology combined with spectral analysis 
              to extract vital signs and biomarkers from facial video. Our proprietary algorithms analyze 
              subtle color changes in the skin caused by blood flow, enabling non-invasive health monitoring.
            </p>
            <p>
              The technology leverages differential optical density (OD) calculations across multiple 
              wavelengths to estimate blood composition markers. Multi-layer calibration and 
              machine learning validation ensure clinical-grade accuracy.
            </p>
          </div>
        </CardContent>
      </Card>

      {historyContent}
    </div>
  );
}
