
import React, { useState, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Video, Upload, Brain, AlertTriangle, Frown, Zap } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface EmotionIndicator {
  emotion: string;
  confidence: number;
  intensity: number;
  timestamp: number;
}

interface MentalHealthIndicator {
  type: 'depression' | 'anxiety' | 'agitation';
  indicators: string[];
  severity: 'low' | 'medium' | 'high';
  confidence: number;
}

interface FacialAnalysisResult {
  emotions_detected: EmotionIndicator[];
  depression_indicators: MentalHealthIndicator[];
  anxiety_indicators: MentalHealthIndicator[];
  agitation_indicators: MentalHealthIndicator[];
  overall_mood_score: number;
  confidence_score: number;
  processing_metadata: {
    frames_analyzed: number;
    video_quality: string;
    analysis_duration: number;
  };
}

const FacialEmotionRecognition: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isProcessing, setIsProcessing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<FacialAnalysisResult | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.type.startsWith('video/')) {
        if (file.size > 50 * 1024 * 1024) { // 50MB limit
          toast({
            title: "File Too Large",
            description: "Please select a video file smaller than 50MB",
            variant: "destructive"
          });
          return;
        }
        setVideoFile(file);
        setVideoUrl(URL.createObjectURL(file));
        setAnalysisResult(null);
      } else {
        toast({
          title: "Invalid File Type",
          description: "Please select a video file",
          variant: "destructive"
        });
      }
    }
  };

  const analyzeVideo = async () => {
    if (!videoFile || !user) return;

    setIsProcessing(true);
    try {
      // Convert video to base64 for processing
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64Video = (reader.result as string).split(',')[1];
        
        // Call edge function for facial emotion analysis
        const { data, error } = await supabase.functions.invoke('facial-emotion-analysis', {
          body: { 
            video: base64Video,
            userId: user.id,
            filename: videoFile.name,
            duration: 0 // Will be calculated by the edge function
          }
        });

        if (error) {
          throw new Error(error.message);
        }

        setAnalysisResult(data);

        // Store result in database
        const { error: insertError } = await supabase
          .from('facial_emotion_analyses')
          .insert({
            user_id: user.id,
            video_url: videoFile.name, // In production, this would be a storage URL
            video_duration: data.processing_metadata?.analysis_duration || 0,
            emotions_detected: data.emotions_detected,
            depression_indicators: data.depression_indicators,
            anxiety_indicators: data.anxiety_indicators,
            agitation_indicators: data.agitation_indicators,
            overall_mood_score: data.overall_mood_score,
            confidence_score: data.confidence_score,
            processing_metadata: data.processing_metadata
          });

        if (insertError) {
          console.error('Error storing analysis:', insertError);
        }

        toast({
          title: "Analysis Complete",
          description: `Facial emotion analysis completed with ${(data.confidence_score * 100).toFixed(1)}% confidence`,
        });
      };
      reader.readAsDataURL(videoFile);
    } catch (error) {
      console.error('Facial analysis error:', error);
      toast({
        title: "Analysis Error",
        description: "Failed to analyze facial emotions",
        variant: "destructive"
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const getMoodScoreColor = (score: number) => {
    if (score >= 7) return 'text-green-600 bg-green-50 border-green-200';
    if (score >= 4) return 'text-yellow-600 bg-yellow-50 border-yellow-200';
    return 'text-red-600 bg-red-50 border-red-200';
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'high': return 'bg-red-100 text-red-800 border-red-200';
      case 'medium': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'low': return 'bg-green-100 text-green-800 border-green-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-6 w-6 text-purple-600" />
            Facial Emotion Recognition
          </CardTitle>
          <CardDescription>
            Analyze facial expressions from video clips to detect signs of depression, anxiety, and agitation
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Video Upload Section */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Video className="h-5 w-5 text-blue-600" />
              <h4 className="font-semibold">Video Upload</h4>
            </div>
            
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
              <input
                ref={fileInputRef}
                type="file"
                accept="video/*"
                onChange={handleFileSelect}
                className="hidden"
              />
              <Upload className="mx-auto h-12 w-12 text-gray-400" />
              <p className="mt-2 text-sm text-gray-600">
                Upload a short video clip (max 50MB)
              </p>
              <Button
                onClick={() => fileInputRef.current?.click()}
                variant="outline"
                className="mt-4"
              >
                Select Video
              </Button>
            </div>

            {videoFile && (
              <div className="space-y-4">
                <div className="bg-gray-50 p-3 rounded-lg">
                  <p className="text-sm font-medium text-gray-700">Selected File:</p>
                  <p className="text-gray-900">{videoFile.name}</p>
                  <p className="text-sm text-gray-500">
                    Size: {(videoFile.size / (1024 * 1024)).toFixed(2)} MB
                  </p>
                </div>

                {videoUrl && (
                  <video
                    src={videoUrl}
                    controls
                    className="w-full max-w-md mx-auto rounded-lg"
                    style={{ maxHeight: '300px' }}
                  />
                )}

                <Button
                  onClick={analyzeVideo}
                  disabled={isProcessing}
                  className="w-full bg-purple-600 hover:bg-purple-700"
                >
                  {isProcessing ? 'Analyzing Video...' : 'Analyze Facial Emotions'}
                </Button>
              </div>
            )}
          </div>

          {/* Analysis Results */}
          {analysisResult && (
            <div className="space-y-6 border-t pt-6">
              <h4 className="font-semibold">Analysis Results</h4>
              
              {/* Overall Mood Score */}
              <div className="space-y-3">
                <h5 className="font-medium">Overall Mood Assessment</h5>
                <div className="flex items-center gap-4">
                  <Badge className={getMoodScoreColor(analysisResult.overall_mood_score)} variant="outline">
                    Mood Score: {analysisResult.overall_mood_score.toFixed(1)}/10
                  </Badge>
                  <div className="flex-1">
                    <div className="flex justify-between text-sm mb-1">
                      <span>Confidence</span>
                      <span>{(analysisResult.confidence_score * 100).toFixed(1)}%</span>
                    </div>
                    <Progress value={analysisResult.confidence_score * 100} className="h-2" />
                  </div>
                </div>
              </div>

              {/* Mental Health Indicators */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Depression Indicators */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Frown className="h-5 w-5 text-blue-600" />
                    <h6 className="font-medium">Depression Signs</h6>
                  </div>
                  {analysisResult.depression_indicators.length > 0 ? (
                    analysisResult.depression_indicators.map((indicator, index) => (
                      <div key={index} className="space-y-2">
                        <Badge className={getSeverityColor(indicator.severity)} variant="outline">
                          {indicator.severity} severity
                        </Badge>
                        <ul className="text-sm text-gray-600 space-y-1">
                          {indicator.indicators.map((sign, idx) => (
                            <li key={idx}>• {sign}</li>
                          ))}
                        </ul>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-gray-500">No significant signs detected</p>
                  )}
                </div>

                {/* Anxiety Indicators */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5 text-yellow-600" />
                    <h6 className="font-medium">Anxiety Signs</h6>
                  </div>
                  {analysisResult.anxiety_indicators.length > 0 ? (
                    analysisResult.anxiety_indicators.map((indicator, index) => (
                      <div key={index} className="space-y-2">
                        <Badge className={getSeverityColor(indicator.severity)} variant="outline">
                          {indicator.severity} severity
                        </Badge>
                        <ul className="text-sm text-gray-600 space-y-1">
                          {indicator.indicators.map((sign, idx) => (
                            <li key={idx}>• {sign}</li>
                          ))}
                        </ul>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-gray-500">No significant signs detected</p>
                  )}
                </div>

                {/* Agitation Indicators */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Zap className="h-5 w-5 text-red-600" />
                    <h6 className="font-medium">Agitation Signs</h6>
                  </div>
                  {analysisResult.agitation_indicators.length > 0 ? (
                    analysisResult.agitation_indicators.map((indicator, index) => (
                      <div key={index} className="space-y-2">
                        <Badge className={getSeverityColor(indicator.severity)} variant="outline">
                          {indicator.severity} severity
                        </Badge>
                        <ul className="text-sm text-gray-600 space-y-1">
                          {indicator.indicators.map((sign, idx) => (
                            <li key={idx}>• {sign}</li>
                          ))}
                        </ul>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-gray-500">No significant signs detected</p>
                  )}
                </div>
              </div>

              {/* Detected Emotions Timeline */}
              <div className="space-y-3">
                <h5 className="font-medium">Emotion Timeline</h5>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {analysisResult.emotions_detected.slice(0, 8).map((emotion, index) => (
                    <div key={index} className="bg-gray-50 p-3 rounded-lg">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-sm font-medium capitalize">{emotion.emotion}</span>
                        <Badge variant="outline" className="text-xs">
                          {(emotion.confidence * 100).toFixed(0)}%
                        </Badge>
                      </div>
                      <Progress value={emotion.intensity * 100} className="h-2" />
                      <p className="text-xs text-gray-500 mt-1">
                        {emotion.timestamp.toFixed(1)}s
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Processing Metadata */}
              <div className="bg-blue-50 p-4 rounded-lg">
                <h6 className="font-medium text-blue-900 mb-2">Analysis Details</h6>
                <div className="text-sm text-blue-800 space-y-1">
                  <p>Frames Analyzed: {analysisResult.processing_metadata.frames_analyzed}</p>
                  <p>Video Quality: {analysisResult.processing_metadata.video_quality}</p>
                  <p>Analysis Duration: {analysisResult.processing_metadata.analysis_duration.toFixed(1)}s</p>
                </div>
              </div>

              {/* Clinical Note */}
              <Alert>
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  This analysis is for informational purposes only and should not be used as a substitute for professional medical diagnosis. 
                  If you have concerns about your mental health, please consult with a healthcare professional.
                </AlertDescription>
              </Alert>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default FacialEmotionRecognition;
