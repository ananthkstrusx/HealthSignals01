import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Heart, Activity, Loader2, AlertCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface CardioBioAgeAssessmentPanelProps {
  userId: string;
}

const CardioBioAgeAssessmentPanel: React.FC<CardioBioAgeAssessmentPanelProps> = ({ userId }) => {
  const { toast } = useToast();
  const [isProcessing, setIsProcessing] = useState(false);
  const [chronologicalAge, setChronologicalAge] = useState<number>(35);
  const [sex, setSex] = useState<string>('male');
  const [heartRate, setHeartRate] = useState<number>(72);
  const [systolicBP, setSystolicBP] = useState<number>(120);
  const [diastolicBP, setDiastolicBP] = useState<number>(80);
  const [spO2, setSpO2] = useState<number>(98);
  const [smoking, setSmoking] = useState<string>('never');
  const [diabetes, setDiabetes] = useState<string>('no');

  const handleAssessment = async () => {
    setIsProcessing(true);
    
    try {
      // Simulate rPPG/ECG data (in production, this would come from actual signal acquisition)
      const mockSignalData = {
        rppg_signal: Array.from({ length: 300 }, (_, i) => Math.sin(i * 0.1) + Math.random() * 0.2),
        ecg_signal: Array.from({ length: 500 }, (_, i) => Math.sin(i * 0.05) * 1.5 + Math.random() * 0.1),
        signal_quality: 0.85
      };

      // Call edge function for Forecura Age Index computation
      const { data, error } = await supabase.functions.invoke('cardio-bio-age-inference', {
        body: {
          user_id: userId,
          chronological_age: chronologicalAge,
          demographics: { sex },
          vitals: {
            heart_rate: heartRate,
            systolic_bp: systolicBP,
            diastolic_bp: diastolicBP,
            spo2: spO2
          },
          clinical_history: {
            smoking,
            diabetes: diabetes === 'yes'
          },
          signal_data: mockSignalData,
          anthropometrics: {
            bmi: 25,
            height: 170,
            weight: 70,
            waist_to_height_ratio: 0.5
          }
        }
      });

      if (error) {
        console.error('Edge function error:', error);
        throw error;
      }

      console.log('Assessment completed:', data);

      toast({
        title: "✨ Forecura Age Index Computed",
        description: `FAI: ${data.forecura_bio_age_index?.toFixed(1)} yrs | Cardiac: ${data.cardiac_age?.toFixed(1)} | Bio: ${data.biological_age?.toFixed(1)} | Metabolic: ${data.composite_features?.metabolic_age?.toFixed(1)} | Neuro: ${data.composite_features?.neurovascular_age?.toFixed(1)}`,
      });

    } catch (error: any) {
      console.error('Assessment error:', error);
      toast({
        title: "Assessment Failed",
        description: error.message || "Failed to complete Forecura Age Index assessment",
        variant: "destructive"
      });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Heart className="h-5 w-5 text-primary" />
            New Assessment
          </CardTitle>
          <CardDescription>
            Enter patient information to estimate cardiac and biological age
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="chronological-age">Chronological Age (years)</Label>
              <Input
                id="chronological-age"
                type="number"
                value={chronologicalAge}
                onChange={(e) => setChronologicalAge(Number(e.target.value))}
                min={18}
                max={100}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="sex">Biological Sex</Label>
              <Select value={sex} onValueChange={setSex}>
                <SelectTrigger id="sex">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="male">Male</SelectItem>
                  <SelectItem value="female">Female</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="heart-rate">Heart Rate (bpm)</Label>
              <Input
                id="heart-rate"
                type="number"
                value={heartRate}
                onChange={(e) => setHeartRate(Number(e.target.value))}
                min={40}
                max={200}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="systolic">Systolic BP (mmHg)</Label>
              <Input
                id="systolic"
                type="number"
                value={systolicBP}
                onChange={(e) => setSystolicBP(Number(e.target.value))}
                min={80}
                max={200}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="diastolic">Diastolic BP (mmHg)</Label>
              <Input
                id="diastolic"
                type="number"
                value={diastolicBP}
                onChange={(e) => setDiastolicBP(Number(e.target.value))}
                min={50}
                max={130}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="spo2">SpO₂ (%)</Label>
              <Input
                id="spo2"
                type="number"
                value={spO2}
                onChange={(e) => setSpO2(Number(e.target.value))}
                min={85}
                max={100}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="smoking">Smoking Status</Label>
              <Select value={smoking} onValueChange={setSmoking}>
                <SelectTrigger id="smoking">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="never">Never</SelectItem>
                  <SelectItem value="former">Former</SelectItem>
                  <SelectItem value="current">Current</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="diabetes">Diabetes</Label>
              <Select value={diabetes} onValueChange={setDiabetes}>
                <SelectTrigger id="diabetes">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="no">No</SelectItem>
                  <SelectItem value="yes">Yes</SelectItem>
                  <SelectItem value="prediabetes">Prediabetes</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="pt-4 border-t">
            <Button 
              onClick={handleAssessment} 
              disabled={isProcessing}
              className="w-full"
              size="lg"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Processing Assessment...
                </>
              ) : (
                <>
                  <Activity className="mr-2 h-4 w-4" />
                  Run Age Assessment
                </>
              )}
            </Button>
          </div>

          <Card className="bg-muted/50 border-0">
            <CardContent className="pt-6">
              <div className="flex items-start gap-2 text-sm text-muted-foreground">
                <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="font-medium mb-1">🧬 Forecura Age Index (FAI) - Proprietary Formula:</p>
                  <ul className="list-disc list-inside space-y-1">
                    <li>Integrates 4 aging dimensions: Biological, Cardiac, Metabolic, Neurovascular</li>
                    <li>Dynamic AI-weighted ensemble personalized to demographics</li>
                    <li>Extracts HRV, PPG waveform, PTT, and arterial stiffness from signals</li>
                    <li>Predicts biomarkers: Hb, HbA1c, Cholesterol, Bilirubin via AI</li>
                    <li>Normalized output: FAI within ±10 years of chronological age</li>
                    <li>Provides SHAP-based explainability and risk stratification</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </CardContent>
      </Card>
    </div>
  );
};

export default CardioBioAgeAssessmentPanel;