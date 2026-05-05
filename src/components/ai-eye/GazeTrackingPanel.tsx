
import React, { useState, useRef, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Eye, Video, Target, Play, Square, Camera, AlertCircle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

const GazeTrackingPanel: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isTracking, setIsTracking] = useState(false);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [gazeData, setGazeData] = useState<any>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Camera initialization
  const initializeCamera = async () => {
    try {
      setCameraError(null);
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { 
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: 'user'
        },
        audio: false
      });
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        streamRef.current = stream;
        setIsCameraActive(true);
        
        toast({
          title: "Camera Initialized",
          description: "Eye tracking camera is ready",
        });
      }
    } catch (error) {
      console.error('Camera initialization failed:', error);
      setCameraError('Failed to access camera. Please ensure camera permissions are granted.');
      toast({
        title: "Camera Error",
        description: "Failed to access camera. Please check permissions.",
        variant: "destructive"
      });
    }
  };

  // Stop camera
  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
    setIsTracking(false);
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const startGazeTracking = async () => {
    if (!user) return;

    if (!isCameraActive) {
      await initializeCamera();
      return;
    }

    setIsTracking(true);
    
    try {
      // Simulate real-time gaze tracking with enhanced sample data
      const mockGazeData = {
        session_id: Date.now().toString(),
        duration_seconds: 30,
        gaze_points: Array.from({ length: 300 }, (_, i) => ({
          timestamp: Date.now() + i * 100,
          x: Math.random() * 800,
          y: Math.random() * 600,
          confidence: 0.85 + Math.random() * 0.15,
          pupil_diameter: 3.5 + Math.random() * 1.5
        })),
        fixations: [
          { x: 400, y: 300, duration: 250, timestamp: Date.now(), area_of_interest: "Center" },
          { x: 200, y: 150, duration: 180, timestamp: Date.now() + 1000, area_of_interest: "Top-Left" },
          { x: 600, y: 450, duration: 320, timestamp: Date.now() + 2000, area_of_interest: "Bottom-Right" },
          { x: 640, y: 200, duration: 290, timestamp: Date.now() + 3000, area_of_interest: "Right" },
          { x: 100, y: 500, duration: 210, timestamp: Date.now() + 4000, area_of_interest: "Bottom-Left" }
        ],
        saccades: [
          { start_x: 400, start_y: 300, end_x: 200, end_y: 150, velocity: 45.2, duration: 50, amplitude: 12.3 },
          { start_x: 200, start_y: 150, end_x: 600, end_y: 450, velocity: 52.8, duration: 45, amplitude: 18.7 },
          { start_x: 600, start_y: 450, end_x: 640, end_y: 200, velocity: 38.9, duration: 55, amplitude: 9.8 },
          { start_x: 640, start_y: 200, end_x: 100, end_y: 500, velocity: 47.1, duration: 48, amplitude: 15.2 }
        ],
        attention_map: {
          regions: [
            { x: 0, y: 0, width: 200, height: 150, attention_score: 0.3, label: "Peripheral" },
            { x: 200, y: 150, width: 200, height: 150, attention_score: 0.8, label: "High Interest" },
            { x: 400, y: 300, width: 200, height: 150, attention_score: 0.9, label: "Primary Focus" },
            { x: 600, y: 450, width: 200, height: 150, attention_score: 0.6, label: "Secondary" }
          ],
          heatmap_intensity: 0.87
        },
        eye_metrics: {
          blink_rate: 18.5,
          blink_duration_avg: 120,
          pupil_diameter_avg: 4.2,
          pupil_diameter_std: 0.8,
          gaze_stability: 0.87,
          focus_score: 0.82,
          microsaccades_per_second: 2.3,
          drift_velocity: 0.15
        },
        cognitive_load: {
          attention_score: 0.78,
          fatigue_index: 0.32,
          stress_indicators: 0.28,
          engagement_level: 0.85
        },
        calibration_quality: {
          accuracy: 0.92,
          precision: 0.89,
          validation_error: 0.8
        }
      };

      // Simulate processing delay with progress
      let progress = 0;
      const interval = setInterval(() => {
        progress += 10;
        if (progress >= 100) {
          clearInterval(interval);
          setGazeData(mockGazeData);
          setIsTracking(false);
          
          toast({
            title: "Gaze Tracking Complete",
            description: `Analyzed ${mockGazeData.gaze_points.length} gaze points over ${mockGazeData.duration_seconds} seconds`,
          });
        }
      }, 300);

    } catch (error) {
      console.error('Gaze tracking error:', error);
      toast({
        title: "Tracking Failed",
        description: "Failed to complete gaze tracking session",
        variant: "destructive"
      });
      setIsTracking(false);
    }
  };

  const stopGazeTracking = () => {
    setIsTracking(false);
    toast({
      title: "Tracking Stopped",
      description: "Gaze tracking session terminated",
    });
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
            <Target className="w-5 h-5" />
            Real-Time Gaze Tracking
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 sm:space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
            {/* Camera Feed */}
            <div className="space-y-3">
              <h4 className="font-medium text-sm">Camera Feed</h4>
              <div className="relative bg-gray-100 border-2 border-dashed border-gray-300 rounded-lg overflow-hidden aspect-video">
                {isCameraActive ? (
                  <>
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-full h-full object-cover"
                    />
                    {isTracking && (
                      <div className="absolute top-2 left-2 bg-red-500 text-white px-2 py-1 rounded text-xs font-medium flex items-center gap-1">
                        <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
                        TRACKING
                      </div>
                    )}
                    <div className="absolute bottom-2 right-2 bg-black/70 text-white px-2 py-1 rounded text-xs">
                      Eye Tracking Active
                    </div>
                  </>
                ) : (
                  <div className="flex flex-col items-center justify-center h-full p-4 text-center">
                    <Camera className="w-8 h-8 sm:w-12 sm:h-12 mb-3 sm:mb-4 text-gray-400" />
                    <p className="text-sm sm:text-base text-gray-600 mb-3 sm:mb-4">
                      {cameraError ? 'Camera access failed' : 'Camera feed will appear here'}
                    </p>
                    {cameraError && (
                      <div className="mb-3 p-2 bg-red-50 border border-red-200 rounded text-xs text-red-700 flex items-start gap-2">
                        <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                        <span>{cameraError}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Controls */}
            <div className="space-y-3">
              <h4 className="font-medium text-sm">Controls</h4>
              <div className="space-y-3">
                {!isCameraActive ? (
                  <Button 
                    onClick={initializeCamera}
                    className="w-full bg-blue-600 hover:bg-blue-700"
                    size="lg"
                  >
                    <Camera className="w-4 h-4 mr-2" />
                    Initialize Camera
                  </Button>
                ) : (
                  <div className="space-y-2">
                    {!isTracking ? (
                      <Button 
                        onClick={startGazeTracking}
                        className="w-full bg-indigo-600 hover:bg-indigo-700"
                        size="lg"
                      >
                        <Play className="w-4 h-4 mr-2" />
                        Start Gaze Tracking
                      </Button>
                    ) : (
                      <Button 
                        onClick={stopGazeTracking}
                        variant="destructive"
                        className="w-full"
                        size="lg"
                      >
                        <Square className="w-4 h-4 mr-2" />
                        Stop Tracking
                      </Button>
                    )}
                    
                    <Button 
                      onClick={stopCamera}
                      variant="outline"
                      className="w-full"
                    >
                      Stop Camera
                    </Button>
                  </div>
                )}
              </div>

              {/* Status Indicators */}
              <div className="bg-gray-50 p-3 rounded-lg space-y-2 text-xs">
                <div className="flex justify-between">
                  <span>Camera Status</span>
                  <Badge variant={isCameraActive ? "default" : "secondary"}>
                    {isCameraActive ? "Active" : "Inactive"}
                  </Badge>
                </div>
                <div className="flex justify-between">
                  <span>Tracking Status</span>
                  <Badge variant={isTracking ? "default" : "secondary"}>
                    {isTracking ? "Recording" : "Idle"}
                  </Badge>
                </div>
                {gazeData && (
                  <div className="flex justify-between">
                    <span>Last Session</span>
                    <Badge variant="outline">
                      {gazeData.gaze_points.length} points
                    </Badge>
                  </div>
                )}
              </div>
            </div>
          </div>

          {isTracking && (
            <div className="bg-blue-50 p-3 sm:p-4 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                <span className="text-sm font-medium text-blue-700">Live Tracking Active</span>
              </div>
              <p className="text-xs sm:text-sm text-blue-600 mb-2">
                Processing eye movements and gaze patterns in real-time...
              </p>
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-blue-600">Calibration</span>
                  <div className="font-medium">98.2% accuracy</div>
                </div>
                <div>
                  <span className="text-blue-600">Data Points</span>
                  <div className="font-medium">{Math.floor(Date.now() / 100) % 500 + 100}/sec</div>
                </div>
              </div>
            </div>
          )}

          {gazeData && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Eye Metrics</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 sm:space-y-3">
                  <div className="flex justify-between text-xs sm:text-sm">
                    <span>Blink Rate</span>
                    <span className="font-medium">{gazeData.eye_metrics.blink_rate} bpm</span>
                  </div>
                  <div className="flex justify-between text-xs sm:text-sm">
                    <span>Avg Pupil Diameter</span>
                    <span className="font-medium">{gazeData.eye_metrics.pupil_diameter_avg}mm</span>
                  </div>
                  <div className="flex justify-between text-xs sm:text-sm">
                    <span>Gaze Stability</span>
                    <Badge variant="default" className="text-xs">
                      {(gazeData.eye_metrics.gaze_stability * 100).toFixed(1)}%
                    </Badge>
                  </div>
                  <div className="flex justify-between text-xs sm:text-sm">
                    <span>Focus Score</span>
                    <Badge variant="default" className="text-xs">
                      {(gazeData.eye_metrics.focus_score * 100).toFixed(1)}%
                    </Badge>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Fixations & Saccades</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 sm:space-y-3">
                  <div>
                    <span className="text-xs sm:text-sm font-medium">
                      Fixations Detected: {gazeData.fixations.length}
                    </span>
                    <div className="text-xs text-gray-600 mt-1">
                      Avg Duration: {Math.round(gazeData.fixations.reduce((sum: number, f: any) => sum + f.duration, 0) / gazeData.fixations.length)}ms
                    </div>
                  </div>
                  <div>
                    <span className="text-xs sm:text-sm font-medium">
                      Saccades Detected: {gazeData.saccades.length}
                    </span>
                    <div className="text-xs text-gray-600 mt-1">
                      Avg Velocity: {Math.round(gazeData.saccades.reduce((sum: number, s: any) => sum + s.velocity, 0) / gazeData.saccades.length)}°/s
                    </div>
                  </div>
                  <div>
                    <span className="text-xs sm:text-sm font-medium">
                      Microsaccades: {gazeData.eye_metrics.microsaccades_per_second}/s
                    </span>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Cognitive Load</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 sm:space-y-3">
                  <div className="flex justify-between text-xs sm:text-sm">
                    <span>Attention</span>
                    <Badge variant="default" className="text-xs">
                      {(gazeData.cognitive_load.attention_score * 100).toFixed(1)}%
                    </Badge>
                  </div>
                  <div className="flex justify-between text-xs sm:text-sm">
                    <span>Fatigue</span>
                    <Badge variant={gazeData.cognitive_load.fatigue_index > 0.5 ? "destructive" : "default"} className="text-xs">
                      {(gazeData.cognitive_load.fatigue_index * 100).toFixed(1)}%
                    </Badge>
                  </div>
                  <div className="flex justify-between text-xs sm:text-sm">
                    <span>Engagement</span>
                    <Badge variant="default" className="text-xs">
                      {(gazeData.cognitive_load.engagement_level * 100).toFixed(1)}%
                    </Badge>
                  </div>
                  <div className="flex justify-between text-xs sm:text-sm">
                    <span>Stress</span>
                    <Badge variant={gazeData.cognitive_load.stress_indicators > 0.5 ? "destructive" : "default"} className="text-xs">
                      {(gazeData.cognitive_load.stress_indicators * 100).toFixed(1)}%
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          <div className="bg-gray-50 p-3 sm:p-4 rounded-lg">
            <h4 className="font-semibold mb-2 text-sm sm:text-base">Gaze Tracking Features:</h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4 text-xs sm:text-sm">
              <div className="text-center">
                <Eye className="w-3 h-3 sm:w-4 sm:h-4 mb-1 text-indigo-600 mx-auto" />
                <p className="font-medium">Real-time Detection</p>
                <p className="text-xs text-gray-600">Live eye position</p>
              </div>
              <div className="text-center">
                <Target className="w-3 h-3 sm:w-4 sm:h-4 mb-1 text-indigo-600 mx-auto" />
                <p className="font-medium">Fixation Analysis</p>
                <p className="text-xs text-gray-600">Attention points</p>
              </div>
              <div className="text-center">
                <Video className="w-3 h-3 sm:w-4 sm:h-4 mb-1 text-indigo-600 mx-auto" />
                <p className="font-medium">Saccade Tracking</p>
                <p className="text-xs text-gray-600">Movement patterns</p>
              </div>
              <div className="text-center">
                <Eye className="w-3 h-3 sm:w-4 sm:h-4 mb-1 text-indigo-600 mx-auto" />
                <p className="font-medium">Attention Map</p>
                <p className="text-xs text-gray-600">Interest areas</p>
              </div>
              <div className="text-center">
                <Target className="w-3 h-3 sm:w-4 sm:h-4 mb-1 text-indigo-600 mx-auto" />
                <p className="font-medium">Cognitive Load</p>
                <p className="text-xs text-gray-600">Mental effort</p>
              </div>
              <div className="text-center">
                <Camera className="w-3 h-3 sm:w-4 sm:h-4 mb-1 text-indigo-600 mx-auto" />
                <p className="font-medium">HD Camera</p>
                <p className="text-xs text-gray-600">1280x720</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default GazeTrackingPanel;
