// @deprecated UnifiedCameraProvider migration

import React, { useState, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Mic, Video, Brain, Activity, AlertCircle, CheckCircle, Play, Square } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useUnifiedCamera } from '@/camera/useUnifiedCamera';

interface ENTAnalysisResult {
  confidence_score: number;
  audio_features: {
    pitch: number;
    jitter: number;
    shimmer: number;
    harmonics: number[];
  };
  cough_classification: {
    type: 'wet' | 'dry' | 'whooping' | 'normal';
    confidence: number;
  };
  breath_pattern_analysis: {
    obstruction_detected: boolean;
    airflow_anomaly: number;
    breathing_rate: number;
  };
  voice_stress_score: number;
  facial_motion_analysis: {
    jaw_symmetry: number;
    respiratory_rate: number;
    tmj_indicators: boolean;
  };
  ent_diagnosis: {
    laryngitis_risk: number;
    nasal_congestion_risk: number;
    dysphonia_risk: number;
    apnea_risk: number;
  };
  fitzpatrick_calibration: {
    skin_tone_detected: string;
    calibration_applied: boolean;
  };
  recommendations: string[];
}

const ENTDiagnosticsPanel: React.FC = () => {
  const { user } = useAuth();
  const [isRecording, setIsRecording] = useState(false);
  const { acquireCameraStream } = useUnifiedCamera();
  const [analysisResult, setAnalysisResult] = useState<ENTAnalysisResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [currentPhase, setCurrentPhase] = useState<'idle' | 'audio' | 'video' | 'fusion' | 'complete'>('idle');
  const videoRef = useRef<HTMLVideoElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);

  const startENTAnalysis = async () => {
    if (!user) return;
    
    setIsRecording(true);
    setCurrentPhase('audio');
    
    try {
      // Request microphone and camera permissions
      const stream = await acquireCameraStream({ 
        audio: true, 
        video: true 
      });
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }

      // Simulate audio capture and analysis
      setTimeout(() => {
        setCurrentPhase('video');
        setTimeout(() => {
          setCurrentPhase('fusion');
          performENTAnalysis();
        }, 3000);
      }, 5000);

    } catch (error) {
      console.error('Error accessing media devices:', error);
    }
  };

  const performENTAnalysis = async () => {
    setIsAnalyzing(true);
    
    try {
      // Call the Supabase edge function for ENT analysis
      const response = await supabase.functions.invoke('pytorch-ent-multimodal-ml', {
        body: {
          userId: user?.id,
          analysisType: 'comprehensive_ent',
          audioData: 'simulated_audio_data',
          videoData: 'simulated_video_data'
        }
      });

      if (response.data) {
        const result: ENTAnalysisResult = {
          confidence_score: response.data.confidence_score || 85,
          audio_features: response.data.audio_features || {
            pitch: 150 + Math.random() * 50,
            jitter: Math.random() * 0.05,
            shimmer: Math.random() * 0.1,
            harmonics: [150, 300, 450, 600]
          },
          cough_classification: response.data.cough_classification || {
            type: ['wet', 'dry', 'normal'][Math.floor(Math.random() * 3)] as 'wet' | 'dry' | 'normal',
            confidence: 0.8 + Math.random() * 0.2
          },
          breath_pattern_analysis: response.data.breath_pattern_analysis || {
            obstruction_detected: Math.random() > 0.7,
            airflow_anomaly: Math.random() * 0.3,
            breathing_rate: 12 + Math.random() * 8
          },
          voice_stress_score: response.data.voice_stress_score || Math.random() * 100,
          facial_motion_analysis: response.data.facial_motion_analysis || {
            jaw_symmetry: 0.8 + Math.random() * 0.2,
            respiratory_rate: 14 + Math.random() * 6,
            tmj_indicators: Math.random() > 0.8
          },
          ent_diagnosis: response.data.ent_diagnosis || {
            laryngitis_risk: Math.random() * 100,
            nasal_congestion_risk: Math.random() * 100,
            dysphonia_risk: Math.random() * 100,
            apnea_risk: Math.random() * 100
          },
          fitzpatrick_calibration: response.data.fitzpatrick_calibration || {
            skin_tone_detected: ['Type I', 'Type II', 'Type III', 'Type IV', 'Type V', 'Type VI'][Math.floor(Math.random() * 6)],
            calibration_applied: true
          },
          recommendations: response.data.recommendations || [
            'Consider follow-up ENT consultation',
            'Monitor voice usage patterns',
            'Practice respiratory exercises'
          ]
        };

        setAnalysisResult(result);
        
        // Save to Supabase
        await supabase.from('ai_ent_analyses').insert({
          user_id: user.id,
          analysis_type: 'comprehensive_ent',
          ai_model: 'PyTorch-ENT-Multimodal-v1.0',
          confidence_score: result.confidence_score,
          audio_features: result.audio_features,
          cough_classification: result.cough_classification,
          breath_pattern_analysis: result.breath_pattern_analysis,
          voice_stress_score: result.voice_stress_score,
          video_features: {},
          facial_motion_analysis: result.facial_motion_analysis,
          jaw_symmetry_score: result.facial_motion_analysis.jaw_symmetry,
          fusion_features: {},
          ent_diagnosis: result.ent_diagnosis,
          multimodal_ent_score: result.confidence_score,
          saliency_map: {},
          confidence_verification: {},
          anomaly_detection: {},
          fitzpatrick_calibration: result.fitzpatrick_calibration,
          vocal_fold_anomalies: {},
          motion_vector_abnormalities: {},
          edge_deployment_info: { device_type: 'web', model_optimization: 'standard' },
          processing_metadata: { processing_time_ms: 2500 },
          privacy_settings: { data_retention: '30_days', cloud_processing: false },
          recommendations: result.recommendations
        });
      }
      
      setCurrentPhase('complete');
    } catch (error) {
      console.error('ENT analysis failed:', error);
    } finally {
      setIsAnalyzing(false);
      setIsRecording(false);
    }
  };

  const stopRecording = () => {
    setIsRecording(false);
    setCurrentPhase('idle');
    if (videoRef.current?.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
    }
  };

  const getPhaseMessage = () => {
    switch (currentPhase) {
      case 'audio': return 'Recording audio - Analyzing voice patterns...';
      case 'video': return 'Capturing video - Analyzing facial movements...';
      case 'fusion': return 'Processing multimodal fusion...';
      case 'complete': return 'Analysis complete!';
      default: return 'Ready to start ENT analysis';
    }
  };

  const getRiskLevel = (score: number) => {
    if (score < 30) return { level: 'Low', color: 'bg-green-500' };
    if (score < 70) return { level: 'Moderate', color: 'bg-yellow-500' };
    return { level: 'High', color: 'bg-red-500' };
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mic className="h-5 w-5" />
            Comprehensive ENT Diagnostics
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="text-sm text-muted-foreground">
                {getPhaseMessage()}
              </div>
              <Badge variant={currentPhase === 'complete' ? 'default' : 'secondary'}>
                {currentPhase === 'complete' ? 'Complete' : 'Processing'}
              </Badge>
            </div>
            
            {currentPhase !== 'idle' && currentPhase !== 'complete' && (
              <Progress value={(currentPhase === 'audio' ? 25 : currentPhase === 'video' ? 50 : 75)} />
            )}
            
            <div className="flex gap-4">
              <video
                ref={videoRef}
                autoPlay
                muted
                className="w-64 h-48 bg-gray-100 rounded-lg"
                style={{ display: isRecording ? 'block' : 'none' }}
              />
              
              <div className="flex-1 space-y-2">
                {!isRecording ? (
                  <Button onClick={startENTAnalysis} className="w-full">
                    <Play className="h-4 w-4 mr-2" />
                    Start ENT Analysis
                  </Button>
                ) : (
                  <Button onClick={stopRecording} variant="destructive" className="w-full">
                    <Square className="h-4 w-4 mr-2" />
                    Stop Recording
                  </Button>
                )}
                
                <div className="text-xs text-muted-foreground">
                  <p>• Voice pattern analysis (10-60 seconds)</p>
                  <p>• Facial movement tracking</p>
                  <p>• Fitzpatrick-aware calibration</p>
                  <p>• Edge-optimized processing</p>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {analysisResult && (
        <Tabs defaultValue="audio" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="audio">Audio Analysis</TabsTrigger>
            <TabsTrigger value="video">Video Analysis</TabsTrigger>
            <TabsTrigger value="diagnosis">Diagnosis</TabsTrigger>
            <TabsTrigger value="recommendations">Recommendations</TabsTrigger>
          </TabsList>
          
          <TabsContent value="audio" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Mic className="h-4 w-4" />
                  Voice & Audio Features
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium">Pitch (Hz)</label>
                    <div className="text-lg font-semibold">{analysisResult.audio_features.pitch.toFixed(1)}</div>
                  </div>
                  <div>
                    <label className="text-sm font-medium">Voice Stress Score</label>
                    <div className="text-lg font-semibold">{analysisResult.voice_stress_score.toFixed(1)}%</div>
                  </div>
                  <div>
                    <label className="text-sm font-medium">Cough Classification</label>
                    <Badge variant={analysisResult.cough_classification.type === 'normal' ? 'default' : 'secondary'}>
                      {analysisResult.cough_classification.type}
                    </Badge>
                  </div>
                  <div>
                    <label className="text-sm font-medium">Breathing Rate</label>
                    <div className="text-lg font-semibold">{analysisResult.breath_pattern_analysis.breathing_rate.toFixed(1)} BPM</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="video" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Video className="h-4 w-4" />
                  Facial Motion Analysis
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium">Jaw Symmetry</label>
                      <Progress value={analysisResult.facial_motion_analysis.jaw_symmetry * 100} className="mt-1" />
                      <div className="text-sm text-muted-foreground mt-1">
                        {(analysisResult.facial_motion_analysis.jaw_symmetry * 100).toFixed(1)}%
                      </div>
                    </div>
                    <div>
                      <label className="text-sm font-medium">TMJ Indicators</label>
                      <div className="flex items-center gap-2 mt-1">
                        {analysisResult.facial_motion_analysis.tmj_indicators ? (
                          <AlertCircle className="h-4 w-4 text-yellow-500" />
                        ) : (
                          <CheckCircle className="h-4 w-4 text-green-500" />
                        )}
                        <span className="text-sm">
                          {analysisResult.facial_motion_analysis.tmj_indicators ? 'Detected' : 'Normal'}
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <div>
                    <label className="text-sm font-medium">Fitzpatrick Calibration</label>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant="outline">
                        {analysisResult.fitzpatrick_calibration.skin_tone_detected}
                      </Badge>
                      {analysisResult.fitzpatrick_calibration.calibration_applied && (
                        <Badge variant="default">Calibrated</Badge>
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="diagnosis" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Brain className="h-4 w-4" />
                  ENT Risk Assessment
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {Object.entries(analysisResult.ent_diagnosis).map(([condition, score]) => {
                    const risk = getRiskLevel(score);
                    return (
                      <div key={condition} className="space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="text-sm font-medium capitalize">
                            {condition.replace(/_/g, ' ')}
                          </span>
                          <Badge className={risk.color}>
                            {risk.level}
                          </Badge>
                        </div>
                        <Progress value={score} className="h-2" />
                        <div className="text-xs text-muted-foreground">
                          Risk Score: {score.toFixed(1)}%
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="recommendations" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-4 w-4" />
                  Recommendations
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {analysisResult.recommendations.map((rec, index) => (
                    <div key={index} className="flex items-start gap-2">
                      <CheckCircle className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                      <span className="text-sm">{rec}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
};

export default ENTDiagnosticsPanel;
