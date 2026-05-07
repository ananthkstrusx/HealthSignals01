// @deprecated UnifiedCameraProvider migration

import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Mic, Square, Play, Upload, Save, Volume2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useUnifiedCamera } from '@/camera/useUnifiedCamera';

const SpeechRecorder: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const audioRef = useRef<HTMLAudioElement>(null);
  
  const [isRecording, setIsRecording] = useState(false);
  const { acquireCameraStream } = useUnifiedCamera();
  const [recordedAudio, setRecordedAudio] = useState<string | null>(null);
  const [recordingTime, setRecordingTime] = useState(0);
  const [audioLevel, setAudioLevel] = useState(0);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [audioContext, setAudioContext] = useState<AudioContext | null>(null);
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null);

  // Timer for recording duration
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isRecording) {
      interval = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
    } else {
      setRecordingTime(0);
    }
    return () => clearInterval(interval);
  }, [isRecording]);

  // Audio level monitoring
  useEffect(() => {
    let animationFrame: number;
    
    if (isRecording && analyser) {
      const updateAudioLevel = () => {
        const dataArray = new Uint8Array(analyser.frequencyBinCount);
        analyser.getByteFrequencyData(dataArray);
        
        const average = dataArray.reduce((sum, value) => sum + value, 0) / dataArray.length;
        setAudioLevel(average);
        
        animationFrame = requestAnimationFrame(updateAudioLevel);
      };
      updateAudioLevel();
    }
    
    return () => {
      if (animationFrame) {
        cancelAnimationFrame(animationFrame);
      }
    };
  }, [isRecording, analyser]);

  const startRecording = useCallback(async () => {
    try {
      const stream = await acquireCameraStream({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          sampleRate: 44100
        }
      });

      // Set up audio context for level monitoring
      const context = new AudioContext();
      const source = context.createMediaStreamSource(stream);
      const analyserNode = context.createAnalyser();
      analyserNode.fftSize = 256;
      source.connect(analyserNode);
      
      setAudioContext(context);
      setAnalyser(analyserNode);

      recordedChunksRef.current = [];
      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: 'audio/webm;codecs=opus'
      });

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          recordedChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: 'audio/webm' });
        const url = URL.createObjectURL(blob);
        setRecordedAudio(url);
        setIsRecording(false);
        setAudioLevel(0);
        
        // Clean up audio context
        stream.getTracks().forEach(track => track.stop());
        context.close();
        
        toast({
          title: "Recording Complete",
          description: "Speech recording completed successfully"
        });
      };

      mediaRecorderRef.current = mediaRecorder;
      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);

      toast({
        title: "Recording Started",
        description: "Speak clearly into your microphone"
      });

    } catch (error) {
      console.error('Error accessing microphone:', error);
      toast({
        title: "Microphone Error",
        description: "Could not access microphone. Please check permissions.",
        variant: "destructive"
      });
    }
  }, [toast]);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current?.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
  }, []);

  const analyzeAudio = async () => {
    if (!recordedAudio || !user?.id) return;

    setIsAnalyzing(true);
    try {
      const response = await fetch(recordedAudio);
      const audioBlob = await response.blob();
      
      // Convert to base64 for analysis
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64Data = reader.result as string;
        const base64Audio = base64Data.split(',')[1];

        try {
          const { data, error } = await supabase.functions.invoke('speech-analysis', {
            body: {
              audio: base64Audio,
              duration: recordingTime,
              user_id: user.id
            }
          });

          if (error) throw error;

          // Save analysis results to database
          const analysisData = {
            user_id: user.id,
            session_id: crypto.randomUUID(),
            audio_duration: recordingTime,
            pitch_mean: data.prosodic_features?.pitch_mean || 0,
            pitch_variance: data.prosodic_features?.pitch_variance || 0,
            intensity_mean: data.prosodic_features?.intensity_mean || 0,
            speech_rate: data.prosodic_features?.speech_rate || 0,
            emotional_valence: data.emotional_analysis?.valence || 0,
            emotional_arousal: data.emotional_analysis?.arousal || 0,
            linguistic_markers: data.linguistic_analysis || {},
            pytorch_model_output: data.pytorch_analysis || {},
            model_confidence: data.confidence || 0,
            clinical_interpretation: data.clinical_summary || ''
          };

          const { error: dbError } = await supabase
            .from('neuropsych_speech_analysis')
            .insert([analysisData]);

          if (dbError) throw dbError;

          toast({
            title: "Analysis Complete",
            description: "Speech analysis completed and saved successfully"
          });

          console.log('Speech analysis results:', data);
        } catch (error) {
          console.error('Analysis error:', error);
          toast({
            title: "Analysis Error",
            description: "Failed to analyze speech recording",
            variant: "destructive"
          });
        }
      };
      reader.readAsDataURL(audioBlob);

    } catch (error) {
      console.error('Error analyzing audio:', error);
      toast({
        title: "Error",
        description: "Failed to process audio for analysis",
        variant: "destructive"
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const saveRecording = async () => {
    if (!recordedAudio || !user?.id) return;

    setIsSaving(true);
    try {
      const response = await fetch(recordedAudio);
      const audioBlob = await response.blob();
      
      // Upload to Supabase Storage
      const fileName = `speech-recording-${user.id}-${Date.now()}.webm`;
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('speech-recordings')
        .upload(fileName, audioBlob);

      if (uploadError) throw uploadError;

      // Save metadata to database
      const { error: dbError } = await supabase
        .from('speech_data')
        .insert([{
          session_id: crypto.randomUUID(),
          raw_audio: { 
            file_path: uploadData.path,
            duration: recordingTime,
            file_size: audioBlob.size
          },
          sentiment_scores: {}
        }]);

      if (dbError) throw dbError;

      toast({
        title: "Success",
        description: "Speech recording saved successfully"
      });

      // Clean up
      URL.revokeObjectURL(recordedAudio);
      setRecordedAudio(null);

    } catch (error) {
      console.error('Error saving recording:', error);
      toast({
        title: "Error",
        description: "Failed to save recording",
        variant: "destructive"
      });
    } finally {
      setIsSaving(false);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Mic className="h-5 w-5 text-purple-600" />
          Speech Data Collection
          <Badge variant="outline">Audio Recording</Badge>
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Record speech samples for prosodic analysis, emotional tone detection, and linguistic pattern recognition.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Recording Controls */}
        <div className="flex gap-2 flex-wrap">
          {!isRecording ? (
            <Button onClick={startRecording} className="flex items-center gap-2">
              <Mic className="h-4 w-4" />
              Start Recording
            </Button>
          ) : (
            <Button onClick={stopRecording} variant="destructive" className="flex items-center gap-2">
              <Square className="h-4 w-4" />
              Stop Recording
            </Button>
          )}
        </div>

        {/* Recording Status */}
        {isRecording && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 space-y-3">
            <div className="flex items-center gap-2 text-red-700">
              <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
              <span className="font-mono text-lg font-bold">{formatTime(recordingTime)}</span>
              <span className="text-sm">Recording speech...</span>
            </div>
            
            {/* Audio Level Indicator */}
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm text-red-600">
                <Volume2 className="h-3 w-3" />
                <span>Audio Level</span>
              </div>
              <Progress value={audioLevel / 2.55} className="h-2" />
            </div>
          </div>
        )}

        {/* Recorded Audio Playback */}
        {recordedAudio && (
          <div className="border rounded-lg p-4 space-y-4">
            <h3 className="font-medium">Recorded Speech Sample</h3>
            
            <audio
              ref={audioRef}
              src={recordedAudio}
              controls
              className="w-full"
            />
            
            <div className="flex gap-2">
              <Button
                onClick={analyzeAudio}
                disabled={isAnalyzing}
                className="flex items-center gap-2"
              >
                <Upload className="h-4 w-4" />
                {isAnalyzing ? 'Analyzing...' : 'Analyze Speech'}
              </Button>
              
              <Button
                onClick={saveRecording}
                disabled={isSaving}
                variant="outline"
                className="flex items-center gap-2"
              >
                <Save className="h-4 w-4" />
                {isSaving ? 'Saving...' : 'Save Recording'}
              </Button>
            </div>
          </div>
        )}

        {/* Instructions */}
        <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
          <h4 className="font-medium text-purple-900 mb-2">Recording Instructions:</h4>
          <ul className="text-sm text-purple-700 space-y-1">
            <li>• Speak clearly and naturally into your microphone</li>
            <li>• Read a provided passage or speak spontaneously for 2-5 minutes</li>
            <li>• Include various emotions and tones in your speech</li>
            <li>• Ensure good audio quality with minimal background noise</li>
            <li>• The AI will analyze prosodic features, sentiment, and linguistic patterns</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
};

export default SpeechRecorder;
