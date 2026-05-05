import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Mic, Video, Heart } from 'lucide-react';

interface ClipPlaybackModalProps {
  isOpen: boolean;
  onClose: () => void;
  clipUrl: string;
  clipType: 'voice' | 'video';
  senderName: string;
  caption?: string;
}

export const ClipPlaybackModal: React.FC<ClipPlaybackModalProps> = ({
  isOpen,
  onClose,
  clipUrl,
  clipType,
  senderName,
  caption
}) => {
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg p-0 overflow-hidden">
        <DialogHeader className="p-4 pb-0 bg-gradient-to-r from-pink-50 to-rose-50 dark:from-pink-950/30 dark:to-rose-950/30">
          <DialogTitle className="flex items-center gap-2">
            {clipType === 'video' ? (
              <Video className="h-5 w-5 text-rose-500" />
            ) : (
              <Mic className="h-5 w-5 text-pink-500" />
            )}
            Message from {senderName}
          </DialogTitle>
        </DialogHeader>

        <div className="p-4">
          {/* Media Player */}
          {clipType === 'video' ? (
            <video
              src={clipUrl}
              controls
              autoPlay
              className="w-full rounded-lg aspect-video bg-black"
            />
          ) : (
            <div className="bg-gradient-to-br from-pink-100 to-rose-100 dark:from-pink-900/30 dark:to-rose-900/30 rounded-xl p-8 flex flex-col items-center">
              <div className="relative mb-4">
                <div className="absolute inset-0 bg-pink-400/20 rounded-full animate-ping" />
                <div className="relative bg-white dark:bg-card rounded-full p-4 shadow-lg">
                  <Mic className="h-10 w-10 text-pink-500" />
                </div>
              </div>
              <audio
                src={clipUrl}
                controls
                autoPlay
                className="w-full"
              />
            </div>
          )}

          {/* Caption */}
          {caption && (
            <div className="mt-4 p-4 bg-muted/50 rounded-lg">
              <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                <Heart className="h-4 w-4 text-pink-500" />
                Message
              </div>
              <p className="text-foreground italic">"{caption}"</p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
