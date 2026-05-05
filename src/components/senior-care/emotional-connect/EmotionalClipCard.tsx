import React from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Mic, Video, Play, Trash2, Check, Clock } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';
import type { EmotionalClip } from '@/hooks/useEmotionalConnectClips';

interface EmotionalClipCardProps {
  clip: EmotionalClip;
  variant: 'received' | 'sent';
  onPlay: () => void;
  onDelete?: () => void;
}

export const EmotionalClipCard: React.FC<EmotionalClipCardProps> = ({
  clip,
  variant,
  onPlay,
  onDelete
}) => {
  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const isNew = variant === 'received' && !clip.is_viewed;
  const personName = variant === 'received' ? clip.sender_name : clip.recipient_name;

  return (
    <Card 
      className={cn(
        "p-4 transition-all hover:shadow-md",
        isNew && "border-pink-300 bg-pink-50/50 dark:bg-pink-950/20 dark:border-pink-700"
      )}
    >
      <div className="flex items-start gap-3">
        {/* Icon */}
        <div className={cn(
          "flex-shrink-0 w-12 h-12 rounded-full flex items-center justify-center",
          clip.clip_type === 'video' 
            ? "bg-rose-100 dark:bg-rose-900/30" 
            : "bg-pink-100 dark:bg-pink-900/30"
        )}>
          {clip.clip_type === 'video' ? (
            <Video className="h-6 w-6 text-rose-500" />
          ) : (
            <Mic className="h-6 w-6 text-pink-500" />
          )}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-medium text-foreground truncate">
              {variant === 'received' ? `From ${personName}` : `To ${personName}`}
            </span>
            {isNew && (
              <Badge className="bg-pink-500 hover:bg-pink-600 text-white text-xs">
                New
              </Badge>
            )}
          </div>

          {clip.caption && (
            <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
              "{clip.caption}"
            </p>
          )}

          <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {formatDuration(clip.duration_seconds)}
            </span>
            <span>
              {formatDistanceToNow(new Date(clip.created_at), { addSuffix: true })}
            </span>
            {variant === 'sent' && clip.is_viewed && (
              <span className="flex items-center gap-1 text-success">
                <Check className="h-3 w-3" />
                Viewed
              </span>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <Button
            onClick={onPlay}
            size="sm"
            className={cn(
              "gap-1.5",
              isNew 
                ? "bg-pink-500 hover:bg-pink-600" 
                : "bg-primary hover:bg-primary/90"
            )}
          >
            <Play className="h-4 w-4" />
            Play
          </Button>
          
          {variant === 'sent' && onDelete && (
            <Button
              onClick={onDelete}
              size="sm"
              variant="ghost"
              className="text-muted-foreground hover:text-destructive"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
};
