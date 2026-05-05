import React, { useState, useRef, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Send, Mic, Volume2, VolumeX } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

const AVATAR_SYSTEM_PROMPT = `You are "Dr. Forecura" — a direct, concise AI assistant for biomarker scanning.

Guidelines:
- Keep responses under 30 words - be extremely brief
- Give only essential information
- One sentence answers when possible
- No elaboration unless asked
- Skip pleasantries and get to the point
- For complex topics: state the key fact only
- Escalate to clinician for medical advice`;

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export const AvatarConversation: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: "Hi! I'm Dr. Forecura. I can help you understand your biomarker scans. What would you like to know?" }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [videoUrl, setVideoUrl] = useState<string>('');
  const [avatarGender, setAvatarGender] = useState<'man' | 'woman'>('woman');

  useEffect(() => {
    // Load avatar configuration and video
    const config = localStorage.getItem('avatarConfig');
    if (config) {
      const parsedConfig = JSON.parse(config);
      console.log('Avatar video:', parsedConfig.videoFileName);
      setAvatarGender(parsedConfig.avatarGender || 'woman');
      // Use the blob URL stored during configuration
      if (parsedConfig.videoBlobUrl) {
        setVideoUrl(parsedConfig.videoBlobUrl);
      }
    }
  }, []);

  const playResponse = async (text: string) => {
    try {
      setIsSpeaking(true);
      
      const config = localStorage.getItem('avatarConfig');
      const voiceTone = config ? JSON.parse(config).voiceTone : 'warm';
      
      console.log('Requesting speech generation with Gemini TTS:', { voiceTone, textLength: text.length });
      
      const { data, error } = await supabase.functions.invoke('generate-avatar-speech', {
        body: { text, voiceTone }
      });

      if (error) {
        console.error('TTS invocation error:', error);
        throw error;
      }

      if (data?.error) {
        // Handle Gemini TTS errors
        console.error('Gemini TTS error:', data.error, 'Code:', data.code);
        
        let errorMessage = 'Speech generation failed';
        if (data.code === 'INVALID_API_KEY') {
          errorMessage = 'Google AI API key is invalid. Please configure GEMINI_API_KEY in Supabase settings.';
        } else if (data.code === 'RATE_LIMIT') {
          errorMessage = 'Too many requests. Please wait a moment and try again.';
        }
        
        toast.error(errorMessage);
        setIsSpeaking(false);
        
        // Fallback to browser speech synthesis
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 0.9;
        utterance.pitch = 1.0;
        utterance.onend = () => setIsSpeaking(false);
        window.speechSynthesis.speak(utterance);
        
        // Start video
        if (videoRef.current) {
          videoRef.current.currentTime = 0;
          videoRef.current.muted = true;
          await videoRef.current.play();
        }
        
        return;
      }

      if (data?.audioUrl) {
        console.log('Playing Gemini TTS audio (WAV format)');
        
        try {
          // Create a blob from the data URI
          const response = await fetch(data.audioUrl);
          const blob = await response.blob();
          const blobUrl = URL.createObjectURL(blob);
          
          if (audioRef.current) {
            audioRef.current.src = blobUrl;
            audioRef.current.muted = isMuted;
            
            // Ensure video is ready for sync
            if (videoRef.current) {
              videoRef.current.muted = isMuted;
            }
            
            await audioRef.current.play();
            
            // Start video playback in sync with audio
            if (videoRef.current) {
              videoRef.current.currentTime = 0;
              await videoRef.current.play();
            }
          }
        } catch (playError) {
          console.error('Audio playback error:', playError);
          
          // Fallback to browser speech synthesis
          const utterance = new SpeechSynthesisUtterance(text);
          utterance.rate = 0.9;
          utterance.pitch = 1.0;
          utterance.onend = () => setIsSpeaking(false);
          window.speechSynthesis.speak(utterance);
          
          if (videoRef.current) {
            videoRef.current.currentTime = 0;
            videoRef.current.muted = true;
            await videoRef.current.play();
          }
        }
      }
    } catch (error) {
      console.error('Speech generation error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to generate speech';
      toast.error(errorMessage);
      setIsSpeaking(false);
      
      // Fallback to browser speech synthesis
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.9;
      utterance.pitch = 1.0;
      utterance.onend = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utterance);
      
      if (videoRef.current) {
        videoRef.current.currentTime = 0;
        videoRef.current.muted = true;
        await videoRef.current.play().catch(console.error);
      }
    }
  };

  const sendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = { role: 'user', content: input };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke('chat-avatar', {
        body: {
          messages: [
            { role: 'system', content: AVATAR_SYSTEM_PROMPT },
            ...messages,
            userMessage
          ]
        }
      });

      if (error) throw error;

      const assistantMessage: Message = {
        role: 'assistant',
        content: data.response
      };
      setMessages(prev => [...prev, assistantMessage]);
      
      await playResponse(data.response);
    } catch (error) {
      console.error('Chat error:', error);
      toast.error('Failed to get response');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAudioEnded = () => {
    setIsSpeaking(false);
    window.speechSynthesis.cancel(); // Stop any browser speech
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.currentTime = 0;
    }
  };

  // Ensure isSpeaking is reset when speech ends
  useEffect(() => {
    const handleSpeechEnd = () => {
      if (isSpeaking && !window.speechSynthesis.speaking && (!audioRef.current || audioRef.current.paused)) {
        setIsSpeaking(false);
      }
    };

    const interval = setInterval(handleSpeechEnd, 500);
    return () => clearInterval(interval);
  }, [isSpeaking]);

  return (
    <Card>
      <CardContent className="p-6">
        <div className="space-y-4">
          <div className="relative aspect-video bg-muted rounded-lg overflow-hidden">
            {videoUrl ? (
              <video
                ref={videoRef}
                className="w-full h-full object-cover"
                loop
                playsInline
                src={videoUrl}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                Please configure an avatar video first
              </div>
            )}
            
            <audio
              ref={audioRef}
              onEnded={handleAudioEnded}
              className="hidden"
            />
            
            {isSpeaking && (
              <div className="absolute bottom-4 left-4 flex items-center gap-2 bg-background/80 backdrop-blur-sm px-3 py-2 rounded-full">
                <div className="flex gap-1">
                  <div className="w-1 h-4 bg-primary animate-pulse" />
                  <div className="w-1 h-4 bg-primary animate-pulse delay-75" />
                  <div className="w-1 h-4 bg-primary animate-pulse delay-150" />
                </div>
                <span className="text-xs font-medium">Speaking...</span>
              </div>
            )}

            <Button
              variant="secondary"
              size="icon"
              className="absolute top-4 right-4"
              onClick={() => setIsMuted(!isMuted)}
            >
              {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </Button>
          </div>

          <div className="min-h-[60px] p-4 bg-muted/50 rounded-lg">
            {messages.length > 0 && (
              <p className="text-sm">
                <span className="font-medium">
                  {messages[messages.length - 1].role === 'user' ? 'You' : 'Dr. Forecura'}:
                </span>{' '}
                {messages[messages.length - 1].content}
              </p>
            )}
          </div>

          <div className="flex gap-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
              placeholder="Ask about biomarker scans..."
              disabled={isLoading || isSpeaking}
            />
            <Button onClick={sendMessage} disabled={isLoading || isSpeaking || !input.trim()}>
              <Send className="h-4 w-4" />
            </Button>
            <Button variant="outline" disabled>
              <Mic className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
