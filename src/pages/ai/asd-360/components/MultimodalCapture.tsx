// @deprecated UnifiedCameraProvider migration
import React, { useState, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { VideoIcon, Mic, Activity, Eye, Play, Square, Upload, CheckCircle } from 'lucide-react';
import { MultimodalFileUpload } from '@/components/asd/MultimodalFileUpload';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useUnifiedCamera } from '@/camera/useUnifiedCamera';

interface MultimodalCaptureProps {
  sessionId: string | null;
  onCaptureCompleted: () => void;
  disabled?: boolean;
}

const MultimodalCapture: React.FC<MultimodalCaptureProps> = ({
  sessionId,
  onCaptureCompleted,
  disabled = false
}) => {
  const { acquireCameraStream } = useUnifiedCamera();

  const [isRecording, setIsRecording] = useState(false);
  const [recordingType, setRecordingType] = useState<'video' | 'audio' | null>(null);
  const [capturedFiles, setCapturedFiles] = useState<{ audio?: File; video?: File; gaze?: File }>({});
  const [uploadProgress, setUploadProgress] = useState<{ [key: string]: number }>({});
  const videoRef = useRef<HTMLVideoElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const startVideoRecording = async () => {
    try {
      const stream = await acquireCameraStream({ 
        video: { 
          width: { ideal: 1280 }, 
          height: { ideal: 720 },
          facingMode: 'user'
        }, 
        audio: true 
      });
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      
      streamRef.current = stream;
      
      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: 'video/webm;codecs=vp9'
      });
      
      const chunks: BlobPart[] = [];
      
      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunks.push(event.data);
        }
      };
      
      mediaRecorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/webm' });
        const file = new File([blob], `asd-video-${Date.now()}.webm`, { type: 'video/webm' });
        setCapturedFiles(prev => ({ ...prev, video: file }));
        toast.success('Video recording completed');
      };
      
      mediaRecorderRef.current = mediaRecorder;
      mediaRecorder.start();
      setIsRecording(true);
      setRecordingType('video');
      
      toast.success('Video recording started');
    } catch (error) {
      console.error('Error starting video recording:', error);
      toast.error('Failed to start video recording');
    }
  };

  const startAudioRecording = async () => {
    try {
      const stream = await acquireCameraStream({ audio: true });
      streamRef.current = stream;
      
      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: 'audio/webm;codecs=opus'
      });
      
      const chunks: BlobPart[] = [];
      
      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunks.push(event.data);
        }
      };
      
      mediaRecorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'audio/webm' });
        const file = new File([blob], `asd-audio-${Date.now()}.webm`, { type: 'audio/webm' });
        setCapturedFiles(prev => ({ ...prev, audio: file }));
        toast.success('Audio recording completed');
      };
      
      mediaRecorderRef.current = mediaRecorder;
      mediaRecorder.start();
      setIsRecording(true);
      setRecordingType('audio');
      
      toast.success('Audio recording started');
    } catch (error) {
      console.error('Error starting audio recording:', error);
      toast.error('Failed to start audio recording');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
      
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
      
      setIsRecording(false);
      setRecordingType(null);
    }
  };

  const handleFileUpload = (files: { audio?: File; video?: File; gaze?: File }) => {
    setCapturedFiles(prev => ({ ...prev, ...files }));
  };

  const submitForAnalysis = async () => {
    if (!sessionId) {
      toast.error('No active session');
      return;
    }

    if (Object.keys(capturedFiles).length === 0) {
      toast.error('Please capture or upload at least one modality');
      return;
    }

    try {
      console.log('Submitting multimodal data for session:', sessionId);
      console.log('Captured files:', Object.keys(capturedFiles));
      
      // Update session status
      const { data, error } = await supabase
        .from('asd_sessions')
        .update({
          session_status: 'in_progress',
          session_metadata: {
            multimodal_capture_completed: true,
            captured_modalities: Object.keys(capturedFiles),
            capture_timestamp: new Date().toISOString()
          }
        })
        .eq('id', sessionId)
        .select();

      if (error) {
        console.error('Database error submitting for analysis:', error);
        throw new Error(`Database error: ${error.message}`);
      }

      if (!data || data.length === 0) {
        throw new Error('Session not found or access denied');
      }

      console.log('Session updated successfully:', data[0]);
      toast.success('Files submitted for multimodal analysis');
      onCaptureCompleted();
    } catch (error) {
      console.error('Error submitting for analysis:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      toast.error(`Failed to submit for analysis: ${errorMessage}`);
    }
  };

  if (disabled) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <VideoIcon className="h-5 w-5" />
            Multimodal Capture
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">Please complete consent & privacy settings first.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <VideoIcon className="h-5 w-5" />
            Multimodal Data Capture
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-4">
            Capture video, audio, and physiological data for comprehensive ASD screening analysis.
          </p>

          <Tabs defaultValue="live-capture" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="live-capture">Live Capture</TabsTrigger>
              <TabsTrigger value="file-upload">File Upload</TabsTrigger>
            </TabsList>

            <TabsContent value="live-capture" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Video Recording */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <VideoIcon className="h-5 w-5" />
                      Video Recording
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="aspect-video bg-muted rounded-lg overflow-hidden">
                      <video 
                        ref={videoRef}
                        className="w-full h-full object-cover"
                        muted
                        playsInline
                      />
                      {!isRecording && !capturedFiles.video && (
                        <div className="flex items-center justify-center h-full">
                          <p className="text-muted-foreground">Camera preview will appear here</p>
                        </div>
                      )}
                    </div>
                    
                    <div className="flex gap-2">
                      {!isRecording && recordingType !== 'video' && (
                        <Button onClick={startVideoRecording} className="flex-1">
                          <Play className="h-4 w-4 mr-2" />
                          Start Video
                        </Button>
                      )}
                      
                      {isRecording && recordingType === 'video' && (
                        <Button onClick={stopRecording} variant="destructive" className="flex-1">
                          <Square className="h-4 w-4 mr-2" />
                          Stop Recording
                        </Button>
                      )}
                      
                      {capturedFiles.video && (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <CheckCircle className="h-4 w-4 text-green-600" />
                          Video captured
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* Audio Recording */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <Mic className="h-5 w-5" />
                      Audio Recording
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="aspect-video bg-muted rounded-lg flex items-center justify-center">
                      <div className="text-center space-y-2">
                        <Mic className="h-12 w-12 mx-auto text-muted-foreground" />
                        <p className="text-muted-foreground">
                          {isRecording && recordingType === 'audio' ? 'Recording audio...' : 'Ready for audio capture'}
                        </p>
                        {isRecording && recordingType === 'audio' && (
                          <div className="flex justify-center">
                            <div className="animate-pulse w-4 h-4 bg-red-500 rounded-full"></div>
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex gap-2">
                      {!isRecording && recordingType !== 'audio' && (
                        <Button onClick={startAudioRecording} className="flex-1">
                          <Play className="h-4 w-4 mr-2" />
                          Start Audio
                        </Button>
                      )}
                      
                      {isRecording && recordingType === 'audio' && (
                        <Button onClick={stopRecording} variant="destructive" className="flex-1">
                          <Square className="h-4 w-4 mr-2" />
                          Stop Recording
                        </Button>
                      )}
                      
                      {capturedFiles.audio && (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <CheckCircle className="h-4 w-4 text-green-600" />
                          Audio captured
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="file-upload" className="space-y-4">
              <MultimodalFileUpload
                onFileUpload={handleFileUpload}
                language="en"
                allowedTypes={['audio', 'video', 'gaze']}
              />
            </TabsContent>
          </Tabs>

          {/* Captured Files Summary */}
          {Object.keys(capturedFiles).length > 0 && (
            <Card className="mt-6">
              <CardHeader>
                <CardTitle className="text-lg">Captured Data Summary</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                  {capturedFiles.video && (
                    <div className="flex items-center gap-2 p-3 bg-muted rounded-lg">
                      <VideoIcon className="h-5 w-5 text-green-600" />
                      <div>
                        <p className="font-medium">Video</p>
                        <p className="text-xs text-muted-foreground">{capturedFiles.video.name}</p>
                      </div>
                    </div>
                  )}
                  
                  {capturedFiles.audio && (
                    <div className="flex items-center gap-2 p-3 bg-muted rounded-lg">
                      <Mic className="h-5 w-5 text-green-600" />
                      <div>
                        <p className="font-medium">Audio</p>
                        <p className="text-xs text-muted-foreground">{capturedFiles.audio.name}</p>
                      </div>
                    </div>
                  )}
                  
                  {capturedFiles.gaze && (
                    <div className="flex items-center gap-2 p-3 bg-muted rounded-lg">
                      <Eye className="h-5 w-5 text-green-600" />
                      <div>
                        <p className="font-medium">Gaze Tracking</p>
                        <p className="text-xs text-muted-foreground">{capturedFiles.gaze.name}</p>
                      </div>
                    </div>
                  )}
                </div>
                
                <Button onClick={submitForAnalysis} className="w-full">
                  <Activity className="h-4 w-4 mr-2" />
                  Submit for AI Analysis
                </Button>
              </CardContent>
            </Card>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default MultimodalCapture;