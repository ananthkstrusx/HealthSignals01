// @deprecated UnifiedCameraProvider migration

import React, { useState, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Mic, MicOff, Type, Brain, Heart } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useUnifiedCamera } from '@/camera/useUnifiedCamera';

interface EmotionResult {
  emotion: string;
  confidence: number;
  color: string;
}

interface SentimentResult {
  label: string;
  score: number;
  confidence: number;
}

interface AnalysisResult {
  sentiment: SentimentResult;
  emotions: EmotionResult[];
  text: string;
  inputType: 'text' | 'voice';
  timestamp: string;
}

const SentimentEmotionClassifier: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [textInput, setTextInput] = useState('');
  const { acquireCameraStream } = useUnifiedCamera();
  const [isRecording, setIsRecording] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const emotionColors = {
    joy: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    sadness: 'bg-blue-100 text-blue-800 border-blue-200',
    anger: 'bg-red-100 text-red-800 border-red-200',
    fear: 'bg-purple-100 text-purple-800 border-purple-200',
    surprise: 'bg-green-100 text-green-800 border-green-200',
    disgust: 'bg-gray-100 text-gray-800 border-gray-200',
    neutral: 'bg-gray-50 text-gray-700 border-gray-100'
  };

  const startRecording = async () => {
    try {
      const stream = await acquireCameraStream({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data);
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        processVoiceInput(audioBlob);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (error) {
      console.error('Error starting recording:', error);
      toast({
        title: "Recording Error",
        description: "Failed to start recording. Please check microphone permissions.",
        variant: "destructive"
      });
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const processVoiceInput = async (audioBlob: Blob) => {
    setIsAnalyzing(true);
    try {
      // Convert audio to base64 for edge function
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64Audio = (reader.result as string).split(',')[1];
        
        // First, transcribe the audio
        const { data: transcriptionData, error: transcriptionError } = await supabase.functions.invoke('voice-to-text', {
          body: { audio: base64Audio }
        });

        if (transcriptionError) {
          throw new Error('Transcription failed: ' + transcriptionError.message);
        }

        const transcribedText = transcriptionData.text;
        
        // Then analyze sentiment and emotion
        await analyzeSentimentEmotion(transcribedText, 'voice');
      };
      reader.readAsDataURL(audioBlob);
    } catch (error) {
      console.error('Voice processing error:', error);
      toast({
        title: "Analysis Error",
        description: "Failed to process voice input",
        variant: "destructive"
      });
      setIsAnalyzing(false);
    }
  };

  const analyzeSentimentEmotion = async (text: string, inputType: 'text' | 'voice') => {
    if (!text.trim()) {
      toast({
        title: "Input Required",
        description: "Please provide text or voice input to analyze",
        variant: "destructive"
      });
      return;
    }

    setIsAnalyzing(true);
    try {
      const { data, error } = await supabase.functions.invoke('sentiment-emotion-analysis', {
        body: { 
          text: text.trim(),
          inputType,
          userId: user?.id 
        }
      });

      if (error) {
        throw new Error(error.message);
      }

      const result: AnalysisResult = {
        sentiment: data.sentiment,
        emotions: data.emotions,
        text: text.trim(),
        inputType,
        timestamp: new Date().toISOString()
      };

      setAnalysisResult(result);

      // Store result in database using raw query to avoid type issues
      const { error: insertError } = await supabase
        .from('sentiment_emotion_analyses')
        .insert({
          user_id: user?.id,
          text: text.trim(),
          input_type: inputType,
          sentiment_label: data.sentiment.label,
          sentiment_score: data.sentiment.score,
          sentiment_confidence: data.sentiment.confidence,
          emotions: data.emotions,
          analysis_date: new Date().toISOString()
        });

      if (insertError) {
        console.error('Error storing analysis:', insertError);
      }

      toast({
        title: "Analysis Complete",
        description: `Analyzed ${inputType} input with ${(data.sentiment.confidence * 100).toFixed(1)}% confidence`});

    } catch (error) {
      console.error('Sentiment analysis error:', error);
      toast({
        title: "Analysis Error",
        description: "Failed to analyze sentiment and emotions",
        variant: "destructive"
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const getSentimentColor = (label: string) => {
    switch (label.toLowerCase()) {
      case 'positive': return 'text-green-600 bg-green-50 border-green-200';
      case 'negative': return 'text-red-600 bg-red-50 border-red-200';
      case 'neutral': return 'text-gray-600 bg-gray-50 border-gray-200';
      default: return 'text-blue-600 bg-blue-50 border-blue-200';
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-6 w-6 text-purple-600" />
            Sentiment & Emotion Classifier
          </CardTitle>
          <CardDescription>
            Analyze text or voice input to detect sentiment and emotions with AI confidence scoring
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Text Input Section */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Type className="h-5 w-5 text-blue-600" />
              <h4 className="font-semibold">Text Analysis</h4>
            </div>
            <Textarea
              placeholder="Enter text to analyze sentiment and emotions..."
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              className="min-h-[100px]"
              disabled={isAnalyzing}
            />
            <Button 
              onClick={() => analyzeSentimentEmotion(textInput, 'text')}
              disabled={isAnalyzing || !textInput.trim()}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {isAnalyzing ? 'Analyzing...' : 'Analyze Text'}
            </Button>
          </div>

          {/* Voice Input Section */}
          <div className="space-y-4 border-t pt-6">
            <div className="flex items-center gap-2">
              <Heart className="h-5 w-5 text-red-600" />
              <h4 className="font-semibold">Voice Analysis</h4>
            </div>
            <div className="flex items-center gap-4">
              <Button
                onClick={isRecording ? stopRecording : startRecording}
                disabled={isAnalyzing}
                variant={isRecording ? "destructive" : "default"}
                className="flex items-center gap-2"
              >
                {isRecording ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                {isRecording ? 'Stop Recording' : 'Start Recording'}
              </Button>
              {isRecording && (
                <div className="flex items-center gap-2 text-red-600">
                  <div className="w-3 h-3 bg-red-600 rounded-full animate-pulse"></div>
                  <span className="text-sm font-medium">Recording...</span>
                </div>
              )}
            </div>
          </div>

          {/* Analysis Results */}
          {analysisResult && (
            <div className="space-y-4 border-t pt-6">
              <h4 className="font-semibold">Analysis Results</h4>
              
              {/* Input Info */}
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Badge variant="outline">
                  {analysisResult.inputType === 'voice' ? 'Voice Input' : 'Text Input'}
                </Badge>
                <span>{new Date(analysisResult.timestamp).toLocaleString()}</span>
              </div>

              {/* Analyzed Text */}
              <div className="bg-gray-50 p-3 rounded-lg">
                <p className="text-sm font-medium text-gray-700 mb-1">Analyzed Text:</p>
                <p className="text-gray-900">"{analysisResult.text}"</p>
              </div>

              {/* Sentiment Analysis */}
              <div className="space-y-3">
                <h5 className="font-medium">Sentiment Analysis</h5>
                <div className="flex items-center gap-4">
                  <Badge className={getSentimentColor(analysisResult.sentiment.label)} variant="outline">
                    {analysisResult.sentiment.label}
                  </Badge>
                  <div className="flex-1">
                    <div className="flex justify-between text-sm mb-1">
                      <span>Confidence</span>
                      <span>{(analysisResult.sentiment.confidence * 100).toFixed(1)}%</span>
                    </div>
                    <Progress value={analysisResult.sentiment.confidence * 100} className="h-2" />
                  </div>
                </div>
              </div>

              {/* Emotion Analysis */}
              <div className="space-y-3">
                <h5 className="font-medium">Emotion Detection</h5>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {analysisResult.emotions.map((emotion, index) => (
                    <div key={index} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Badge 
                          className={emotionColors[emotion.emotion as keyof typeof emotionColors] || emotionColors.neutral}
                          variant="outline"
                        >
                          {emotion.emotion}
                        </Badge>
                        <span className="text-sm font-medium">{(emotion.confidence * 100).toFixed(1)}%</span>
                      </div>
                      <Progress value={emotion.confidence * 100} className="h-2" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default SentimentEmotionClassifier;
