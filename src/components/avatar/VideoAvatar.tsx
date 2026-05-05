import React, { useEffect, useRef, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Loader2 } from 'lucide-react';

interface VideoAvatarProps {
  gender: 'man' | 'woman';
  isSpeaking: boolean;
  audioUrl?: string;
}

export const VideoAvatar: React.FC<VideoAvatarProps> = ({ gender, isSpeaking, audioUrl }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Placeholder avatar videos - these can be replaced with actual avatar videos
  const avatarVideos = {
    woman: {
      idle: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
      speaking: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4'
    },
    man: {
      idle: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
      speaking: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4'
    }
  };

  useEffect(() => {
    if (videoRef.current) {
      const videoSrc = isSpeaking ? avatarVideos[gender].speaking : avatarVideos[gender].idle;
      videoRef.current.src = videoSrc;
      videoRef.current.load();
      videoRef.current.play().catch(e => console.log('Video play error:', e));
    }
  }, [gender, isSpeaking]);

  useEffect(() => {
    if (audioUrl && audioRef.current) {
      audioRef.current.src = audioUrl;
      audioRef.current.play().catch(e => console.log('Audio play error:', e));
      
      // Sync video animation with audio
      if (videoRef.current) {
        videoRef.current.play().catch(e => console.log('Video play error:', e));
      }
    }
  }, [audioUrl]);

  const handleVideoLoaded = () => {
    setIsLoading(false);
  };

  return (
    <Card className="relative overflow-hidden bg-muted">
      <div className="aspect-video relative">
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-muted">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        )}
        <video
          ref={videoRef}
          className="w-full h-full object-cover"
          onLoadedData={handleVideoLoaded}
          loop
          muted
          playsInline
        />
        <audio ref={audioRef} />
        
        {isSpeaking && (
          <div className="absolute bottom-4 left-4 flex items-center gap-2 bg-primary/90 text-primary-foreground px-3 py-1.5 rounded-full">
            <div className="flex gap-1">
              <div className="w-1 h-3 bg-current rounded-full animate-pulse" style={{ animationDelay: '0ms' }} />
              <div className="w-1 h-3 bg-current rounded-full animate-pulse" style={{ animationDelay: '150ms' }} />
              <div className="w-1 h-3 bg-current rounded-full animate-pulse" style={{ animationDelay: '300ms' }} />
            </div>
            <span className="text-sm font-medium">Speaking...</span>
          </div>
        )}
      </div>
    </Card>
  );
};
