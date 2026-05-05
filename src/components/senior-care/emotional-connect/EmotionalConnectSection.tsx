import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Heart, Send, Inbox } from 'lucide-react';
import { EmotionalConnectRecorder } from './EmotionalConnectRecorder';
import { EmotionalConnectHistory } from './EmotionalConnectHistory';
import { useEmotionalConnectClips } from '@/hooks/useEmotionalConnectClips';
import { useLinkedFamilyMembers, LinkedFamilyMember } from '@/hooks/useLinkedFamilyMembers';

interface EmotionalConnectSectionProps {
  userType: 'senior' | 'family';
  recipientId?: string;
  recipientName?: string;
}

export const EmotionalConnectSection: React.FC<EmotionalConnectSectionProps> = ({
  userType,
  recipientId,
  recipientName
}) => {
  const [activeTab, setActiveTab] = useState('record');
  const { unviewedCount } = useEmotionalConnectClips();
  const { familyMembers } = useLinkedFamilyMembers();

  // For seniors, they need to select a family member
  // For family members, they send to the linked senior (recipientId)
  const recipients = userType === 'senior' 
    ? familyMembers.map(m => ({ id: m.familyMemberId, name: m.familyMemberName }))
    : recipientId ? [{ id: recipientId, name: recipientName || 'Your Loved One' }] : [];

  return (
    <Card className="overflow-hidden">
      <CardHeader className="pb-3 bg-gradient-to-r from-pink-50 to-rose-50 dark:from-pink-950/20 dark:to-rose-950/20">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Heart className="h-5 w-5 text-pink-500" />
          Emotional Connect
          {unviewedCount > 0 && (
            <Badge variant="destructive" className="ml-2">
              {unviewedCount} new
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="w-full rounded-none border-b bg-muted/30">
            <TabsTrigger value="record" className="flex-1 gap-2">
              <Send className="h-4 w-4" />
              Record & Send
            </TabsTrigger>
            <TabsTrigger value="inbox" className="flex-1 gap-2">
              <Inbox className="h-4 w-4" />
              Inbox
              {unviewedCount > 0 && (
                <Badge variant="secondary" className="ml-1 h-5 px-1.5 text-xs">
                  {unviewedCount}
                </Badge>
              )}
            </TabsTrigger>
          </TabsList>
          
          <div className="p-4">
            <TabsContent value="record" className="m-0">
              <EmotionalConnectRecorder
                userType={userType}
                recipients={recipients}
              />
            </TabsContent>
            
            <TabsContent value="inbox" className="m-0">
              <EmotionalConnectHistory />
            </TabsContent>
          </div>
        </Tabs>
      </CardContent>
    </Card>
  );
};
