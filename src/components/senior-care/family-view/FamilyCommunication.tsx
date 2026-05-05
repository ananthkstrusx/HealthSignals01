import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { MessageCircle, Video, Phone, Image, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useSeniorCareMessages } from '@/hooks/useSeniorCareMessages';
import { useCommunicationLogs } from '@/hooks/useCommunicationLogs';
import { useSeniorHealthUpdates } from '@/hooks/useSeniorHealthUpdates';
import { useAuth } from '@/contexts/AuthContext';
import { formatDistanceToNow } from 'date-fns';
import { Badge } from '@/components/ui/badge';

interface FamilyCommunicationProps {
  patientName: string;
  seniorId?: string;
}

export const FamilyCommunication: React.FC<FamilyCommunicationProps> = ({ patientName, seniorId }) => {
  const [message, setMessage] = useState('');
  const { user } = useAuth();
  const { messages, sendMessage, isSending } = useSeniorCareMessages(seniorId);
  const { startCommunication } = useCommunicationLogs(seniorId);
  const { healthUpdates } = useSeniorHealthUpdates(seniorId);

  const handleSendMessage = () => {
    if (!message.trim() || !seniorId) return;
    
    sendMessage({
      recipient_id: seniorId,
      recipient_type: 'senior',
      sender_type: 'family',
      message_type: 'general',
      content: message,
      priority: 'normal'
    });
    
    setMessage('');
  };

  const handleVideoCall = () => {
    if (!seniorId) return;
    startCommunication({
      communication_type: 'video_call',
      participant_ids: [seniorId],
      metadata: { initiated_from: 'family_view' }
    });
  };

  const handleVoiceCall = () => {
    if (!seniorId) return;
    startCommunication({
      communication_type: 'voice_call',
      participant_ids: [seniorId],
      metadata: { initiated_from: 'family_view' }
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
      {/* Quick Communication Actions */}
      <Card>
        <CardHeader className="pb-3 md:pb-4">
          <CardTitle className="text-base md:text-lg flex items-center gap-2">
            <Phone className="h-4 w-4 md:h-5 md:w-5" />
            Quick Connect
          </CardTitle>
          <CardDescription className="text-xs md:text-sm">
            Reach out instantly
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          <Button 
            className="w-full justify-start gap-2 text-sm" 
            size="lg"
            onClick={handleVideoCall}
          >
            <Video className="h-4 w-4" />
            Start Video Call
          </Button>
          <Button 
            variant="outline" 
            className="w-full justify-start gap-2 text-sm" 
            size="lg"
            onClick={handleVoiceCall}
          >
            <Phone className="h-4 w-4" />
            Voice Call
          </Button>
          <Button variant="outline" className="w-full justify-start gap-2 text-sm" size="lg">
            <MessageCircle className="h-4 w-4" />
            Send Message
          </Button>
          <Button variant="outline" className="w-full justify-start gap-2 text-sm" size="lg">
            <Image className="h-4 w-4" />
            Share Photo
          </Button>
        </CardContent>
      </Card>

      {/* Health Updates Section */}
      <Card>
        <CardHeader className="pb-3 md:pb-4">
          <CardTitle className="text-base md:text-lg flex items-center gap-2">
            <MessageCircle className="h-4 w-4 md:h-5 md:w-5" />
            Health Updates
          </CardTitle>
          <CardDescription className="text-xs md:text-sm">
            Recent health notifications
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {healthUpdates.slice(0, 3).map((update) => (
              <Card key={update.id} className={
                update.severity === 'critical' ? 'border-destructive' :
                update.severity === 'warning' ? 'border-yellow-500' :
                'border-border'
              }>
                <CardContent className="p-3">
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <h4 className="text-sm font-semibold">{update.title}</h4>
                    <Badge variant={
                      update.severity === 'critical' ? 'destructive' :
                      update.severity === 'warning' ? 'secondary' :
                      'outline'
                    } className="text-xs">
                      {update.severity}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{update.description}</p>
                  <span className="text-xs text-muted-foreground mt-1 block">
                    {formatDistanceToNow(new Date(update.created_at), { addSuffix: true })}
                  </span>
                </CardContent>
              </Card>
            ))}
            {healthUpdates.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-4">
                No recent health updates
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Message Thread */}
      <Card className="lg:col-span-2">
        <CardHeader className="pb-3 md:pb-4">
          <CardTitle className="text-base md:text-lg flex items-center gap-2">
            <MessageCircle className="h-4 w-4 md:h-5 md:w-5" />
            Care Team Messages
          </CardTitle>
          <CardDescription className="text-xs md:text-sm">
            Stay updated on daily care
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Messages */}
          <div className="space-y-3 max-h-64 md:max-h-80 overflow-y-auto">
            {messages.slice(0, 10).map((msg) => {
              const isSentByMe = msg.sender_id === user?.id;
              return (
                <div
                  key={msg.id}
                  className={`flex gap-3 ${isSentByMe ? 'flex-row-reverse' : ''}`}
                >
                  <Avatar className="h-8 w-8 md:h-10 md:w-10 flex-shrink-0">
                    <AvatarFallback className="text-xs md:text-sm">
                      {msg.sender_name?.split(' ').map(n => n[0]).join('') || 'U'}
                    </AvatarFallback>
                  </Avatar>
                  <div className={`flex-1 min-w-0 ${isSentByMe ? 'text-right' : ''}`}>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs md:text-sm font-medium">
                        {msg.sender_name || 'Unknown'}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        • {msg.sender_type}
                      </span>
                    </div>
                    <div
                      className={`p-3 rounded-lg text-sm md:text-base ${
                        isSentByMe
                          ? 'bg-primary text-primary-foreground ml-auto inline-block'
                          : 'bg-muted'
                      }`}
                    >
                      {msg.content}
                    </div>
                    <span className="text-xs text-muted-foreground mt-1 inline-block">
                      {formatDistanceToNow(new Date(msg.created_at), { addSuffix: true })}
                    </span>
                  </div>
                </div>
              );
            })}
            {messages.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-8">
                No messages yet. Start a conversation!
              </p>
            )}
          </div>

          {/* Message Input */}
          <div className="flex gap-2">
            <Textarea
              placeholder="Type your message..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="min-h-[60px] md:min-h-[80px] text-sm md:text-base resize-none"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSendMessage();
                }
              }}
            />
            <Button 
              onClick={handleSendMessage}
              size="icon"
              className="h-[60px] w-[60px] md:h-[80px] md:w-[80px] flex-shrink-0"
              disabled={isSending || !message.trim()}
            >
              <Send className="h-4 w-4 md:h-5 md:w-5" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
