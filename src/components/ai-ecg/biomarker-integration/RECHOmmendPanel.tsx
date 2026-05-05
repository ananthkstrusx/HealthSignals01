import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Brain, Activity, TrendingUp, AlertCircle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { predictBiomarkersFromEcg, getUserEcgBiomarkerPredictions } from '@/services/ecgBiomarkerService';
import { useToast } from '@/hooks/use-toast';
import { Progress } from '@/components/ui/progress';

export function RECHOmmendPanel() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [predicting, setPredicting] = useState(false);
  const [predictions, setPredictions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const handlePredictBiomarkers = async () => {
    if (!user?.id) return;

    try {
      setPredicting(true);
      
      // Simulate ECG data for demonstration
      const mockEcgData = {
        lead_i: Array(500).fill(0).map(() => Math.random() * 2 - 1),
        lead_ii: Array(500).fill(0).map(() => Math.random() * 2 - 1),
        lead_iii: Array(500).fill(0).map(() => Math.random() * 2 - 1),
        sampling_rate: 500,
        duration: 10
      };

      const demographics = {
        age_group: '30-40',
        gender: 'male',
        ethnicity: 'caucasian',
        region: 'north_america',
        fitzpatrick_scale: 'III',
        is_chronic_patient: false
      };

      const prediction = await predictBiomarkersFromEcg(
        user.id,
        'demo-ecg-analysis-id',
        mockEcgData,
        demographics
      );

      if (prediction) {
        toast({
          title: "Biomarker Prediction Complete",
          description: "ECG-derived biomarkers have been predicted successfully."
        });
        
        await loadPredictions();
      }
    } catch (error) {
      console.error('Error predicting biomarkers:', error);
      toast({
        title: "Prediction Failed",
        description: "Failed to predict biomarkers from ECG data.",
        variant: "destructive"
      });
    } finally {
      setPredicting(false);
    }
  };

  const loadPredictions = async () => {
    if (!user?.id) return;
    
    setLoading(true);
    try {
      const data = await getUserEcgBiomarkerPredictions(user.id);
      setPredictions(data);
    } catch (error) {
      console.error('Error loading predictions:', error);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    if (user?.id) {
      loadPredictions();
    }
  }, [user?.id]);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-primary" />
            rECHOmmend: ECG → Biomarker Prediction
          </CardTitle>
          <CardDescription>
            Predict clinical biomarkers (Hb, HbA1c, Cholesterol, Bilirubin) from ECG patterns using deep learning
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            <Badge variant="outline">
              <Activity className="h-3 w-3 mr-1" />
              12-Lead ECG Analysis
            </Badge>
            <Badge variant="secondary">
              Model: rECHOmmend-v1.0
            </Badge>
          </div>

          <Button
            onClick={handlePredictBiomarkers}
            disabled={predicting}
            className="w-full"
          >
            {predicting ? (
              <>
                <Brain className="h-4 w-4 mr-2 animate-pulse" />
                Analyzing ECG Patterns...
              </>
            ) : (
              <>
                <TrendingUp className="h-4 w-4 mr-2" />
                Predict Biomarkers from ECG
              </>
            )}
          </Button>

          {predictions.length > 0 && (
            <div className="mt-6 space-y-4">
              <h3 className="text-sm font-medium">Recent Predictions</h3>
              {predictions.slice(0, 3).map((pred) => (
                <Card key={pred.id} className="bg-muted/50">
                  <CardContent className="pt-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs text-muted-foreground">Hemoglobin</p>
                        <p className="text-sm font-medium">
                          {pred.predicted_hemoglobin?.toFixed(1)} g/dL
                        </p>
                        <Progress value={pred.hemoglobin_confidence * 100} className="h-1 mt-1" />
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">HbA1c</p>
                        <p className="text-sm font-medium">
                          {pred.predicted_hba1c?.toFixed(1)}%
                        </p>
                        <Progress value={pred.hba1c_confidence * 100} className="h-1 mt-1" />
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Cholesterol</p>
                        <p className="text-sm font-medium">
                          {pred.predicted_cholesterol?.toFixed(0)} mg/dL
                        </p>
                        <Progress value={pred.cholesterol_confidence * 100} className="h-1 mt-1" />
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Bilirubin</p>
                        <p className="text-sm font-medium">
                          {pred.predicted_bilirubin?.toFixed(2)} mg/dL
                        </p>
                        <Progress value={pred.bilirubin_confidence * 100} className="h-1 mt-1" />
                      </div>
                    </div>
                    
                    {pred.contributing_features && (
                      <div className="mt-3 pt-3 border-t">
                        <p className="text-xs text-muted-foreground mb-1">Key ECG Features</p>
                        <div className="flex flex-wrap gap-1">
                          {Object.keys(pred.contributing_features).slice(0, 4).map((feature) => (
                            <Badge key={feature} variant="outline" className="text-xs">
                              {feature}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          <div className="flex items-start gap-2 p-3 bg-blue-50 rounded-lg border border-blue-200">
            <AlertCircle className="h-4 w-4 text-blue-600 mt-0.5" />
            <p className="text-xs text-blue-900">
              Predictions are based on ECG morphology analysis including ST deviation, T-wave changes, 
              QRS duration, and PR interval patterns correlated with laboratory biomarkers.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
