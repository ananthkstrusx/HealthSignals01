
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Activity, Heart, Upload, Save } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface EEGECGData {
  eeg_theta_electrodes: number[];
  eeg_alpha_electrodes: number[];
  eeg_beta_electrodes: number[];
  ecg_lf_power: number;
  ecg_hf_power: number;
  ecg_sdnn: number;
  eeg_notes: string;
  ecg_notes: string;
}

const EEGECGDataCollection: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isRecording, setIsRecording] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  
  const [data, setData] = useState<EEGECGData>({
    eeg_theta_electrodes: [0, 0, 0, 0],
    eeg_alpha_electrodes: [0, 0, 0, 0],
    eeg_beta_electrodes: [0, 0, 0, 0],
    ecg_lf_power: 0,
    ecg_hf_power: 0,
    ecg_sdnn: 0,
    eeg_notes: '',
    ecg_notes: ''
  });

  const handleArrayChange = (field: keyof Pick<EEGECGData, 'eeg_theta_electrodes' | 'eeg_alpha_electrodes' | 'eeg_beta_electrodes'>, index: number, value: string) => {
    setData(prev => ({
      ...prev,
      [field]: prev[field].map((item, i) => i === index ? Number(value) || 0 : item)
    }));
  };

  const handleNumberChange = (field: keyof Pick<EEGECGData, 'ecg_lf_power' | 'ecg_hf_power' | 'ecg_sdnn'>, value: string) => {
    setData(prev => ({
      ...prev,
      [field]: Number(value) || 0
    }));
  };

  const handleTextChange = (field: keyof Pick<EEGECGData, 'eeg_notes' | 'ecg_notes'>, value: string) => {
    setData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const startRecording = () => {
    setIsRecording(true);
    toast({
      title: "Recording Started",
      description: "EEG and ECG data recording initiated"
    });
    
    // Simulate data collection - in real implementation, this would connect to hardware
    setTimeout(() => {
      setIsRecording(false);
      toast({
        title: "Recording Complete",
        description: "Data collection finished. Please review and save."
      });
    }, 10000); // 10 second simulation
  };

  const saveData = async () => {
    if (!user?.id) {
      toast({
        title: "Error",
        description: "You must be logged in to save data",
        variant: "destructive"
      });
      return;
    }

    setIsSaving(true);
    try {
      const assessmentData = {
        user_id: user.id,
        assessment_type: 'neuropsychiatric_eeg_ecg',
        assessment_date: new Date().toISOString(),
        ...data
      };

      const { error } = await supabase
        .from('neuropsychiatric_assessments')
        .insert([assessmentData]);

      if (error) {
        throw error;
      }

      toast({
        title: "Success",
        description: "EEG and ECG data saved successfully"
      });

      // Reset form
      setData({
        eeg_theta_electrodes: [0, 0, 0, 0],
        eeg_alpha_electrodes: [0, 0, 0, 0],
        eeg_beta_electrodes: [0, 0, 0, 0],
        ecg_lf_power: 0,
        ecg_hf_power: 0,
        ecg_sdnn: 0,
        eeg_notes: '',
        ecg_notes: ''
      });

    } catch (error) {
      console.error('Error saving data:', error);
      toast({
        title: "Error",
        description: "Failed to save data",
        variant: "destructive"
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="h-5 w-5 text-blue-600" />
          EEG & ECG Data Collection
          <Badge variant="outline">Real-time Monitoring</Badge>
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Record and analyze brainwave patterns and heart rate variability for neuropsychiatric assessment.
        </p>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Recording Controls */}
        <div className="flex gap-4">
          <Button
            onClick={startRecording}
            disabled={isRecording || isSaving}
            className="flex items-center gap-2"
          >
            <Activity className="h-4 w-4" />
            {isRecording ? 'Recording...' : 'Start Recording'}
          </Button>
          
          <Button
            onClick={saveData}
            disabled={isRecording || isSaving}
            variant="outline"
            className="flex items-center gap-2"
          >
            <Save className="h-4 w-4" />
            {isSaving ? 'Saving...' : 'Save Data'}
          </Button>
        </div>

        {/* EEG Data Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-4">
            <h3 className="font-semibold flex items-center gap-2">
              <Activity className="h-4 w-4" />
              EEG Electrode Data
            </h3>
            
            {/* Theta Waves */}
            <div>
              <Label className="text-sm font-medium">Theta Waves (4-8 Hz)</Label>
              <div className="grid grid-cols-4 gap-2 mt-2">
                {data.eeg_theta_electrodes.map((value, i) => (
                  <div key={i}>
                    <Label className="text-xs">E{i + 1}</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={value}
                      onChange={(e) => handleArrayChange('eeg_theta_electrodes', i, e.target.value)}
                      className="h-8"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Alpha Waves */}
            <div>
              <Label className="text-sm font-medium">Alpha Waves (8-12 Hz)</Label>
              <div className="grid grid-cols-4 gap-2 mt-2">
                {data.eeg_alpha_electrodes.map((value, i) => (
                  <div key={i}>
                    <Label className="text-xs">E{i + 1}</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={value}
                      onChange={(e) => handleArrayChange('eeg_alpha_electrodes', i, e.target.value)}
                      className="h-8"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Beta Waves */}
            <div>
              <Label className="text-sm font-medium">Beta Waves (12-30 Hz)</Label>
              <div className="grid grid-cols-4 gap-2 mt-2">
                {data.eeg_beta_electrodes.map((value, i) => (
                  <div key={i}>
                    <Label className="text-xs">E{i + 1}</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={value}
                      onChange={(e) => handleArrayChange('eeg_beta_electrodes', i, e.target.value)}
                      className="h-8"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div>
              <Label htmlFor="eeg_notes">EEG Notes</Label>
              <Textarea
                id="eeg_notes"
                value={data.eeg_notes}
                onChange={(e) => handleTextChange('eeg_notes', e.target.value)}
                placeholder="Observations about EEG patterns, electrode placement, signal quality..."
                className="mt-1"
              />
            </div>
          </div>

          {/* ECG Data Section */}
          <div className="space-y-4">
            <h3 className="font-semibold flex items-center gap-2">
              <Heart className="h-4 w-4 text-red-500" />
              ECG/HRV Data
            </h3>

            <div className="space-y-4">
              <div>
                <Label htmlFor="ecg_lf_power">LF Power (Low Frequency)</Label>
                <Input
                  id="ecg_lf_power"
                  type="number"
                  step="0.01"
                  value={data.ecg_lf_power}
                  onChange={(e) => handleNumberChange('ecg_lf_power', e.target.value)}
                  placeholder="0.00"
                />
              </div>

              <div>
                <Label htmlFor="ecg_hf_power">HF Power (High Frequency)</Label>
                <Input
                  id="ecg_hf_power"
                  type="number"
                  step="0.01"
                  value={data.ecg_hf_power}
                  onChange={(e) => handleNumberChange('ecg_hf_power', e.target.value)}
                  placeholder="0.00"
                />
              </div>

              <div>
                <Label htmlFor="ecg_sdnn">SDNN (Standard Deviation of NN intervals)</Label>
                <Input
                  id="ecg_sdnn"
                  type="number"
                  step="0.01"
                  value={data.ecg_sdnn}
                  onChange={(e) => handleNumberChange('ecg_sdnn', e.target.value)}
                  placeholder="0.00"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="ecg_notes">ECG/HRV Notes</Label>
              <Textarea
                id="ecg_notes"
                value={data.ecg_notes}
                onChange={(e) => handleTextChange('ecg_notes', e.target.value)}
                placeholder="Observations about heart rate variability, rhythm patterns, autonomic function..."
                className="mt-1"
              />
            </div>
          </div>
        </div>

        {isRecording && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-center gap-2 text-blue-700">
              <Activity className="h-4 w-4 animate-pulse" />
              <span className="font-medium">Recording in progress...</span>
            </div>
            <p className="text-sm text-blue-600 mt-1">
              Collecting real-time EEG and ECG data. Please remain still and relaxed.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default EEGECGDataCollection;
