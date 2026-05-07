// @deprecated UnifiedCameraProvider migration

import React, { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Eye, Play, Square, Upload } from 'lucide-react';
import { GazeTrackingData, GazeAnalysisResult } from '@/types/gaze';
import { useUnifiedCamera } from '@/camera/useUnifiedCamera';

interface GazeTrackingComponentProps {
  onDataCollected: (data: GazeAnalysisResult) => void;
  onFileUpload: (file: File) => void;
  isRecording: boolean;
  onStartRecording: () => void;
  onStopRecording: () => void;
  autoSubmit?: boolean;
  instructions?: string;
}

const GazeTrackingComponent: React.FC<GazeTrackingComponentProps> = ({
  onDataCollected,
  onFileUpload,
  isRecording,
  onStartRecording,
  onStopRecording,
  autoSubmit = false,
  instructions = "Look at the center of the screen and follow the instructions."
}) => {
  const [gazeData, setGazeData] = useState<GazeTrackingData[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (autoSubmit && gazeData.length > 0) {
      processGazeData();
    }
  }, [gazeData, autoSubmit]);

  const startGazeTracking = async () => {
    try {
      const stream = await acquireCameraStream({ video: true });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      onStartRecording();
      
      // Mock gaze data collection - in a real implementation, this would use WebRTC and eye tracking
      const interval = setInterval(() => {
        if (isRecording) {
          const mockGazePoint: GazeTrackingData = {
            x: Math.random() * window.innerWidth,
            y: Math.random() * window.innerHeight,
            timestamp: Date.now(),
            fixationDuration: Math.random() * 500 + 100,
            saccadeVelocity: Math.random() * 300 + 100
          };
          setGazeData(prev => [...prev, mockGazePoint]);
        }
      }, 100);

      setTimeout(() => {
        clearInterval(interval);
        if (autoSubmit) {
          stopGazeTracking();
        }
      }, 5000); // Auto-stop after 5 seconds for demo
    } catch (error) {
      console.error('Error accessing camera:', error);
    }
  };

  const stopGazeTracking = () => {
    onStopRecording();
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
    }
    if (!autoSubmit) {
      processGazeData();
    }
  };

  const processGazeData = async () => {
    if (gazeData.length === 0) return;
    
    setIsProcessing(true);
    
    // Mock analysis - in a real implementation, this would use AI/ML algorithms
    const analysis: GazeAnalysisResult = {
      cognitiveLoad: Math.random() * 100,
      attentionScore: Math.random() * 100,
      fixationPattern: Math.random() > 0.5 ? 'focused' : 'scattered',
      scanPath: gazeData,
      overallMetrics: {
        averageFixationDuration: gazeData.reduce((sum, point) => sum + (point.fixationDuration || 0), 0) / gazeData.length,
        saccadeCount: gazeData.length,
        blinkRate: Math.random() * 20 + 10
      }
    };
    
    setTimeout(() => {
      onDataCollected(analysis);
      setIsProcessing(false);
    }, 1000);
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onFileUpload(file);
    }
  };

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Eye className="w-5 h-5" />
          Gaze Tracking Assessment
        </CardTitle>
        <CardDescription>
          {instructions}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="aspect-video bg-gray-100 rounded-lg overflow-hidden">
          <video
            ref={videoRef}
            autoPlay
            muted
            className="w-full h-full object-cover"
            style={{ transform: 'scaleX(-1)' }}
          />
        </div>
        
        <div className="flex gap-2 justify-center">
          {!isRecording ? (
            <Button onClick={startGazeTracking} className="flex items-center gap-2">
              <Play className="w-4 h-4" />
              Start Tracking
            </Button>
          ) : (
            <Button onClick={stopGazeTracking} variant="destructive" className="flex items-center gap-2">
              <Square className="w-4 h-4" />
              Stop Tracking
            </Button>
          )}
          
          <Button
            variant="outline"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-2"
          >
            <Upload className="w-4 h-4" />
            Upload Video
          </Button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="video/*"
          onChange={handleFileUpload}
          className="hidden"
        />

        {isProcessing && (
          <div className="text-center text-sm text-muted-foreground">
            Processing gaze data...
          </div>
        )}

        {gazeData.length > 0 && (
          <div className="text-sm text-muted-foreground">
            Collected {gazeData.length} gaze points
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default GazeTrackingComponent;
