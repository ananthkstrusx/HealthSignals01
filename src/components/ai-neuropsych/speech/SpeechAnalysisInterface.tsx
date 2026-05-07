// @deprecated UnifiedCameraProvider migration
import React, { useState, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Mic, Upload, Play, Pause, FileAudio, Loader2, AlertCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { SpeechAnalysisResults } from './SpeechAnalysisResults';
import { useNeuropsychAssessments } from '@/hooks/ai-neuropsych/useNeuropsychAssessments';
import { useAuditLogger } from '@/hooks/ai-neuropsych/useAuditLogger';
import { useAuth } from '@/contexts/auth/AuthProvider';
import { useUnifiedCamera } from '@/camera/useUnifiedCamera';

interface SpeechAnalysisData {
  acoustic_features: {
    pitch_mean: number;
    speech_rate: number;
    pause_ratio: number;
  };
  emotion: {
    dominant_emotion: string;
    confidence: number;
    VSI: number;
  };
  linguistic: {
    lexical_diversity: number;
    sentiment: string;
    coherence: number;
    transcript: string;
  };
  scores: {
    CCS: number;
    ATS: number;
    SNI: number;
    risk_band: string;
  };
  insights: string;
}

export const SpeechAnalysisInterface: React.FC = () => {
  const [isRecording, setIsRecording] = useState(false);
  const { acquireCameraStream } = useUnifiedCamera();
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [recordingTime, setRecordingTime] = useState(0);
  const [analysisResults, setAnalysisResults] = useState<SpeechAnalysisData | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const { createAssessment, refetch } = useNeuropsychAssessments();
  const { logCreate } = useAuditLogger();
  const { user } = useAuth();

  const startRecording = async () => {
    try {
      const stream = await acquireCameraStream({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        setAudioBlob(audioBlob);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);

      timerRef.current = setInterval(() => {
        setRecordingTime(prev => {
          const newTime = prev + 1;
          if (newTime >= 60) {
            stopRecording(true); // Pass true to trigger auto-analysis
            return 60;
          }
          return newTime;
        });
      }, 1000);

      toast({
        title: "Recording Started",
        description: "Speak clearly for up to 60 seconds"});
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to access microphone",
        variant: "destructive"});
    }
  };

  const stopRecording = (autoAnalyze = false) => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
      
      // If auto-analyze is requested (60 second limit), trigger analysis
      if (autoAnalyze) {
        setTimeout(() => {
          // Wait for audioBlob to be set by onstop handler
          analyzeAudio();
        }, 1000);
      }
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        toast({
          title: "File Too Large",
          description: "Please upload a file smaller than 10MB",
          variant: "destructive"});
        return;
      }
      setAudioBlob(file);
      toast({
        title: "File Uploaded",
        description: `${file.name} ready for analysis`});
    }
  };

  const analyzeAudio = async () => {
    if (!audioBlob || !user?.id) return;

    setIsAnalyzing(true);
    setIsSaving(true);
    
    try {
      // First, upload audio to storage
      const timestamp = Date.now();
      const fileName = `speech-recordings/${user.id}/${timestamp}.webm`;
      
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('neuropsych-recordings')
        .upload(fileName, audioBlob, {
          contentType: audioBlob.type,
          upsert: false
        });

      if (uploadError) {
        console.error('Upload error:', uploadError);
        throw new Error('Failed to upload audio file');
      }

      // SECURITY: Use signed URL with 24 hour expiration for HIPAA/PDPA compliance
      const { data: urlData, error: urlError } = await supabase.storage
        .from('neuropsych-recordings')
        .createSignedUrl(fileName, 86400); // 24 hour expiration
      
      if (urlError || !urlData?.signedUrl) {
        throw new Error('Failed to create secure access URL');
      }
      
      const publicUrl = urlData.signedUrl;
      
      setAudioUrl(publicUrl);

      // Convert blob to base64 for analysis
      const reader = new FileReader();
      reader.readAsDataURL(audioBlob);
      reader.onloadend = async () => {
        const base64Audio = reader.result?.toString().split(',')[1];

        const { data, error } = await supabase.functions.invoke('speech-neuro-analysis', {
          body: { 
            audioBase64: base64Audio,
            duration: recordingTime 
          }
        });

        if (error) throw error;

        setAnalysisResults(data);
        setIsAnalyzing(false);

        // Save to database
        const assessment = await createAssessment({
          assessment_type: 'speech',
          assessment_date: new Date().toISOString(),
          speech_audio_url: publicUrl,
          speech_transcript: data.linguistic?.transcript || '',
          speech_analysis: data,
          anxiety_score: data.scores?.ATS || 0,
          depression_score: data.scores?.CCS || 0,
          mood_score: data.emotion?.VSI || 0,
          status: 'analyzed',
          clinician_approved: false,
          metadata: {
            recording_duration: recordingTime,
            analysis_timestamp: new Date().toISOString()
          }
        });

        if (assessment) {
          logCreate(assessment.id, 'speech');
        }

        await refetch();
        setIsSaving(false);

        toast({
          title: "Analysis Complete & Saved",
          description: "Speech analysis saved to patient history"});
      };
    } catch (error) {
      console.error('Analysis error:', error);
      toast({
        title: "Analysis Failed",
        description: error instanceof Error ? error.message : "Please try again",
        variant: "destructive"});
      setIsAnalyzing(false);
      setIsSaving(false);
    }
  };

  const clearAudio = () => {
    setAudioBlob(null);
    setAudioUrl(null);
    setAnalysisResults(null);
    setRecordingTime(0);
  };

  return (
    <div className="space-y-6">
      <Card className="border-primary/20 bg-gradient-to-r from-primary/5 to-accent/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-primary">
            <Mic className="h-6 w-6" />
            Speech Analysis for Neuropsychiatric Assessment
          </CardTitle>
          <CardDescription>
            Record or upload a 60-second voice sample for comprehensive cognitive and emotional analysis
          </CardDescription>
          <div className="flex gap-2 mt-2 flex-wrap">
            <Badge variant="outline" className="text-primary border-primary/30">
              Emotion Detection
            </Badge>
            <Badge variant="outline" className="text-purple-700 dark:text-purple-400 border-purple-300 dark:border-purple-700">
              Cognitive Coherence
            </Badge>
            <Badge variant="outline" className="text-green-700 dark:text-green-400 border-green-300 dark:border-green-700">
              Stress Analysis
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Recording/Upload Controls */}
          <div className="grid md:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Record Audio</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {!isRecording && !audioBlob && (
                  <Button onClick={startRecording} className="w-full" size="lg">
                    <Mic className="mr-2 h-4 w-4" />
                    Start Recording
                  </Button>
                )}
                {isRecording && (
                  <>
                    <div className="text-center">
                      <div className="text-3xl font-bold text-blue-600 mb-2">
                        {recordingTime}s / 60s
                      </div>
                      <Progress value={(recordingTime / 60) * 100} className="mb-4" />
                    </div>
                    <Button onClick={() => stopRecording(false)} variant="destructive" className="w-full" size="lg">
                      <Pause className="mr-2 h-4 w-4" />
                      Stop Recording
                    </Button>
                  </>
                )}
                {audioBlob && !isRecording && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-green-600">
                      <FileAudio className="h-4 w-4" />
                      <span className="text-sm">Audio recorded ({recordingTime}s)</span>
                    </div>
                    <Button onClick={clearAudio} variant="outline" className="w-full">
                      Clear & Record Again
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Upload Audio File</CardTitle>
              </CardHeader>
              <CardContent>
                <input
                  type="file"
                  ref={fileInputRef}
                  accept="audio/wav,audio/mp3,audio/m4a,audio/webm"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <Button 
                  onClick={() => fileInputRef.current?.click()} 
                  variant="outline" 
                  className="w-full"
                  size="lg"
                  disabled={isRecording}
                >
                  <Upload className="mr-2 h-4 w-4" />
                  Upload Audio File
                </Button>
                <p className="text-xs text-muted-foreground mt-2">
                  Supported: WAV, MP3, M4A (max 10MB)
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Analysis Button */}
          {audioBlob && !analysisResults && (
            <Card className="border-green-500/20 bg-green-500/5">
              <CardContent className="pt-6">
                <Button 
                  onClick={analyzeAudio} 
                  disabled={isAnalyzing || isSaving}
                  className="w-full"
                  size="lg"
                >
                  {isAnalyzing || isSaving ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      {isAnalyzing ? 'Analyzing Speech...' : 'Saving to Records...'}
                    </>
                  ) : (
                    <>
                      <Play className="mr-2 h-4 w-4" />
                      Analyze & Save Speech
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Privacy Notice */}
          <Card className="border-yellow-500/20 bg-yellow-500/5">
            <CardContent className="pt-4">
              <div className="flex gap-2">
                <AlertCircle className="h-5 w-5 text-yellow-600 dark:text-yellow-500 flex-shrink-0 mt-0.5" />
                <div className="text-sm text-yellow-800 dark:text-yellow-200">
                  <p className="font-semibold mb-1">Privacy & Data Retention</p>
                  <ul className="list-disc list-inside space-y-1 text-xs text-yellow-700 dark:text-yellow-300">
                    <li>Audio files are encrypted (AES-256) and processed securely</li>
                    <li>Raw audio is retained for 60 days, then deleted</li>
                    <li>Only derived features and embeddings are stored long-term</li>
                    <li>You can request data deletion anytime</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </CardContent>
      </Card>

      {/* Results Display */}
      {analysisResults && (
        <SpeechAnalysisResults data={analysisResults} onNewAnalysis={clearAudio} />
      )}
    </div>
  );
};
