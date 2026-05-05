
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Video, Play, Square, Save, RotateCcw, Camera, Upload } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useFacialRecordingCamera } from '@/hooks/useFacialRecordingCamera';

const FacialExpressionRecorder: React.FC = () => {
  const { toast } = useToast();
  const { user } = useAuth();
  const [isSaving, setIsSaving] = useState(false);
  const [savedRecordings, setSavedRecordings] = useState<any[]>([]);
  
  const {
    videoRef,
    isActive,
    isRecording,
    hasPermission,
    error,
    timeRemaining,
    recordedBlob,
    initializeCamera,
    startRecording,
    stopRecording,
    cleanup,
    resetRecording
  } = useFacialRecordingCamera();

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const getProgressPercentage = () => {
    return ((120 - timeRemaining) / 120) * 100;
  };

  const handleStartCamera = async () => {
    const success = await initializeCamera();
    if (success) {
      toast({
        title: "Camera Ready",
        description: "Camera initialized successfully. Ready to record facial expressions.",
      });
    } else {
      toast({
        title: "Camera Error",
        description: error || "Failed to initialize camera",
        variant: "destructive",
      });
    }
  };

  const handleStartRecording = async () => {
    if (!isActive) {
      await handleStartCamera();
      // Wait a moment for camera to be fully initialized
      setTimeout(async () => {
        const success = await startRecording();
        if (success) {
          toast({
            title: "Recording Started",
            description: "2-minute facial expression recording in progress...",
          });
        }
      }, 1000);
    } else {
      const success = await startRecording();
      if (success) {
        toast({
          title: "Recording Started",
          description: "2-minute facial expression recording in progress...",
        });
      }
    }
  };

  const handleStopRecording = () => {
    stopRecording();
    toast({
      title: "Recording Stopped",
      description: "Recording has been stopped and saved locally.",
    });
  };

  const handleSaveRecording = async () => {
    if (!recordedBlob || !user) {
      toast({
        title: "Error",
        description: "No recording to save or user not authenticated",
        variant: "destructive",
      });
      return;
    }

    setIsSaving(true);
    
    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const fileName = `${user.id}/facial-expression-${timestamp}.webm`;
      
      // Upload video to storage
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('facial-recordings')
        .upload(fileName, recordedBlob, {
          contentType: 'video/webm',
          upsert: false
        });

      if (uploadError) throw uploadError;

      // Get signed URL (HIPAA/PDPA compliant - no public URLs for PHI)
      const { data: signedUrlData, error: urlError } = await supabase.storage
        .from('facial-recordings')
        .createSignedUrl(fileName, 3600); // 1 hour expiry

      const videoUrl = signedUrlData?.signedUrl || '';
      if (urlError) console.error('Error creating signed URL for facial recording:', urlError);

      // Save metadata to database
      const { data: dbData, error: dbError } = await supabase
        .from('facial_video_data')
        .insert({
          user_id: user.id,
          video_url: videoUrl,
          file_size: recordedBlob.size,
          recording_duration: 120,
          mime_type: 'video/webm',
          created_at: new Date().toISOString()
        })
        .select()
        .single();

      if (dbError) throw dbError;

      setSavedRecordings(prev => [dbData, ...prev]);
      resetRecording();
      
      toast({
        title: "Recording Saved",
        description: "Facial expression recording has been successfully saved to your account.",
      });

    } catch (error: any) {
      console.error('Save error:', error);
      toast({
        title: "Save Failed",
        description: error.message || "Failed to save recording",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleRetakeRecording = () => {
    resetRecording();
    toast({
      title: "Ready to Record",
      description: "Previous recording cleared. Ready for new recording.",
    });
  };

  return (
    <div className="space-y-6">
      <Card className="border-purple-200 bg-gradient-to-r from-purple-50 to-pink-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-purple-700">
            <Video className="h-6 w-6" />
            Facial Expression Recording
          </CardTitle>
          <div className="flex gap-2 mt-2">
            <Badge variant="outline" className="text-purple-700 border-purple-300">
              <Camera className="w-3 h-3 mr-1" />
              2-minute Recording
            </Badge>
            <Badge variant="outline" className="text-blue-700 border-blue-300">
              Neural Analysis
            </Badge>
          </div>
        </CardHeader>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Camera and Recording Interface */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Camera className="h-5 w-5" />
              Live Camera Feed
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div 
              className="relative bg-black rounded-lg overflow-hidden"
              style={{ aspectRatio: "4/3", minHeight: "300px" }}
            >
              <video
                ref={videoRef}
                className="absolute inset-0 w-full h-full object-cover"
                muted
                playsInline
                autoPlay
                style={{ transform: 'scaleX(-1)' }}
                aria-label="Live camera feed for facial expression recording"
              />
              
              {/* Recording Status Overlay */}
              {isRecording && (
                <div className="absolute top-4 right-4 bg-red-500/90 text-white px-3 py-1 rounded-full text-sm font-medium shadow-lg z-10 animate-pulse">
                  ● RECORDING
                </div>
              )}
              
              {/* Camera Status */}
              {isActive && !isRecording && (
                <div className="absolute top-4 right-4 bg-green-500/90 text-white px-3 py-1 rounded-full text-sm font-medium shadow-lg z-10">
                  READY
                </div>
              )}
              
              {/* Timer Display */}
              {isRecording && (
                <div className="absolute bottom-4 left-4 right-4 z-10">
                  <div className="bg-black/80 text-white px-4 py-2 rounded-lg">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-sm">Recording Progress</span>
                      <span className="text-lg font-bold">{formatTime(timeRemaining)}</span>
                    </div>
                    <Progress value={getProgressPercentage()} className="h-2" />
                  </div>
                </div>
              )}
              
              {/* Error or No Camera State */}
              {!isActive && (
                <div className="absolute inset-0 flex items-center justify-center bg-gray-800">
                  <div className="text-center text-white p-4">
                    {error ? (
                      <div className="text-red-400">
                        <p className="font-medium">Camera Error</p>
                        <p className="text-sm mt-1">{error}</p>
                      </div>
                    ) : (
                      <div>
                        <p className="font-medium">Camera Not Active</p>
                        <p className="text-sm mt-1">Click "Start Camera" to begin</p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Control Buttons */}
            <div className="flex justify-center gap-3">
              {!isActive && (
                <Button
                  onClick={handleStartCamera}
                  className="bg-blue-600 hover:bg-blue-700"
                  disabled={hasPermission === false}
                >
                  <Camera className="w-4 h-4 mr-2" />
                  Start Camera
                </Button>
              )}
              
              {isActive && !isRecording && !recordedBlob && (
                <Button
                  onClick={handleStartRecording}
                  className="bg-green-600 hover:bg-green-700"
                >
                  <Play className="w-4 h-4 mr-2" />
                  Start Recording
                </Button>
              )}
              
              {isRecording && (
                <Button
                  onClick={handleStopRecording}
                  className="bg-red-600 hover:bg-red-700"
                >
                  <Square className="w-4 h-4 mr-2" />
                  Stop Recording
                </Button>
              )}
              
              {recordedBlob && !isRecording && (
                <>
                  <Button
                    onClick={handleRetakeRecording}
                    variant="outline"
                  >
                    <RotateCcw className="w-4 h-4 mr-2" />
                    Retake
                  </Button>
                  
                  <Button
                    onClick={handleSaveRecording}
                    disabled={isSaving}
                    className="bg-purple-600 hover:bg-purple-700"
                  >
                    {isSaving ? (
                      <Upload className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <Save className="w-4 h-4 mr-2" />
                    )}
                    {isSaving ? 'Saving...' : 'Save Recording'}
                  </Button>
                </>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Instructions and Status */}
        <Card>
          <CardHeader>
            <CardTitle>Recording Instructions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                <h3 className="font-semibold text-blue-900 mb-2">How to Record</h3>
                <ol className="text-sm text-blue-800 space-y-1 list-decimal list-inside">
                  <li>Click "Start Camera" to initialize the camera</li>
                  <li>Position yourself in the camera frame</li>
                  <li>Click "Start Recording" to begin 2-minute recording</li>
                  <li>Express natural facial expressions during recording</li>
                  <li>Recording will automatically stop after 2 minutes</li>
                  <li>Click "Save Recording" to store in your account</li>
                </ol>
              </div>
              
              <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                <h3 className="font-semibold text-green-900 mb-2">Tips for Best Results</h3>
                <ul className="text-sm text-green-800 space-y-1 list-disc list-inside">
                  <li>Ensure good lighting on your face</li>
                  <li>Keep your face centered in the frame</li>
                  <li>Display natural expressions and emotions</li>
                  <li>Avoid excessive head movement</li>
                  <li>Recording duration is exactly 2 minutes</li>
                </ul>
              </div>

              {/* Status Information */}
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Camera Status:</span>
                  <span className={isActive ? 'text-green-600' : 'text-red-600'}>
                    {isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Recording Status:</span>
                  <span className={isRecording ? 'text-red-600' : 'text-gray-600'}>
                    {isRecording ? 'Recording' : 'Not Recording'}
                  </span>
                </div>
                {recordedBlob && (
                  <div className="flex justify-between text-sm">
                    <span>Recorded Size:</span>
                    <span className="text-blue-600">
                      {(recordedBlob.size / 1024 / 1024).toFixed(2)} MB
                    </span>
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default FacialExpressionRecorder;
