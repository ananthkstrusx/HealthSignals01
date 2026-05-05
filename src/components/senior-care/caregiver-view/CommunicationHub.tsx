import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Phone, Video, MessageSquare, Users, Link as LinkIcon } from 'lucide-react';
import { useTeamsIntegration } from '@/hooks/useTeamsIntegration';
import { useCommunicationLogs } from '@/hooks/useCommunicationLogs';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { CallHistoryList } from './CallHistoryList';

interface CommunicationHubProps {
  patientId: string | null;
  seniorName?: string;
}

export const CommunicationHub: React.FC<CommunicationHubProps> = ({ patientId, seniorName }) => {
  const { toast } = useToast();
  const { user } = useAuth();
  const { createTeamsMeeting, loading: teamsLoading, isConnected, checkConnection, connectTeamsAccount } = useTeamsIntegration();
  const { startCommunication, isStarting } = useCommunicationLogs(patientId || undefined);
  const [showHistory, setShowHistory] = useState(false);

  // Check Teams connection on mount
  useEffect(() => {
    if (user?.id) {
      checkConnection(user.id);
    }
  }, [user?.id, checkConnection]);

  const handleTeamsCall = async (type: 'voice' | 'video') => {
    if (!patientId) {
      toast({
        title: 'No Patient Selected',
        description: 'Please select a patient first',
        variant: 'destructive',
      });
      return;
    }

    try {
      const appointmentId = `temp-${Date.now()}`;
      const subject = `${type === 'video' ? 'Video' : 'Audio'} Call with ${seniorName || 'Patient'}`;
      const now = new Date();
      const endTime = new Date(now.getTime() + 3600000); // 1 hour

      const result = await createTeamsMeeting(
        appointmentId,
        subject,
        now.toISOString(),
        endTime.toISOString()
      );

      if (result?.joinUrl) {
        // Log the communication
        startCommunication({
          communication_type: type === 'video' ? 'video_call' : 'voice_call',
          participant_ids: [patientId],
          metadata: { teams_join_url: result.joinUrl }
        });

        // Open Teams meeting
        window.open(result.joinUrl, '_blank');
      }
    } catch (error) {
      console.error('Error starting Teams call:', error);
    }
  };

  const handleChat = () => {
    if (!patientId) {
      toast({
        title: 'No Patient Selected',
        description: 'Please select a patient first',
        variant: 'destructive',
      });
      return;
    }

    startCommunication({
      communication_type: 'message',
      participant_ids: [patientId],
    });

    toast({
      title: 'Chat Started',
      description: 'Opening chat with patient and family members',
    });
  };

  return (
    <div className="space-y-4">
      <Card className="border-2">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-primary" />
            <span>Communication</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Patient Info */}
            {patientId && seniorName && (
              <div className="p-3 rounded-lg bg-muted/50 border">
                <div className="flex items-center gap-2 mb-1">
                  <Users className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium">{seniorName}</span>
                </div>
                <p className="text-xs text-muted-foreground">Patient & Family Members</p>
              </div>
            )}

            {/* Teams Connection Status */}
            {!isConnected && (
              <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800">
                <p className="text-sm text-amber-800 dark:text-amber-200 mb-2">
                  Microsoft Teams not connected
                </p>
                <Button
                  size="sm"
                  variant="default"
                  className="w-full"
                  onClick={connectTeamsAccount}
                >
                  <LinkIcon className="h-4 w-4 mr-2" />
                  Connect Microsoft Teams
                </Button>
              </div>
            )}

            {/* Communication Actions */}
            <div className="grid grid-cols-3 gap-2">
              <Button
                size="sm"
                variant="outline"
                className="h-16 flex-col gap-1"
                onClick={() => handleTeamsCall('voice')}
                disabled={!patientId || !isConnected || teamsLoading || isStarting}
                title={!isConnected ? "Connect Teams first" : "Teams Audio Call"}
              >
                <Phone className="h-5 w-5" />
                <span className="text-xs">Audio</span>
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="h-16 flex-col gap-1"
                onClick={() => handleTeamsCall('video')}
                disabled={!patientId || !isConnected || teamsLoading || isStarting}
                title={!isConnected ? "Connect Teams first" : "Teams Video Call"}
              >
                <Video className="h-5 w-5" />
                <span className="text-xs">Video</span>
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="h-16 flex-col gap-1"
                onClick={handleChat}
                disabled={!patientId || isStarting}
                title="Chat Message"
              >
                <MessageSquare className="h-5 w-5" />
                <span className="text-xs">Chat</span>
              </Button>
            </div>

            {/* View History Toggle */}
            <Button
              variant="ghost"
              size="sm"
              className="w-full"
              onClick={() => setShowHistory(!showHistory)}
            >
              {showHistory ? 'Hide' : 'View'} Call History
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Call History */}
      {showHistory && patientId && (
        <CallHistoryList seniorId={patientId} />
      )}
    </div>
  );
};
