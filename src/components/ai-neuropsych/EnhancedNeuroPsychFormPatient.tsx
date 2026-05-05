import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import NeuroPsychFormFields from './forms/NeuroPsychFormFields';
import NeuroPsychAIInterpretation from './NeuroPsychAIInterpretation';
import PyTorchSpeechAnalysisEngine from './speech/PyTorchSpeechAnalysisEngine';
import SyntheticSpeechDataGenerator from './speech/SyntheticSpeechDataGenerator';
import BehavioralAnalysisEngine from './behavioral/BehavioralAnalysisEngine';
import { Brain, Save, Mic, Database, Eye } from 'lucide-react';

interface EnhancedNeuroPsychFormPatientProps {
  onSubmit: () => void;
}

interface SpeechData {
  negativeWords: number;
  totalWords: number;
  speechRate: number;
  sampleDuration: number;
  notes: string;
  prosodic_features?: any;
  emotional_tone?: any;
  clinical_interpretation?: string;
}

const initialSpeechData: SpeechData = {
  negativeWords: 0,
  totalWords: 0,
  speechRate: 0,
  sampleDuration: 0,
  notes: '',
};

const EnhancedNeuroPsychFormPatient: React.FC<EnhancedNeuroPsychFormPatientProps> = ({ onSubmit }) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isSaving, setIsSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('assessment');
  
  const [formData, setFormData] = useState({
    age: 30,
    gender: 'male',
    education_level: 'bachelor',
    marital_status: 'single',
    occupation: 'engineer',
    living_situation: 'alone',
    medical_history: '',
    current_medications: '',
    symptom_checklist: '',
    mood_assessment: '',
    cognitive_assessment: '',
    behavioral_observations: '',
    eeg_theta_electrodes: [0, 0, 0, 0],
    eeg_alpha_electrodes: [0, 0, 0, 0],
    eeg_beta_electrodes: [0, 0, 0, 0],
    ecg_lf_power: 0,
    ecg_hf_power: 0,
    ecg_sdnn: 0,
    facial_delta_fau: [0, 0, 0],
    facial_baseline_fau: [0, 0, 0],
  });
  const [speechData, setSpeechData] = useState<SpeechData>(initialSpeechData);
  const [speechAnalysisResults, setSpeechAnalysisResults] = useState<any>(null);
  const [showSyntheticData, setShowSyntheticData] = useState(false);

  const handleFormChange = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSpeechDataChange = (field: string, value: any) => {
    setSpeechData(prev => ({ ...prev, [field]: value }));
  };

  const calculateIndices = () => {
    const cli = (formData.eeg_theta_electrodes[0] + formData.eeg_alpha_electrodes[1]) / 2;
    const esi = (formData.ecg_lf_power + formData.ecg_hf_power) / 2;
    const ssi = speechData.negativeWords / (speechData.totalWords || 1);
    const fmi = (formData.facial_delta_fau[0] + formData.facial_baseline_fau[1]) / 2;
    const nprs = cli + esi + ssi + fmi;

    return { cli, esi, ssi, fmi, nprs };
  };

  const handleSpeechAnalysisComplete = (analysis: any) => {
    console.log('Speech analysis completed:', analysis);
    setSpeechAnalysisResults(analysis);
    
    // Update speech data with analysis results
    setSpeechData(prev => ({
      ...prev,
      prosodic_features: analysis.prosodicFeatures,
      emotional_tone: analysis.emotionalTone,
      clinical_interpretation: analysis.clinicalInterpretation
    }));
  };

  const handleSaveAssessment = async () => {
    if (!user) {
      toast({
        title: "Authentication Required",
        description: "Please log in to save your assessment.",
        variant: "destructive"
      });
      return;
    }

    setIsSaving(true);
    try {
      const assessmentData = {
        user_id: user.id,
        assessment_date: new Date().toISOString(),
        age: formData.age,
        gender: formData.gender,
        education_level: formData.education_level,
        marital_status: formData.marital_status,
        occupation: formData.occupation,
        living_situation: formData.living_situation,
        medical_history: formData.medical_history,
        current_medications: formData.current_medications,
        symptom_checklist: formData.symptom_checklist,
        mood_assessment: formData.mood_assessment,
        cognitive_assessment: formData.cognitive_assessment,
        behavioral_observations: formData.behavioral_observations,
        eeg_theta_electrodes: formData.eeg_theta_electrodes,
        eeg_alpha_electrodes: formData.eeg_alpha_electrodes,
        eeg_beta_electrodes: formData.eeg_beta_electrodes,
        ecg_lf_power: formData.ecg_lf_power,
        ecg_hf_power: formData.ecg_hf_power,
        ecg_sdnn: formData.ecg_sdnn,
        facial_delta_fau: formData.facial_delta_fau,
        facial_baseline_fau: formData.facial_baseline_fau,
        speech_negative_words: speechData.negativeWords,
        speech_total_words: speechData.totalWords,
        speech_rate: speechData.speechRate,
        speech_sample_duration: speechData.sampleDuration,
        speech_notes: speechData.notes,
        
        // Enhanced speech analysis data
        speech_prosodic_features: speechAnalysisResults?.prosodicFeatures || null,
        speech_emotional_tone: speechAnalysisResults?.emotionalTone || null,
        speech_dialect_analysis: speechAnalysisResults?.dialectAnalysis || null,
        speech_temporal_progression: speechAnalysisResults?.temporalProgression || null,
        speech_multimodal_fusion: speechAnalysisResults?.multimodalFusion || null,
        speech_clinical_interpretation: speechAnalysisResults?.clinicalInterpretation || null,
        speech_model_versions: speechAnalysisResults?.modelVersions || null,
      };

      const { error } = await supabase
        .from('neuropsychiatric_assessments')
        .insert([assessmentData]);

      if (error) throw error;

      toast({
        title: "Assessment Saved",
        description: "Your neuropsychiatric assessment with enhanced speech analysis has been saved successfully."
      });

      onSubmit();
    } catch (error) {
      console.error('Error saving assessment:', error);
      toast({
        title: "Save Failed",
        description: "Failed to save assessment. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-6 w-6 text-blue-600" />
            Enhanced Neuropsychiatric Assessment
          </CardTitle>
          <CardDescription>
            Comprehensive patient self-assessment with advanced PyTorch analysis and behavioral monitoring
          </CardDescription>
        </CardHeader>
      </Card>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="assessment">Assessment</TabsTrigger>
          <TabsTrigger value="speech">Speech Analysis</TabsTrigger>
          <TabsTrigger value="behavioral">Behavioral Analysis</TabsTrigger>
          <TabsTrigger value="synthetic">Synthetic Data</TabsTrigger>
        </TabsList>

        <TabsContent value="assessment" className="space-y-6">
          <Card>
            <CardContent className="pt-6">
              <NeuroPsychFormFields
                formData={formData}
                speechData={speechData}
                onFormChange={handleFormChange}
                onSpeechDataChange={handleSpeechDataChange}
              />
            </CardContent>
          </Card>

          {/* AI Interpretation */}
          <NeuroPsychAIInterpretation
            assessmentData={{
              age: formData.age,
              gender: formData.gender,
              education_level: formData.education_level,
              marital_status: formData.marital_status,
              occupation: formData.occupation,
              living_situation: formData.living_situation,
              medical_history: formData.medical_history,
              current_medications: formData.current_medications,
              symptom_checklist: formData.symptom_checklist,
              mood_assessment: formData.mood_assessment,
              cognitive_assessment: formData.cognitive_assessment,
              behavioral_observations: formData.behavioral_observations,
              eeg_theta_electrodes: formData.eeg_theta_electrodes,
              eeg_alpha_electrodes: formData.eeg_alpha_electrodes,
              eeg_beta_electrodes: formData.eeg_beta_electrodes,
              ecg_lf_power: formData.ecg_lf_power,
              ecg_hf_power: formData.ecg_hf_power,
              ecg_sdnn: formData.ecg_sdnn,
              facial_delta_fau: formData.facial_delta_fau,
              facial_baseline_fau: formData.facial_baseline_fau,
              speech_negative_words: speechData.negativeWords,
              speech_total_words: speechData.totalWords,
              speech_rate: speechData.speechRate,
              speech_sample_duration: speechData.sampleDuration,
              speech_notes: speechData.notes,
              speech_analysis: speechAnalysisResults
            }}
            indices={calculateIndices()}
          />
        </TabsContent>

        <TabsContent value="speech" className="space-y-6">
          {/* Enhanced PyTorch Speech Analysis */}
          <PyTorchSpeechAnalysisEngine
            speechData={{
              negativeWords: speechData.negativeWords,
              totalWords: speechData.totalWords,
              speechRate: speechData.speechRate,
              sampleDuration: speechData.sampleDuration,
              transcript: speechData.notes
            }}
            onAnalysisComplete={handleSpeechAnalysisComplete}
          />
        </TabsContent>

        <TabsContent value="behavioral" className="space-y-6">
          {/* New Behavioral Analysis Engine */}
          <BehavioralAnalysisEngine />
        </TabsContent>

        <TabsContent value="synthetic" className="space-y-6">
          {/* Synthetic Data Generator */}
          <SyntheticSpeechDataGenerator />
        </TabsContent>
      </Tabs>

      <div className="flex gap-4">
        <Button
          onClick={handleSaveAssessment}
          disabled={isSaving}
          className="bg-blue-600 hover:bg-blue-700"
        >
          {isSaving ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
              Saving...
            </>
          ) : (
            <>
              <Save className="h-4 w-4 mr-2" />
              Save Enhanced Assessment
            </>
          )}
        </Button>

        <Button
          onClick={() => setActiveTab('behavioral')}
          variant="outline"
          className="flex items-center gap-2"
        >
          <Eye className="h-4 w-4" />
          Behavioral Analysis
        </Button>
      </div>
    </div>
  );
};

export default EnhancedNeuroPsychFormPatient;
