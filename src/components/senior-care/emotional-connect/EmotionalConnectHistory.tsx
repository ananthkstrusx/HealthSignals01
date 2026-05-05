import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Inbox, Send, Loader2 } from 'lucide-react';
import { useEmotionalConnectClips } from '@/hooks/useEmotionalConnectClips';
import { EmotionalClipCard } from './EmotionalClipCard';
import { ClipPlaybackModal } from './ClipPlaybackModal';

export const EmotionalConnectHistory: React.FC = () => {
  const { receivedClips, sentClips, isLoading, getClipUrl, markAsViewed, deleteClip } = useEmotionalConnectClips();
  const [playingClip, setPlayingClip] = useState<{
    url: string;
    type: 'voice' | 'video';
    senderName: string;
    caption?: string;
  } | null>(null);

  const handlePlayClip = async (clipId: string, storagePath: string, clipType: 'voice' | 'video', senderName: string, caption?: string | null, isReceived?: boolean) => {
    const url = await getClipUrl(storagePath);
    if (url) {
      setPlayingClip({
        url,
        type: clipType,
        senderName,
        caption: caption || undefined
      });
      
      // Mark as viewed if received
      if (isReceived) {
        await markAsViewed(clipId);
      }
    }
  };

  const handleDeleteClip = async (clipId: string, storagePath: string) => {
    await deleteClip(clipId, storagePath);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <>
      <Tabs defaultValue="received" className="w-full">
        <TabsList className="w-full mb-4">
          <TabsTrigger value="received" className="flex-1 gap-2">
            <Inbox className="h-4 w-4" />
            Received ({receivedClips.length})
          </TabsTrigger>
          <TabsTrigger value="sent" className="flex-1 gap-2">
            <Send className="h-4 w-4" />
            Sent ({sentClips.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="received" className="space-y-3 m-0">
          {receivedClips.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Inbox className="h-12 w-12 mx-auto mb-3 opacity-50" />
              <p>No messages received yet</p>
              <p className="text-sm mt-1">Messages from your loved ones will appear here</p>
            </div>
          ) : (
            receivedClips.map(clip => (
              <EmotionalClipCard
                key={clip.id}
                clip={clip}
                variant="received"
                onPlay={() => handlePlayClip(
                  clip.id, 
                  clip.storage_path, 
                  clip.clip_type, 
                  clip.sender_name || 'Unknown',
                  clip.caption,
                  true
                )}
              />
            ))
          )}
        </TabsContent>

        <TabsContent value="sent" className="space-y-3 m-0">
          {sentClips.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Send className="h-12 w-12 mx-auto mb-3 opacity-50" />
              <p>No messages sent yet</p>
              <p className="text-sm mt-1">Start recording to send your first message</p>
            </div>
          ) : (
            sentClips.map(clip => (
              <EmotionalClipCard
                key={clip.id}
                clip={clip}
                variant="sent"
                onPlay={() => handlePlayClip(
                  clip.id,
                  clip.storage_path,
                  clip.clip_type,
                  clip.recipient_name || 'Unknown',
                  clip.caption
                )}
                onDelete={() => handleDeleteClip(clip.id, clip.storage_path)}
              />
            ))
          )}
        </TabsContent>
      </Tabs>

      {/* Playback Modal */}
      <ClipPlaybackModal
        isOpen={!!playingClip}
        onClose={() => setPlayingClip(null)}
        clipUrl={playingClip?.url || ''}
        clipType={playingClip?.type || 'voice'}
        senderName={playingClip?.senderName || ''}
        caption={playingClip?.caption}
      />
    </>
  );
};
