
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Video, Play, Pause, Calendar, Clock, Eye } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

interface FacialVideoData {
  id: string;
  user_id: string;
  video_url: string;
  file_size: number;
  recording_duration: number;
  mime_type: string;
  created_at: string;
  session_id: string;
  micro_expression_scores: any;
  raw_video: any;
}

export function FacialAnalysisResults() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [recordings, setRecordings] = useState<FacialVideoData[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedVideo, setSelectedVideo] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    if (user?.id) {
      fetchRecordings();
    }
  }, [user?.id]);

  const fetchRecordings = async () => {
    try {
      const { data, error } = await supabase
        .from('facial_video_data')
        .select('*')
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false });

      if (error) {
        throw error;
      }

      setRecordings(data || []);
    } catch (error) {
      console.error('Error fetching facial recordings:', error);
      toast({
        title: "Error",
        description: "Failed to load facial analysis recordings",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const formatFileSize = (bytes: number): string => {
    const mb = bytes / (1024 * 1024);
    return `${mb.toFixed(1)} MB`;
  };

  const formatDuration = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const handleVideoSelect = (videoUrl: string) => {
    setSelectedVideo(videoUrl);
    setIsPlaying(false);
  };

  const togglePlayback = () => {
    const video = document.getElementById('facial-analysis-video') as HTMLVideoElement;
    if (video) {
      if (isPlaying) {
        video.pause();
      } else {
        video.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          <span className="ml-3">Loading facial analysis results...</span>
        </CardContent>
      </Card>
    );
  }

  if (recordings.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Eye className="h-6 w-6" />
            Facial Analysis Results
          </CardTitle>
        </CardHeader>
        <CardContent className="text-center py-8">
          <Video className="h-16 w-16 mx-auto text-gray-400 mb-4" />
          <h3 className="text-lg font-medium mb-2">No facial recordings found</h3>
          <p className="text-muted-foreground mb-4">
            Record a facial expression video in the "Facial Analysis" tab to see results here.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Eye className="h-6 w-6" />
            Facial Analysis Results
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            View and analyze your recorded facial expression videos
          </p>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4">
            {recordings.map((recording) => (
              <Card key={recording.id} className="p-4">
                <div className="flex items-start justify-between">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">
                        <Calendar className="h-3 w-3 mr-1" />
                        {new Date(recording.created_at).toLocaleDateString()}
                      </Badge>
                      <Badge variant="outline">
                        <Clock className="h-3 w-3 mr-1" />
                        {formatDuration(recording.recording_duration)}
                      </Badge>
                      <Badge variant="outline">
                        {formatFileSize(recording.file_size)}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Recorded: {new Date(recording.created_at).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleVideoSelect(recording.video_url)}
                    >
                      <Play className="h-4 w-4 mr-1" />
                      View
                    </Button>
                  </div>
                </div>
                
                {recording.micro_expression_scores && (
                  <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                    <h4 className="font-medium text-sm mb-2">Analysis Results</h4>
                    <div className="text-sm space-y-1">
                      <div>Micro-expressions detected</div>
                      <div>Session ID: {recording.session_id}</div>
                    </div>
                  </div>
                )}
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Video Player Modal/Viewer */}
      {selectedVideo && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Video Playback</span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={togglePlayback}
                >
                  {isPlaying ? (
                    <Pause className="h-4 w-4 mr-1" />
                  ) : (
                    <Play className="h-4 w-4 mr-1" />
                  )}
                  {isPlaying ? 'Pause' : 'Play'}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedVideo(null)}
                >
                  Close
                </Button>
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <video
              id="facial-analysis-video"
              src={selectedVideo}
              controls
              className="w-full max-w-2xl mx-auto rounded-lg"
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              onEnded={() => setIsPlaying(false)}
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
