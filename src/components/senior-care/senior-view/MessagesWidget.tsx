import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { MessageCircle, User, ChevronDown, ChevronUp } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useSeniorCareMessages } from '@/hooks/useSeniorCareMessages';
import { formatDistanceToNow } from 'date-fns';

export const MessagesWidget: React.FC = () => {
  const [expanded, setExpanded] = useState(false);
  const { messages, isLoading, unreadCount, markAsRead } = useSeniorCareMessages();

  const displayedMessages = expanded ? messages : messages.slice(0, 2);

  const getTimeAgo = (date: string) => {
    return formatDistanceToNow(new Date(date), { addSuffix: true });
  };

  if (isLoading) {
    return (
      <Card className="border-border bg-card shadow-md">
        <CardContent className="p-6 text-center text-muted-foreground">
          Loading messages...
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border bg-card shadow-md hover:shadow-lg transition-shadow">
      <CardHeader className="pb-3">
        <CardTitle className="text-xl font-bold flex items-center justify-between text-card-foreground">
          <div className="flex items-center gap-2">
            <MessageCircle className="h-6 w-6 text-primary" />
            Messages
          </div>
          {unreadCount > 0 && (
            <Badge className="bg-destructive text-destructive-foreground text-xs px-2 py-0.5">
              {unreadCount} New
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {messages.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <MessageCircle className="h-12 w-12 mx-auto mb-2 opacity-50" />
            <p>No messages yet</p>
          </div>
        ) : (
          <>
            <ScrollArea className={expanded ? 'h-[300px]' : 'h-auto'}>
              <div className="space-y-2 pr-4">
                {displayedMessages.map((msg) => (
                  <Card 
                    key={msg.id} 
                    className={msg.is_read ? 'bg-muted/30 border-border' : 'bg-primary/5 border-primary/20'}
                    onClick={() => !msg.is_read && markAsRead(msg.id)}
                  >
                    <CardContent className="p-2.5 cursor-pointer hover:bg-accent/5">
                      <div className="flex items-start gap-2">
                        <div className="flex-shrink-0">
                          <div className={`h-8 w-8 rounded-full flex items-center justify-center ${
                            msg.is_read ? 'bg-muted' : 'bg-primary/20'
                          }`}>
                            <User className={`h-4 w-4 ${msg.is_read ? 'text-muted-foreground' : 'text-primary'}`} />
                          </div>
                        </div>
                        <div className="flex-grow min-w-0">
                          <div className="flex items-center justify-between mb-0.5">
                            <h4 className="text-sm font-semibold text-card-foreground truncate">
                              {msg.sender_name}
                            </h4>
                            <span className="text-xs text-muted-foreground flex-shrink-0 ml-2">
                              {getTimeAgo(msg.created_at)}
                            </span>
                          </div>
                          {msg.subject && (
                            <p className="text-xs font-medium text-card-foreground truncate mb-0.5">
                              {msg.subject}
                            </p>
                          )}
                          <p className={`text-xs ${expanded ? '' : 'truncate'} ${
                            msg.is_read ? 'text-muted-foreground' : 'text-card-foreground'
                          }`}>
                            {msg.content}
                          </p>
                          {msg.priority !== 'normal' && (
                            <Badge 
                              variant={msg.priority === 'urgent' ? 'destructive' : 'secondary'}
                              className="text-xs mt-1"
                            >
                              {msg.priority}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </ScrollArea>

            <Button 
              size="sm" 
              variant="ghost" 
              className="w-full text-sm hover:bg-accent"
              onClick={() => setExpanded(!expanded)}
            >
              {expanded ? (
                <>
                  <ChevronUp className="h-4 w-4 mr-1.5" />
                  Show Less
                </>
              ) : (
                <>
                  <ChevronDown className="h-4 w-4 mr-1.5" />
                  View All ({messages.length} Messages)
                </>
              )}
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  );
};
