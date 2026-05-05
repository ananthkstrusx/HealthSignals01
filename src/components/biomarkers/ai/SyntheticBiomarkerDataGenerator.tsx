
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import { Database, Brain, Activity, TrendingUp, Users, Globe, Heart } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';

interface SyntheticProfile {
  age: number;
  gender: 'male' | 'female' | 'other';
  ethnicity: string;
  fitness_level: 'low' | 'moderate' | 'high';
  health_conditions: string[];
  fitzpatrick_scale: 'I' | 'II' | 'III' | 'IV' | 'V' | 'VI';
  hydration_tracking: boolean;
  ecg_enabled: boolean;
  [key: string]: any;
}

export const SyntheticBiomarkerDataGenerator: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [generatedCount, setGeneratedCount] = useState(0);
  const [fitzpatrickDistribution, setFitzpatrickDistribution] = useState<Record<string, number>>({});

  const generateSyntheticProfile = (): SyntheticProfile => {
    const ages = [22, 28, 35, 42, 48, 55, 62, 68, 75, 82];
    const genders: ('male' | 'female' | 'other')[] = ['male', 'female', 'other'];
    const ethnicities = ['Caucasian', 'African American', 'Hispanic', 'Asian', 'Middle Eastern', 'Native American', 'Pacific Islander', 'Mixed'];
    const fitnessLevels: ('low' | 'moderate' | 'high')[] = ['low', 'moderate', 'high'];
    const healthConditions = ['None', 'Hypertension', 'Diabetes', 'Obesity', 'Heart Disease', 'Anemia', 'Thyroid Disorder'];
    
    // Ensure balanced Fitzpatrick scale distribution
    const fitzpatrickTypes: ('I' | 'II' | 'III' | 'IV' | 'V' | 'VI')[] = ['I', 'II', 'III', 'IV', 'V', 'VI'];
    
    // Weight ethnicities to match Fitzpatrick scale appropriately
    const selectedEthnicity = ethnicities[Math.floor(Math.random() * ethnicities.length)];
    let fitzpatrickScale: 'I' | 'II' | 'III' | 'IV' | 'V' | 'VI';
    
    // Distribute Fitzpatrick types more realistically based on ethnicity
    switch (selectedEthnicity) {
      case 'Caucasian':
        fitzpatrickScale = ['I', 'II', 'III'][Math.floor(Math.random() * 3)] as 'I' | 'II' | 'III';
        break;
      case 'Asian':
      case 'Hispanic':
        fitzpatrickScale = ['III', 'IV', 'V'][Math.floor(Math.random() * 3)] as 'III' | 'IV' | 'V';
        break;
      case 'African American':
      case 'Middle Eastern':
        fitzpatrickScale = ['IV', 'V', 'VI'][Math.floor(Math.random() * 3)] as 'IV' | 'V' | 'VI';
        break;
      default:
        fitzpatrickScale = fitzpatrickTypes[Math.floor(Math.random() * fitzpatrickTypes.length)];
    }

    return {
      age: ages[Math.floor(Math.random() * ages.length)],
      gender: genders[Math.floor(Math.random() * genders.length)],
      ethnicity: selectedEthnicity,
      fitness_level: fitnessLevels[Math.floor(Math.random() * fitnessLevels.length)],
      health_conditions: [healthConditions[Math.floor(Math.random() * healthConditions.length)]],
      fitzpatrick_scale: fitzpatrickScale,
      hydration_tracking: true,
      ecg_enabled: true
    };
  };

  const generateECGData = () => {
    const baseHeartRate = 60 + Math.random() * 40;
    const rhythmTypes = ['Normal Sinus Rhythm', 'Sinus Bradycardia', 'Sinus Tachycardia', 'Occasional PVC', 'Atrial Fibrillation'];
    
    return {
      heart_rate: Math.round(baseHeartRate),
      rhythm_classification: rhythmTypes[Math.floor(Math.random() * rhythmTypes.length)],
      pr_interval: Math.round(120 + Math.random() * 80), // Normal: 120-200ms
      qrs_duration: Math.round(80 + Math.random() * 40), // Normal: 80-120ms
      qt_interval: Math.round(350 + Math.random() * 100), // Normal: 350-450ms
      anomalies: Math.random() > 0.7 ? ['Minor T-wave inversion', 'ST elevation', 'Q waves'][Math.floor(Math.random() * 3)] : [],
      signal_quality: 85 + Math.random() * 15 // 85-100%
    };
  };

  const generateSyntheticBiomarkers = (profile: SyntheticProfile) => {
    // Base values adjusted by profile including Fitzpatrick scale
    const ageMultiplier = 1 + (profile.age - 30) * 0.01;
    const fitnessMultiplier = profile.fitness_level === 'high' ? 0.9 : profile.fitness_level === 'low' ? 1.1 : 1.0;
    
    // Fitzpatrick scale adjustments for biomarkers including hydration
    const fitzpatrickAdjustments = {
      'I': { hemoglobin: 0.95, temperature: 1.02, inflammation: 0.8, hydration: 0.95 },
      'II': { hemoglobin: 0.97, temperature: 1.01, inflammation: 0.85, hydration: 0.97 },
      'III': { hemoglobin: 1.0, temperature: 1.0, inflammation: 1.0, hydration: 1.0 },
      'IV': { hemoglobin: 1.03, temperature: 0.99, inflammation: 1.1, hydration: 1.02 },
      'V': { hemoglobin: 1.05, temperature: 0.98, inflammation: 1.15, hydration: 1.03 },
      'VI': { hemoglobin: 1.08, temperature: 0.97, inflammation: 1.2, hydration: 1.05 }
    };
    
    const fitzAdj = fitzpatrickAdjustments[profile.fitzpatrick_scale];
    const ecgData = generateECGData();
    const baseHydration = 55 + Math.random() * 20; // 55-75% range
    
    return {
      heart_rate: ecgData.heart_rate,
      respiration_rate: Math.floor(12 + Math.random() * 8),
      spO2: Math.floor(95 + Math.random() * 4),
      systolic_bp: Math.floor((110 + Math.random() * 30) * ageMultiplier),
      diastolic_bp: Math.floor((70 + Math.random() * 20) * ageMultiplier),
      hrv: Math.floor((30 + Math.random() * 40) / fitnessMultiplier),
      stress_level: Math.floor(1 + Math.random() * 8),
      hemoglobin: ((12 + Math.random() * 4) * fitzAdj.hemoglobin).toFixed(2),
      hbA1c: (4.5 + Math.random() * 2.5).toFixed(2),
      total_cholesterol: Math.floor(160 + Math.random()* 80),
      blood_glucose: Math.floor(80 + Math.random() * 60),
      temperature: ((97 + Math.random() * 2) * fitzAdj.temperature).toFixed(2),
      inflammation: ((2.5 + Math.random() * 1.5) * fitzAdj.inflammation).toFixed(2),
      bilirubin: (0.3 + Math.random() * 1.2).toFixed(2),
      hydration_percentage: ((baseHydration * fitzAdj.hydration)).toFixed(1),
      ecg_data: ecgData
    };
  };

  const generateMLTrainingDataset = async (count: number = 2000) => {
    if (!user?.id) {
      toast({
        title: "Authentication Required",
        description: "Please sign in to generate ML training data.",
        variant: "destructive"
      });
      return;
    }

    setIsGenerating(true);
    setProgress(0);
    setGeneratedCount(0);
    const fitzDistribution: Record<string, number> = {};

    try {
      const batchSize = 100;
      const totalBatches = Math.ceil(count / batchSize);

      for (let batch = 0; batch < totalBatches; batch++) {
        const currentBatchSize = Math.min(batchSize, count - batch * batchSize);
        const batchData = [];

        for (let i = 0; i < currentBatchSize; i++) {
          const profile = generateSyntheticProfile();
          const biomarkers = generateSyntheticBiomarkers(profile);
          
          // Track Fitzpatrick distribution
          fitzDistribution[profile.fitzpatrick_scale] = (fitzDistribution[profile.fitzpatrick_scale] || 0) + 1;
          
          const syntheticReading = {
            user_id: user.id,
            scan_date: new Date().toISOString(),
            scan_type: 'comprehensive_ml_training_rppg_ecg',
            scan_duration: 30,
            confidence_score: Math.floor(85 + Math.random() * 10),
            biomarkers: {
              heart_rate: biomarkers.heart_rate,
              respiration_rate: biomarkers.respiration_rate,
              spO2: biomarkers.spO2,
              systolic_bp: biomarkers.systolic_bp,
              diastolic_bp: biomarkers.diastolic_bp,
              hrv: biomarkers.hrv,
              stress_level: biomarkers.stress_level,
              hemoglobin: parseFloat(biomarkers.hemoglobin),
              hbA1c: parseFloat(biomarkers.hbA1c),
              total_cholesterol: biomarkers.total_cholesterol,
              blood_glucose: biomarkers.blood_glucose,
              temperature: parseFloat(biomarkers.temperature),
              inflammation: parseFloat(biomarkers.inflammation),
              bilirubin: parseFloat(biomarkers.bilirubin),
              ecg_data: biomarkers.ecg_data
            },
            vitals: {
              heart_rate: biomarkers.heart_rate,
              systolic_bp: biomarkers.systolic_bp,
              diastolic_bp: biomarkers.diastolic_bp,
              temperature: parseFloat(biomarkers.temperature),
              oxygen_saturation: biomarkers.spO2,
              respiration_rate: biomarkers.respiration_rate,
              hrv: biomarkers.hrv,
              hydration_percentage: parseFloat(biomarkers.hydration_percentage)
            },
            risk_scores: {
              cardiovascular: Math.floor(Math.random() * 30),
              diabetes: Math.floor(Math.random() * 25),
              overall: Math.floor(Math.random() * 20)
            },
            synthetic_profile: profile as any,
            notes: `Enhanced ML Training Data - ${profile.ethnicity}, Fitzpatrick ${profile.fitzpatrick_scale}, Age ${profile.age}, ${profile.gender}, Hydration: ${biomarkers.hydration_percentage}%, ECG: ${biomarkers.ecg_data.rhythm_classification}`
          };

          batchData.push(syntheticReading);
        }

        // Insert batch
        const { error } = await supabase
          .from('ai_biomarker_readings')
          .insert(batchData);

        if (error) {
          console.error('Error inserting ML training batch:', error);
          throw error;
        }

        setGeneratedCount(batch * batchSize + currentBatchSize);
        setProgress(((batch + 1) / totalBatches) * 100);
        setFitzpatrickDistribution({...fitzDistribution});
        
        // Small delay to show progress
        await new Promise(resolve => setTimeout(resolve, 100));
      }

      toast({
        title: "Enhanced ML Training Dataset Complete",
        description: `Generated ${count} comprehensive biomarker readings with ECG, hydration tracking, and full Fitzpatrick scale coverage.`
      });

    } catch (error) {
      console.error('Error generating ML training data:', error);
      toast({
        title: "Generation Failed",
        description: "Failed to generate enhanced ML training dataset. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsGenerating(false);
      setProgress(0);
    }
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Database className="h-5 w-5" />
          Enhanced ML Training Data Generator
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Button
            onClick={() => generateMLTrainingDataset(2000)}
            disabled={isGenerating}
            className="h-20 flex flex-col items-center justify-center bg-gradient-to-r from-blue-600 to-purple-600"
          >
            <Brain className="h-6 w-6 mb-2" />
            <span className="font-semibold">Generate 2,000 Enhanced Samples</span>
            <span className="text-xs opacity-90">ECG + Hydration + Fitzpatrick</span>
          </Button>
          <Button
            onClick={() => generateMLTrainingDataset(5000)}
            disabled={isGenerating}
            variant="outline"
            className="h-20 flex flex-col items-center justify-center border-2"
          >
            <TrendingUp className="h-6 w-6 mb-2" />
            <span className="font-semibold">Generate 5,000 Enhanced Samples</span>
            <span className="text-xs opacity-70">Comprehensive Training Set</span>
          </Button>
        </div>

        {isGenerating && (
          <div className="space-y-3">
            <div className="flex justify-between text-sm font-medium">
              <span>Generating enhanced ML training dataset...</span>
              <span>{generatedCount} / {progress > 0 ? Math.round((generatedCount / progress) * 100) : 0} samples</span>
            </div>
            <Progress value={progress} className="h-3" />
            <div className="text-xs text-muted-foreground">
              Creating comprehensive biomarker samples with ECG data, hydration tracking, and full Fitzpatrick coverage
            </div>
          </div>
        )}

        {Object.keys(fitzpatrickDistribution).length > 0 && (
          <Card className="bg-green-50">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <Users className="h-5 w-5" />
                Fitzpatrick Scale Distribution
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
                {['I', 'II', 'III', 'IV', 'V', 'VI'].map((type) => (
                  <div key={type} className="text-center p-3 bg-white rounded-lg border">
                    <div className="text-2xl font-bold text-green-700">
                      {fitzpatrickDistribution[type] || 0}
                    </div>
                    <div className="text-sm text-green-600">Type {type}</div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        <div className="bg-blue-50 rounded-lg p-4">
          <h3 className="font-medium text-blue-900 mb-3">Enhanced ML Training Features</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm text-blue-700">
            <div className="flex items-center gap-1">
              <Globe className="h-4 w-4" />
              <span>Full Fitzpatrick I-VI</span>
            </div>
            <div className="flex items-center gap-1">
              <Heart className="h-4 w-4" />
              <span>ECG Data Integration</span>
            </div>
            <div>• Hydration tracking (55-75%)</div>
            <div>• Diverse age groups (22-82)</div>
            <div>• All ethnicities</div>
            <div>• Gender diversity</div>
            <div>• Fitness level variations</div>
            <div>• Health condition profiles</div>
            <div>• Realistic vital ranges</div>
            <div>• ECG rhythm classifications</div>
            <div>• Skin-tone correlations</div>
            <div>• Hydration-biomarker links</div>
          </div>
        </div>

        <div className="flex items-center gap-2 justify-center">
          <Badge variant="outline" className="bg-purple-100 text-purple-800">Enhanced ML Ready</Badge>
          <Badge variant="outline" className="bg-blue-100 text-blue-800">ECG Integrated</Badge>
          <Badge variant="outline" className="bg-cyan-100 text-cyan-800">Hydration Tracking</Badge>
          <Badge variant="outline" className="bg-green-100 text-green-800">Fitzpatrick Complete</Badge>
        </div>
      </CardContent>
    </Card>
  );
};

export default SyntheticBiomarkerDataGenerator;
