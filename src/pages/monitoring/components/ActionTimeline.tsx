import React from 'react';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Check, Clock, Pin, MoreHorizontal } from 'lucide-react';
import { PatientAction, getActionTypeIcon, getActionTypeLabel, getActionPriorityColor } from '@/services/monitoring/patientActionsService';
import { ClinicalNote, getNoteTypeIcon, getNoteTypeLabel } from '@/services/monitoring/clinicalNotesService';
import { format, formatDistanceToNow } from 'date-fns';

interface TimelineItem {
  id: string;
  type: 'action' | 'note';
  timestamp: string;
  data: PatientAction | ClinicalNote;
}

interface ActionTimelineProps {
  actions: PatientAction[];
  notes: ClinicalNote[];
  onLoadMore?: () => void;
  hasMore?: boolean;
  isLoading?: boolean;
  className?: string;
}

export function ActionTimeline({
  actions,
  notes,
  onLoadMore,
  hasMore,
  isLoading,
  className,
}: ActionTimelineProps) {
  // Combine and sort actions and notes by timestamp
  const timelineItems: TimelineItem[] = [
    ...actions.map(a => ({
      id: a.id,
      type: 'action' as const,
      timestamp: a.completed_time || a.created_at,
      data: a,
    })),
    ...notes.map(n => ({
      id: n.id,
      type: 'note' as const,
      timestamp: n.created_at,
      data: n,
    })),
  ].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  const renderActionItem = (action: PatientAction) => (
    <div className="flex items-start gap-3">
      <div className="text-2xl">{getActionTypeIcon(action.action_type)}</div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-medium">{getActionTypeLabel(action.action_type)}</span>
          <Badge variant={action.status === 'completed' ? 'secondary' : 'outline'} className="text-xs">
            {action.status === 'completed' ? (
              <><Check className="h-3 w-3 mr-1" /> Done</>
            ) : (
              action.status
            )}
          </Badge>
          {action.priority !== 'normal' && (
            <Badge className={cn('text-xs', getActionPriorityColor(action.priority))}>
              {action.priority}
            </Badge>
          )}
        </div>
        <p className="text-sm text-muted-foreground mt-1">{action.title}</p>
        {action.description && (
          <p className="text-sm mt-1">{action.description}</p>
        )}
        {action.medication_info && (
          <p className="text-sm text-muted-foreground mt-1">
            💊 {action.medication_info.generic_name} {action.medication_dose}
          </p>
        )}
        {action.performer_profile && (
          <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
            <Avatar className="h-5 w-5">
              <AvatarImage src={action.performer_profile.avatar_url} />
              <AvatarFallback>
                {action.performer_profile.first_name?.charAt(0)}
                {action.performer_profile.last_name?.charAt(0)}
              </AvatarFallback>
            </Avatar>
            <span>
              {action.performer_profile.first_name} {action.performer_profile.last_name}
            </span>
          </div>
        )}
      </div>
    </div>
  );

  const renderNoteItem = (note: ClinicalNote) => (
    <div className="flex items-start gap-3">
      <div className="text-2xl">{getNoteTypeIcon(note.note_type)}</div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-medium">{getNoteTypeLabel(note.note_type)}</span>
          {note.is_pinned && (
            <Badge variant="default" className="text-xs">
              <Pin className="h-3 w-3 mr-1" /> Pinned
            </Badge>
          )}
        </div>
        {note.title && (
          <p className="text-sm font-medium mt-1">{note.title}</p>
        )}
        <p className="text-sm mt-1 whitespace-pre-wrap line-clamp-3">{note.content}</p>
        {note.author_profile && (
          <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
            <Avatar className="h-5 w-5">
              <AvatarImage src={note.author_profile.avatar_url} />
              <AvatarFallback>
                {note.author_profile.first_name?.charAt(0)}
                {note.author_profile.last_name?.charAt(0)}
              </AvatarFallback>
            </Avatar>
            <span>
              {note.author_profile.first_name} {note.author_profile.last_name}
            </span>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <Card className={cn('', className)}>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          RECENT ACTIONS & NOTES
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <ScrollArea className="h-[400px]">
          <div className="px-6 pb-6">
            {timelineItems.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No actions or notes recorded yet
              </div>
            ) : (
              <div className="relative">
                {/* Timeline line */}
                <div className="absolute left-4 top-0 bottom-0 w-px bg-border" />

                {/* Timeline items */}
                <div className="space-y-6">
                  {timelineItems.map((item) => (
                    <div key={item.id} className="relative pl-10">
                      {/* Time marker */}
                      <div className="absolute left-0 top-0 w-8 h-8 rounded-full bg-background border-2 border-border flex items-center justify-center">
                        <Clock className="h-4 w-4 text-muted-foreground" />
                      </div>

                      {/* Time label */}
                      <div className="text-xs text-muted-foreground mb-2">
                        {format(new Date(item.timestamp), 'h:mm a')} •{' '}
                        {formatDistanceToNow(new Date(item.timestamp), { addSuffix: true })}
                      </div>

                      {/* Content */}
                      <div className="bg-muted/30 rounded-lg p-3">
                        {item.type === 'action'
                          ? renderActionItem(item.data as PatientAction)
                          : renderNoteItem(item.data as ClinicalNote)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Load More */}
            {hasMore && (
              <div className="mt-4 text-center">
                <Button variant="outline" size="sm" onClick={onLoadMore} disabled={isLoading}>
                  {isLoading ? 'Loading...' : 'Load More'}
                </Button>
              </div>
            )}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
