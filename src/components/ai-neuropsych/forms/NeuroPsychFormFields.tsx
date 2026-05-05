
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Separator } from '@/components/ui/separator';
import { Brain, Heart, Mic, Camera } from 'lucide-react';

interface NeuroPsychFormFieldsProps {
  formData: any;
  speechData: any;
  onFormChange: (field: string, value: any) => void;
  onSpeechDataChange: (field: string, value: any) => void;
}

const NeuroPsychFormFields: React.FC<NeuroPsychFormFieldsProps> = ({
  formData,
  speechData,
  onFormChange,
  onSpeechDataChange
}) => {
  return (
    <div className="space-y-6">
      {/* Demographics */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-4 w-4" />
            Demographics
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="age">Age</Label>
            <Input
              id="age"
              type="number"
              value={formData.age}
              onChange={(e) => onFormChange('age', parseInt(e.target.value))}
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="gender">Gender</Label>
            <Select value={formData.gender} onValueChange={(value) => onFormChange('gender', value)}>
              <SelectTrigger className="mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="male">Male</SelectItem>
                <SelectItem value="female">Female</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="education">Education Level</Label>
            <Select value={formData.education_level} onValueChange={(value) => onFormChange('education_level', value)}>
              <SelectTrigger className="mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="high_school">High School</SelectItem>
                <SelectItem value="bachelor">Bachelor's Degree</SelectItem>
                <SelectItem value="master">Master's Degree</SelectItem>
                <SelectItem value="doctorate">Doctorate</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="marital_status">Marital Status</Label>
            <Select value={formData.marital_status} onValueChange={(value) => onFormChange('marital_status', value)}>
              <SelectTrigger className="mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="single">Single</SelectItem>
                <SelectItem value="married">Married</SelectItem>
                <SelectItem value="divorced">Divorced</SelectItem>
                <SelectItem value="widowed">Widowed</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* EEG Data */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-4 w-4 text-blue-600" />
            EEG Measurements
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>Theta Band Electrodes (μV²)</Label>
            <div className="grid grid-cols-4 gap-2 mt-2">
              {formData.eeg_theta_electrodes.map((value: number, index: number) => (
                <Input
                  key={index}
                  type="number"
                  step="0.1"
                  value={value}
                  onChange={(e) => {
                    const newValues = [...formData.eeg_theta_electrodes];
                    newValues[index] = parseFloat(e.target.value) || 0;
                    onFormChange('eeg_theta_electrodes', newValues);
                  }}
                />
              ))}
            </div>
          </div>
          <div>
            <Label>Alpha Band Electrodes (μV²)</Label>
            <div className="grid grid-cols-4 gap-2 mt-2">
              {formData.eeg_alpha_electrodes.map((value: number, index: number) => (
                <Input
                  key={index}
                  type="number"
                  step="0.1"
                  value={value}
                  onChange={(e) => {
                    const newValues = [...formData.eeg_alpha_electrodes];
                    newValues[index] = parseFloat(e.target.value) || 0;
                    onFormChange('eeg_alpha_electrodes', newValues);
                  }}
                />
              ))}
            </div>
          </div>
          <div>
            <Label>Beta Band Electrodes (μV²)</Label>
            <div className="grid grid-cols-4 gap-2 mt-2">
              {formData.eeg_beta_electrodes.map((value: number, index: number) => (
                <Input
                  key={index}
                  type="number"
                  step="0.1"
                  value={value}
                  onChange={(e) => {
                    const newValues = [...formData.eeg_beta_electrodes];
                    newValues[index] = parseFloat(e.target.value) || 0;
                    onFormChange('eeg_beta_electrodes', newValues);
                  }}
                />
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ECG/HRV Data */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Heart className="h-4 w-4 text-red-600" />
            ECG/HRV Data
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <Label htmlFor="ecg_lf_power">LF Power (ms²)</Label>
            <Input
              id="ecg_lf_power"
              type="number"
              step="0.1"
              value={formData.ecg_lf_power}
              onChange={(e) => onFormChange('ecg_lf_power', parseFloat(e.target.value) || 0)}
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="ecg_hf_power">HF Power (ms²)</Label>
            <Input
              id="ecg_hf_power"
              type="number"
              step="0.1"
              value={formData.ecg_hf_power}
              onChange={(e) => onFormChange('ecg_hf_power', parseFloat(e.target.value) || 0)}
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="ecg_sdnn">SDNN (ms)</Label>
            <Input
              id="ecg_sdnn"
              type="number"
              step="0.1"
              value={formData.ecg_sdnn}
              onChange={(e) => onFormChange('ecg_sdnn', parseFloat(e.target.value) || 0)}
              className="mt-1"
            />
          </div>
        </CardContent>
      </Card>

      {/* Speech Analysis */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mic className="h-4 w-4 text-green-600" />
            Speech Analysis
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="speech_negative_words">Negative Words Count</Label>
            <Input
              id="speech_negative_words"
              type="number"
              value={speechData.negativeWords}
              onChange={(e) => onSpeechDataChange('negativeWords', parseInt(e.target.value) || 0)}
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="speech_total_words">Total Words</Label>
            <Input
              id="speech_total_words"
              type="number"
              value={speechData.totalWords}
              onChange={(e) => onSpeechDataChange('totalWords', parseInt(e.target.value) || 0)}
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="speech_rate">Speech Rate (WPM)</Label>
            <Input
              id="speech_rate"
              type="number"
              step="0.1"
              value={speechData.speechRate}
              onChange={(e) => onSpeechDataChange('speechRate', parseFloat(e.target.value) || 0)}
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="speech_duration">Sample Duration (seconds)</Label>
            <Input
              id="speech_duration"
              type="number"
              step="0.1"
              value={speechData.sampleDuration}
              onChange={(e) => onSpeechDataChange('sampleDuration', parseFloat(e.target.value) || 0)}
              className="mt-1"
            />
          </div>
          <div className="md:col-span-2">
            <Label htmlFor="speech_notes">Speech Notes/Transcript</Label>
            <Textarea
              id="speech_notes"
              value={speechData.notes}
              onChange={(e) => onSpeechDataChange('notes', e.target.value)}
              placeholder="Enter speech transcript or notes..."
              className="mt-1"
              rows={4}
            />
          </div>
        </CardContent>
      </Card>

      {/* Facial Expression Data */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Camera className="h-4 w-4 text-purple-600" />
            Facial Expression Analysis
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>Delta FAU Intensity</Label>
            <div className="grid grid-cols-3 gap-2 mt-2">
              {formData.facial_delta_fau.map((value: number, index: number) => (
                <Input
                  key={index}
                  type="number"
                  step="0.1"
                  value={value}
                  onChange={(e) => {
                    const newValues = [...formData.facial_delta_fau];
                    newValues[index] = parseFloat(e.target.value) || 0;
                    onFormChange('facial_delta_fau', newValues);
                  }}
                />
              ))}
            </div>
          </div>
          <div>
            <Label>Baseline FAU Intensity</Label>
            <div className="grid grid-cols-3 gap-2 mt-2">
              {formData.facial_baseline_fau.map((value: number, index: number) => (
                <Input
                  key={index}
                  type="number"
                  step="0.1"
                  value={value}
                  onChange={(e) => {
                    const newValues = [...formData.facial_baseline_fau];
                    newValues[index] = parseFloat(e.target.value) || 0;
                    onFormChange('facial_baseline_fau', newValues);
                  }}
                />
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Clinical Assessments */}
      <Card>
        <CardHeader>
          <CardTitle>Clinical Assessments</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="medical_history">Medical History</Label>
            <Textarea
              id="medical_history"
              value={formData.medical_history}
              onChange={(e) => onFormChange('medical_history', e.target.value)}
              placeholder="Enter medical history..."
              className="mt-1"
              rows={3}
            />
          </div>
          <div>
            <Label htmlFor="current_medications">Current Medications</Label>
            <Textarea
              id="current_medications"
              value={formData.current_medications}
              onChange={(e) => onFormChange('current_medications', e.target.value)}
              placeholder="Enter current medications..."
              className="mt-1"
              rows={3}
            />
          </div>
          <div>
            <Label htmlFor="symptom_checklist">Symptom Checklist</Label>
            <Textarea
              id="symptom_checklist"
              value={formData.symptom_checklist}
              onChange={(e) => onFormChange('symptom_checklist', e.target.value)}
              placeholder="Enter symptoms..."
              className="mt-1"
              rows={3}
            />
          </div>
          <div>
            <Label htmlFor="mood_assessment">Mood Assessment</Label>
            <Textarea
              id="mood_assessment"
              value={formData.mood_assessment}
              onChange={(e) => onFormChange('mood_assessment', e.target.value)}
              placeholder="Enter mood assessment notes..."
              className="mt-1"
              rows={3}
            />
          </div>
          <div>
            <Label htmlFor="cognitive_assessment">Cognitive Assessment</Label>
            <Textarea
              id="cognitive_assessment"
              value={formData.cognitive_assessment}
              onChange={(e) => onFormChange('cognitive_assessment', e.target.value)}
              placeholder="Enter cognitive assessment notes..."
              className="mt-1"
              rows={3}
            />
          </div>
          <div>
            <Label htmlFor="behavioral_observations">Behavioral Observations</Label>
            <Textarea
              id="behavioral_observations"
              value={formData.behavioral_observations}
              onChange={(e) => onFormChange('behavioral_observations', e.target.value)}
              placeholder="Enter behavioral observations..."
              className="mt-1"
              rows={3}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default NeuroPsychFormFields;
