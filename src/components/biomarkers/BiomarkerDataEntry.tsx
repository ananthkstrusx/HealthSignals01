
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Heart, Activity, Droplets, Shield, Plus, Save } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import BiomarkerDataVisualization from './BiomarkerDataVisualization';

const BiomarkerDataEntry: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  
  // Vitals state
  const [vitals, setVitals] = useState({
    heart_rate: '',
    blood_pressure_systolic: '',
    blood_pressure_diastolic: '',
    respiration_rate: '',
    oxygen_saturation: '',
    body_temperature: ''
  });

  // Biomarkers state
  const [biomarkers, setBiomarkers] = useState({
    hemoglobin: '',
    hba1c: '',
    total_cholesterol: '',
    blood_glucose: '',
    bilirubin: ''
  });

  // Risk scores state
  const [riskScores, setRiskScores] = useState({
    cardiovascular_risk: '',
    cardiac_risk: '',
    diabetes_risk: '',
    metabolic_risk: ''
  });

  const handleVitalsChange = (field: string, value: string) => {
    setVitals(prev => ({ ...prev, [field]: value }));
  };

  const handleBiomarkersChange = (field: string, value: string) => {
    setBiomarkers(prev => ({ ...prev, [field]: value }));
  };

  const handleRiskScoresChange = (field: string, value: string) => {
    setRiskScores(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    if (!user?.id) {
      toast({
        title: "Error",
        description: "User not authenticated",
        variant: "destructive"
      });
      return;
    }

    setIsLoading(true);
    try {
      // Convert string values to numbers where appropriate
      const vitalsData = {
        heart_rate: vitals.heart_rate ? parseFloat(vitals.heart_rate) : undefined,
        blood_pressure_systolic: vitals.blood_pressure_systolic ? parseFloat(vitals.blood_pressure_systolic) : undefined,
        blood_pressure_diastolic: vitals.blood_pressure_diastolic ? parseFloat(vitals.blood_pressure_diastolic) : undefined,
        respiration_rate: vitals.respiration_rate ? parseFloat(vitals.respiration_rate) : undefined,
        oxygen_saturation: vitals.oxygen_saturation ? parseFloat(vitals.oxygen_saturation) : undefined,
        body_temperature: vitals.body_temperature ? parseFloat(vitals.body_temperature) : undefined
      };

      const biomarkersData = {
        hemoglobin: biomarkers.hemoglobin ? parseFloat(biomarkers.hemoglobin) : undefined,
        hba1c: biomarkers.hba1c ? parseFloat(biomarkers.hba1c) : undefined,
        total_cholesterol: biomarkers.total_cholesterol ? parseFloat(biomarkers.total_cholesterol) : undefined,
        blood_glucose: biomarkers.blood_glucose ? parseFloat(biomarkers.blood_glucose) : undefined,
        bilirubin: biomarkers.bilirubin ? parseFloat(biomarkers.bilirubin) : undefined
      };

      const riskScoresData = {
        cardiovascular_risk: riskScores.cardiovascular_risk ? parseFloat(riskScores.cardiovascular_risk) : undefined,
        cardiac_risk: riskScores.cardiac_risk ? parseFloat(riskScores.cardiac_risk) : undefined,
        diabetes_risk: riskScores.diabetes_risk ? parseFloat(riskScores.diabetes_risk) : undefined,
        metabolic_risk: riskScores.metabolic_risk ? parseFloat(riskScores.metabolic_risk) : undefined
      };

      // Create scan record first
      const { data: scanData, error: scanError } = await supabase
        .from('acuvital_scans')
        .insert([{
          user_id: user.id,
          scan_timestamp: new Date().toISOString(),
          scan_mode: 'manual_entry',
          signal_quality_score: 0.95,
          scan_duration_seconds: 0,
          context_profile: { source: 'manual_entry' }
        }])
        .select('id')
        .single();

      if (scanError || !scanData) {
        console.error('Error creating scan:', scanError);
        toast({
          title: "Error",
          description: "Failed to create scan record",
          variant: "destructive"
        });
        return;
      }

      // Insert individual outputs for each metric
      const outputs: Array<{
        user_id: string;
        scan_id: string;
        metric_type: string;
        value: number | null;
        domain: string;
        confidence_score: number;
        display_eligibility: string;
      }> = [];

      // Add vitals
      if (vitalsData.heart_rate) outputs.push({ user_id: user.id, scan_id: scanData.id, metric_type: 'heart_rate', value: vitalsData.heart_rate, domain: 'vitals', confidence_score: 0.95, display_eligibility: 'full' });
      if (vitalsData.blood_pressure_systolic) outputs.push({ user_id: user.id, scan_id: scanData.id, metric_type: 'systolic_bp', value: vitalsData.blood_pressure_systolic, domain: 'vitals', confidence_score: 0.95, display_eligibility: 'full' });
      if (vitalsData.blood_pressure_diastolic) outputs.push({ user_id: user.id, scan_id: scanData.id, metric_type: 'diastolic_bp', value: vitalsData.blood_pressure_diastolic, domain: 'vitals', confidence_score: 0.95, display_eligibility: 'full' });
      if (vitalsData.respiration_rate) outputs.push({ user_id: user.id, scan_id: scanData.id, metric_type: 'respiratory_rate', value: vitalsData.respiration_rate, domain: 'vitals', confidence_score: 0.95, display_eligibility: 'full' });
      if (vitalsData.oxygen_saturation) outputs.push({ user_id: user.id, scan_id: scanData.id, metric_type: 'spo2', value: vitalsData.oxygen_saturation, domain: 'vitals', confidence_score: 0.95, display_eligibility: 'full' });
      if (vitalsData.body_temperature) outputs.push({ user_id: user.id, scan_id: scanData.id, metric_type: 'temperature', value: vitalsData.body_temperature, domain: 'vitals', confidence_score: 0.95, display_eligibility: 'full' });

      // Add biomarkers
      if (biomarkersData.hemoglobin) outputs.push({ user_id: user.id, scan_id: scanData.id, metric_type: 'hemoglobin', value: biomarkersData.hemoglobin, domain: 'biomarkers', confidence_score: 0.95, display_eligibility: 'full' });
      if (biomarkersData.hba1c) outputs.push({ user_id: user.id, scan_id: scanData.id, metric_type: 'hba1c', value: biomarkersData.hba1c, domain: 'biomarkers', confidence_score: 0.95, display_eligibility: 'full' });
      if (biomarkersData.total_cholesterol) outputs.push({ user_id: user.id, scan_id: scanData.id, metric_type: 'cholesterol', value: biomarkersData.total_cholesterol, domain: 'biomarkers', confidence_score: 0.95, display_eligibility: 'full' });
      if (biomarkersData.blood_glucose) outputs.push({ user_id: user.id, scan_id: scanData.id, metric_type: 'glucose', value: biomarkersData.blood_glucose, domain: 'biomarkers', confidence_score: 0.95, display_eligibility: 'full' });
      if (biomarkersData.bilirubin) outputs.push({ user_id: user.id, scan_id: scanData.id, metric_type: 'bilirubin', value: biomarkersData.bilirubin, domain: 'biomarkers', confidence_score: 0.95, display_eligibility: 'full' });

      // Add risk scores
      if (riskScoresData.cardiovascular_risk) outputs.push({ user_id: user.id, scan_id: scanData.id, metric_type: 'cardiovascular_risk', value: riskScoresData.cardiovascular_risk, domain: 'risk', confidence_score: 0.95, display_eligibility: 'full' });
      if (riskScoresData.cardiac_risk) outputs.push({ user_id: user.id, scan_id: scanData.id, metric_type: 'cardiac_risk', value: riskScoresData.cardiac_risk, domain: 'risk', confidence_score: 0.95, display_eligibility: 'full' });
      if (riskScoresData.diabetes_risk) outputs.push({ user_id: user.id, scan_id: scanData.id, metric_type: 'diabetes_risk', value: riskScoresData.diabetes_risk, domain: 'risk', confidence_score: 0.95, display_eligibility: 'full' });
      if (riskScoresData.metabolic_risk) outputs.push({ user_id: user.id, scan_id: scanData.id, metric_type: 'metabolic_risk', value: riskScoresData.metabolic_risk, domain: 'risk', confidence_score: 0.95, display_eligibility: 'full' });

      const { error } = outputs.length > 0 
        ? await supabase.from('acuvital_outputs').insert(outputs)
        : { error: null };

      if (error) {
        console.error('Error saving data:', error);
        toast({
          title: "Error",
          description: "Failed to save biomarker data",
          variant: "destructive"
        });
        return;
      }

      toast({
        title: "Success",
        description: "Biomarker data saved successfully"
      });

      // Reset form
      setVitals({
        heart_rate: '',
        blood_pressure_systolic: '',
        blood_pressure_diastolic: '',
        respiration_rate: '',
        oxygen_saturation: '',
        body_temperature: ''
      });
      setBiomarkers({
        hemoglobin: '',
        hba1c: '',
        total_cholesterol: '',
        blood_glucose: '',
        bilirubin: ''
      });
      setRiskScores({
        cardiovascular_risk: '',
        cardiac_risk: '',
        diabetes_risk: '',
        metabolic_risk: ''
      });

    } catch (error) {
      console.error('Error:', error);
      toast({
        title: "Error",
        description: "An unexpected error occurred",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card className="border-green-200 bg-gradient-to-r from-green-50 to-blue-50">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Plus className="h-6 w-6 text-green-600" />
              <div>
                <h3 className="font-semibold text-green-900">Manual Biomarker Data Entry</h3>
                <p className="text-sm text-green-700">
                  Enter vitals, biomarkers, and risk scores manually with visualization
                </p>
              </div>
            </div>
            <Badge variant="default" className="bg-green-100 text-green-800">
              <Save className="h-3 w-3 mr-1" />
              Data Entry
            </Badge>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="data-entry" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="data-entry" className="flex items-center gap-2">
            <Plus className="h-4 w-4" />
            Data Entry
          </TabsTrigger>
          <TabsTrigger value="visualization" className="flex items-center gap-2">
            <Activity className="h-4 w-4" />
            Visualization
          </TabsTrigger>
        </TabsList>

        <TabsContent value="data-entry">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Vitals Section */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Heart className="h-5 w-5 text-red-500" />
                  Vitals
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="heart_rate">Heart Rate (bpm)</Label>
                  <Input
                    id="heart_rate"
                    type="number"
                    value={vitals.heart_rate}
                    onChange={(e) => handleVitalsChange('heart_rate', e.target.value)}
                    placeholder="60-100"
                  />
                </div>
                <div>
                  <Label htmlFor="bp_systolic">Systolic BP (mmHg)</Label>
                  <Input
                    id="bp_systolic"
                    type="number"
                    value={vitals.blood_pressure_systolic}
                    onChange={(e) => handleVitalsChange('blood_pressure_systolic', e.target.value)}
                    placeholder="120"
                  />
                </div>
                <div>
                  <Label htmlFor="bp_diastolic">Diastolic BP (mmHg)</Label>
                  <Input
                    id="bp_diastolic"
                    type="number"
                    value={vitals.blood_pressure_diastolic}
                    onChange={(e) => handleVitalsChange('blood_pressure_diastolic', e.target.value)}
                    placeholder="80"
                  />
                </div>
                <div>
                  <Label htmlFor="respiration">Respiration Rate (rpm)</Label>
                  <Input
                    id="respiration"
                    type="number"
                    value={vitals.respiration_rate}
                    onChange={(e) => handleVitalsChange('respiration_rate', e.target.value)}
                    placeholder="12-20"
                  />
                </div>
                <div>
                  <Label htmlFor="oxygen_sat">Oxygen Saturation (%)</Label>
                  <Input
                    id="oxygen_sat"
                    type="number"
                    value={vitals.oxygen_saturation}
                    onChange={(e) => handleVitalsChange('oxygen_saturation', e.target.value)}
                    placeholder="95-100"
                  />
                </div>
                <div>
                  <Label htmlFor="temperature">Body Temperature (°F)</Label>
                  <Input
                    id="temperature"
                    type="number"
                    step="0.1"
                    value={vitals.body_temperature}
                    onChange={(e) => handleVitalsChange('body_temperature', e.target.value)}
                    placeholder="98.6"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Biomarkers Section */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Droplets className="h-5 w-5 text-blue-500" />
                  Biomarkers
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="hemoglobin">Hemoglobin (g/dL)</Label>
                  <Input
                    id="hemoglobin"
                    type="number"
                    step="0.1"
                    value={biomarkers.hemoglobin}
                    onChange={(e) => handleBiomarkersChange('hemoglobin', e.target.value)}
                    placeholder="12.0-16.0"
                  />
                </div>
                <div>
                  <Label htmlFor="hba1c">HbA1c (%)</Label>
                  <Input
                    id="hba1c"
                    type="number"
                    step="0.1"
                    value={biomarkers.hba1c}
                    onChange={(e) => handleBiomarkersChange('hba1c', e.target.value)}
                    placeholder="4.0-6.0"
                  />
                </div>
                <div>
                  <Label htmlFor="cholesterol">Total Cholesterol (mg/dL)</Label>
                  <Input
                    id="cholesterol"
                    type="number"
                    value={biomarkers.total_cholesterol}
                    onChange={(e) => handleBiomarkersChange('total_cholesterol', e.target.value)}
                    placeholder="< 200"
                  />
                </div>
                <div>
                  <Label htmlFor="glucose">Blood Glucose (mg/dL)</Label>
                  <Input
                    id="glucose"
                    type="number"
                    value={biomarkers.blood_glucose}
                    onChange={(e) => handleBiomarkersChange('blood_glucose', e.target.value)}
                    placeholder="70-100"
                  />
                </div>
                <div>
                  <Label htmlFor="bilirubin">Bilirubin (mg/dL)</Label>
                  <Input
                    id="bilirubin"
                    type="number"
                    step="0.1"
                    value={biomarkers.bilirubin}
                    onChange={(e) => handleBiomarkersChange('bilirubin', e.target.value)}
                    placeholder="0.2-1.2"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Risk Scores Section */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5 text-orange-500" />
                  Risk Scores
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="cardio_risk">Cardiovascular Risk (%)</Label>
                  <Input
                    id="cardio_risk"
                    type="number"
                    step="0.1"
                    value={riskScores.cardiovascular_risk}
                    onChange={(e) => handleRiskScoresChange('cardiovascular_risk', e.target.value)}
                    placeholder="0-100"
                  />
                </div>
                <div>
                  <Label htmlFor="cardiac_risk">Cardiac Risk (%)</Label>
                  <Input
                    id="cardiac_risk"
                    type="number"
                    step="0.1"
                    value={riskScores.cardiac_risk}
                    onChange={(e) => handleRiskScoresChange('cardiac_risk', e.target.value)}
                    placeholder="0-100"
                  />
                </div>
                <div>
                  <Label htmlFor="diabetes_risk">Diabetes Risk (%)</Label>
                  <Input
                    id="diabetes_risk"
                    type="number"
                    step="0.1"
                    value={riskScores.diabetes_risk}
                    onChange={(e) => handleRiskScoresChange('diabetes_risk', e.target.value)}
                    placeholder="0-100"
                  />
                </div>
                <div>
                  <Label htmlFor="metabolic_risk">Metabolic Risk (%)</Label>
                  <Input
                    id="metabolic_risk"
                    type="number"
                    step="0.1"
                    value={riskScores.metabolic_risk}
                    onChange={(e) => handleRiskScoresChange('metabolic_risk', e.target.value)}
                    placeholder="0-100"
                  />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Save Button */}
          <div className="flex justify-center mt-6">
            <Button
              onClick={handleSave}
              disabled={isLoading}
              size="lg"
              className="bg-green-600 hover:bg-green-700"
            >
              <Save className="h-4 w-4 mr-2" />
              {isLoading ? 'Saving...' : 'Save Biomarker Data'}
            </Button>
          </div>
        </TabsContent>

        <TabsContent value="visualization">
          <BiomarkerDataVisualization />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default BiomarkerDataEntry;
