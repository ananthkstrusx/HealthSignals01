import React, { useState, useRef, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Volume2, VolumeX, Play, Pause, MessageSquare } from 'lucide-react';
import { useForecuraAvatar } from '@/hooks/useForecuraAvatar';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { toast } from 'sonner';

interface ForecuraAvatarPresentationProps {
  avatarId: string;
  biomarkerReadingId: string;
}

export const ForecuraAvatarPresentation: React.FC<ForecuraAvatarPresentationProps> = ({
  avatarId,
  biomarkerReadingId,
}) => {
  const { isLoading, currentSession, generateBiomarkerSummary, generateSpeech, avatarProfile } = useForecuraAvatar();
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    // Auto-generate summary when component mounts
    if (!currentSession) {
      generateBiomarkerSummary(biomarkerReadingId, avatarId);
    }
  }, [biomarkerReadingId, avatarId, currentSession, generateBiomarkerSummary]);

  const handlePlayPresentation = async () => {
    if (!currentSession) return;

    setIsPlaying(true);
    setIsSpeaking(true);

    try {
      // Use browser speech synthesis for now
      const utterance = new SpeechSynthesisUtterance(currentSession.summary_text);
      utterance.rate = currentSession.speech_style.speed === 'fast' ? 1.2 : 0.9;
      utterance.pitch = currentSession.speech_style.pitch === 'high' ? 1.2 : 0.8;
      
      utterance.onend = () => {
        setIsSpeaking(false);
        setIsPlaying(false);
        if (videoRef.current) {
          videoRef.current.pause();
        }
      };

      window.speechSynthesis.speak(utterance);

      // Play video if available
      if (videoRef.current && avatarProfile?.canonical_portrait_url) {
        videoRef.current.muted = true;
        videoRef.current.currentTime = 0;
        await videoRef.current.play();
      }
    } catch (error) {
      console.error('Presentation error:', error);
      toast.error('Failed to play presentation');
      setIsSpeaking(false);
      setIsPlaying(false);
    }
  };

  const handlePause = () => {
    window.speechSynthesis.cancel();
    if (videoRef.current) {
      videoRef.current.pause();
    }
    setIsPlaying(false);
    setIsSpeaking(false);
  };

  const handleAudioEnded = () => {
    setIsSpeaking(false);
    setIsPlaying(false);
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.currentTime = 0;
    }
  };

  const getUrgencyColor = (urgency: string) => {
    switch (urgency) {
      case 'critical': return 'destructive';
      case 'high': return 'destructive';
      case 'medium': return 'secondary';
      default: return 'default';
    }
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="p-6">
          <div className="space-y-4">
            {/* Avatar Video Display */}
            <div className="relative aspect-video bg-gradient-to-br from-primary/10 to-secondary/10 rounded-lg overflow-hidden">
              {avatarProfile?.canonical_portrait_url ? (
                <>
                  <video
                    ref={videoRef}
                    className="w-full h-full object-cover"
                    loop
                    muted
                    playsInline
                    poster={avatarProfile.canonical_portrait_url}
                  >
                    <source src={avatarProfile.canonical_portrait_url} type="video/mp4" />
                  </video>

                  <audio
                    ref={audioRef}
                    onEnded={handleAudioEnded}
                    className="hidden"
                  />

                  {/* Speaking Indicator */}
                  {isSpeaking && (
                    <div className="absolute bottom-4 left-4 flex items-center gap-2 bg-background/90 backdrop-blur-sm px-3 py-2 rounded-full">
                      <div className="flex gap-1">
                        <div className="w-1 h-4 bg-primary animate-pulse" />
                        <div className="w-1 h-4 bg-primary animate-pulse delay-75" />
                        <div className="w-1 h-4 bg-primary animate-pulse delay-150" />
                      </div>
                      <span className="text-xs font-medium">Presenting...</span>
                    </div>
                  )}

                  {/* Avatar Badge */}
                  <div className="absolute top-4 left-4 bg-background/90 backdrop-blur-sm px-3 py-1 rounded-full">
                    <p className="text-xs font-medium">{avatarProfile.display_name}</p>
                  </div>

                  {/* Controls */}
                  <div className="absolute top-4 right-4 flex gap-2">
                    <Button
                      variant="secondary"
                      size="icon"
                      className="rounded-full"
                      onClick={() => setIsMuted(!isMuted)}
                    >
                      {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                    </Button>
                  </div>
                </>
              ) : (
                <div className="flex items-center justify-center h-full">
                  <p className="text-muted-foreground">Loading avatar...</p>
                </div>
              )}
            </div>

            {/* Summary Content */}
            {currentSession && (
              <div className="space-y-4">
                {/* Display Text */}
                <div className="p-4 bg-muted/50 rounded-lg">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <h3 className="font-semibold mb-2 flex items-center gap-2">
                        <MessageSquare className="h-4 w-4" />
                        Biomarker Summary
                      </h3>
                      <p className="text-sm leading-relaxed">{currentSession.display_text}</p>
                    </div>
                    <Badge variant={getUrgencyColor(currentSession.urgency_flag)}>
                      {currentSession.urgency_flag.toUpperCase()}
                    </Badge>
                  </div>
                </div>

                {/* Full Summary */}
                <div className="p-4 border rounded-lg">
                  <p className="text-sm leading-relaxed mb-4">{currentSession.summary_text}</p>
                  
                  {/* Action Items */}
                  {currentSession.action_items && currentSession.action_items.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="text-sm font-medium">Recommended Actions:</h4>
                      <ul className="space-y-1">
                        {currentSession.action_items.map((item, idx) => (
                          <li key={idx} className="text-sm text-muted-foreground flex items-start gap-2">
                            <span className="text-primary">•</span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {/* Playback Controls */}
                <div className="flex gap-2">
                  {!isPlaying ? (
                    <Button 
                      onClick={handlePlayPresentation} 
                      disabled={isLoading}
                      className="flex-1"
                    >
                      <Play className="mr-2 h-4 w-4" />
                      {isLoading ? 'Generating Presentation...' : 'Play Presentation'}
                    </Button>
                  ) : (
                    <Button 
                      onClick={handlePause}
                      variant="secondary"
                      className="flex-1"
                    >
                      <Pause className="mr-2 h-4 w-4" />
                      Pause
                    </Button>
                  )}
                </div>
              </div>
            )}

            {isLoading && !currentSession && (
              <div className="space-y-2">
                <Progress value={45} />
                <p className="text-sm text-center text-muted-foreground">
                  Analyzing biomarkers and generating personalized summary...
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* AI Generated Badge */}
      <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
        <Badge variant="outline" className="text-xs">AI Generated Avatar</Badge>
        <span>•</span>
        <span>This is an AI representation of {avatarProfile?.display_name}</span>
      </div>
    </div>
  );
};
