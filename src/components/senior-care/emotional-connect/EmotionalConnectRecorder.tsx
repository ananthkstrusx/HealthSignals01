import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { Mic, Video, Square, X, Send, RotateCcw, Loader2 } from 'lucide-react';
import { useEmotionalClipRecorder } from '@/hooks/useEmotionalClipRecorder';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

interface Recipient {
  id: string;
  name: string;
}

interface EmotionalConnectRecorderProps {
  userType: 'senior' | 'family';
  recipients: Recipient[];
}

export const EmotionalConnectRecorder: React.FC<EmotionalConnectRecorderProps> = ({
  userType,
  recipients
}) => {
  const [selectedRecipient, setSelectedRecipient] = useState<string>(
    recipients.length === 1 ? recipients[0].id : ''
  );
  const [caption, setCaption] = useState('');
  
  const {
    clipType,
    isRecording,
    isPreviewing,
    previewUrl,
    durationSeconds,
    maxDuration,
    error,
    isUploading,
    uploadProgress,
    videoRef,
    startVoiceRecording,
    startVideoRecording,
    stopRecording,
    discardRecording,
    uploadClip
  } = useEmotionalClipRecorder();

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleSend = async () => {
    if (!selectedRecipient) {
      toast.error('Please select a recipient');
      return;
    }

    const result = await uploadClip(selectedRecipient, userType, caption.trim() || undefined);
    
    if (result) {
      toast.success('Message sent with love! 💝');
      setCaption('');
    } else if (error) {
      toast.error(error);
    }
  };

  const recipientName = recipients.find(r => r.id === selectedRecipient)?.name || '';

  if (recipients.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <p>No connected {userType === 'senior' ? 'family members' : 'seniors'} found.</p>
        <p className="text-sm mt-2">
          {userType === 'senior' 
            ? 'Ask a family member to connect with you to send emotional messages.'
            : 'Connect with a senior to start sending emotional messages.'}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Recipient Selection (for seniors with multiple family members) */}
      {recipients.length > 1 && !isRecording && !isPreviewing && (
        <div className="space-y-2">
          <Label>Send to</Label>
          <Select value={selectedRecipient} onValueChange={setSelectedRecipient}>
            <SelectTrigger>
              <SelectValue placeholder="Select family member" />
            </SelectTrigger>
            <SelectContent>
              {recipients.map(r => (
                <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Recording Buttons */}
      {!isRecording && !isPreviewing && (
        <div className="flex flex-col sm:flex-row gap-3">
          <Button
            onClick={startVoiceRecording}
            variant="outline"
            className="flex-1 h-16 text-lg gap-3 hover:bg-pink-50 hover:border-pink-300 dark:hover:bg-pink-950/30"
            disabled={!selectedRecipient && recipients.length > 1}
          >
            <Mic className="h-6 w-6 text-pink-500" />
            Record Voice
          </Button>
          <Button
            onClick={startVideoRecording}
            variant="outline"
            className="flex-1 h-16 text-lg gap-3 hover:bg-rose-50 hover:border-rose-300 dark:hover:bg-rose-950/30"
            disabled={!selectedRecipient && recipients.length > 1}
          >
            <Video className="h-6 w-6 text-rose-500" />
            Record Video
          </Button>
        </div>
      )}

      {/* Recording in Progress */}
      {isRecording && (
        <div className="space-y-4">
          {/* Video Preview during recording */}
          {clipType === 'video' && (
            <div className="relative rounded-xl overflow-hidden bg-black aspect-video">
              <video
                ref={videoRef}
                className="w-full h-full object-cover"
                autoPlay
                playsInline
                muted
              />
              <div className="absolute top-3 left-3 flex items-center gap-2">
                <span className="flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                </span>
                <span className="text-white text-sm font-medium bg-black/50 px-2 py-1 rounded">
                  Recording
                </span>
              </div>
            </div>
          )}

          {/* Audio Recording Indicator */}
          {clipType === 'voice' && (
            <div className="flex flex-col items-center justify-center py-8 bg-gradient-to-br from-pink-50 to-rose-50 dark:from-pink-950/30 dark:to-rose-950/30 rounded-xl">
              <div className="relative">
                <Mic className="h-16 w-16 text-pink-500 animate-pulse" />
                <span className="absolute -top-1 -right-1 flex h-4 w-4">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-4 w-4 bg-red-500"></span>
                </span>
              </div>
              <p className="mt-4 text-lg font-medium text-foreground">Recording voice message...</p>
            </div>
          )}

          {/* Timer */}
          <div className="text-center">
            <span className={cn(
              "text-3xl font-mono font-bold",
              durationSeconds > maxDuration - 30 ? "text-destructive" : "text-foreground"
            )}>
              {formatTime(durationSeconds)}
            </span>
            <span className="text-muted-foreground"> / {formatTime(maxDuration)}</span>
            <Progress 
              value={(durationSeconds / maxDuration) * 100} 
              className="mt-2 h-2"
            />
          </div>

          {/* Stop Button */}
          <Button
            onClick={stopRecording}
            variant="destructive"
            size="lg"
            className="w-full h-14 text-lg gap-2"
          >
            <Square className="h-5 w-5" />
            Stop Recording
          </Button>
        </div>
      )}

      {/* Preview & Send */}
      {isPreviewing && previewUrl && (
        <div className="space-y-4">
          {/* Preview */}
          <div className="rounded-xl overflow-hidden bg-muted">
            {clipType === 'video' ? (
              <video
                src={previewUrl}
                controls
                className="w-full aspect-video"
              />
            ) : (
              <div className="p-6 flex flex-col items-center">
                <Mic className="h-12 w-12 text-pink-500 mb-3" />
                <audio src={previewUrl} controls className="w-full" />
              </div>
            )}
          </div>

          {/* Duration */}
          <p className="text-center text-muted-foreground">
            Duration: {formatTime(durationSeconds)}
          </p>

          {/* Caption */}
          <div className="space-y-2">
            <Label htmlFor="caption">Add a caption (optional)</Label>
            <Textarea
              id="caption"
              placeholder="Add a loving message..."
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              maxLength={200}
              rows={2}
            />
            <p className="text-xs text-muted-foreground text-right">
              {caption.length}/200
            </p>
          </div>

          {/* Upload Progress */}
          {isUploading && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Sending...</span>
                <span className="font-medium">{uploadProgress}%</span>
              </div>
              <Progress value={uploadProgress} className="h-2" />
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-3">
            <Button
              onClick={discardRecording}
              variant="outline"
              className="flex-1 gap-2"
              disabled={isUploading}
            >
              <X className="h-4 w-4" />
              Discard
            </Button>
            <Button
              onClick={() => {
                discardRecording();
                if (clipType === 'voice') startVoiceRecording();
                else startVideoRecording();
              }}
              variant="outline"
              className="gap-2"
              disabled={isUploading}
            >
              <RotateCcw className="h-4 w-4" />
            </Button>
            <Button
              onClick={handleSend}
              className="flex-1 gap-2 bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600"
              disabled={isUploading}
            >
              {isUploading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              Send to {recipientName || 'them'}
            </Button>
          </div>
        </div>
      )}

      {/* Error Display */}
      {error && (
        <div className="p-3 bg-destructive/10 text-destructive rounded-lg text-sm">
          {error}
        </div>
      )}

      {/* Info */}
      {!isRecording && !isPreviewing && (
        <p className="text-sm text-muted-foreground text-center">
          Record a voice or video message up to 3 minutes to share with your loved ones
        </p>
      )}
    </div>
  );
};
