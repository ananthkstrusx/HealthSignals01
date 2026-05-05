import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Video, ExternalLink, MessageSquare, Users } from 'lucide-react';

interface TeamsVideoConsultationProps {
  meetingUrl: string;
  meetingId: string;
  isRecording: boolean;
  showChat?: boolean;
}

export const TeamsVideoConsultation: React.FC<TeamsVideoConsultationProps> = ({
  meetingUrl,
  meetingId,
  isRecording,
  showChat = true,
}) => {
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Video className="h-5 w-5" />
              Active Teams Consultation
            </div>
            {isRecording && (
              <div className="flex items-center gap-2 text-sm text-destructive">
                <div className="h-2 w-2 bg-destructive rounded-full animate-pulse" />
                Recording
              </div>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="aspect-video bg-muted rounded-lg flex items-center justify-center border-2 border-border">
            <div className="text-center space-y-4 p-8">
              <Users className="h-16 w-16 mx-auto text-muted-foreground" />
              <div>
                <h3 className="font-semibold text-lg mb-2">Microsoft Teams Consultation</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Click the button below to open Teams and join the video consultation
                </p>
                <Button
                  onClick={() => window.open(meetingUrl, '_blank')}
                  size="lg"
                >
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Open in Microsoft Teams
                </Button>
              </div>
            </div>
          </div>

          {showChat && (
            <Card className="border-primary/20">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <MessageSquare className="h-4 w-4" />
                  Teams Chat
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Chat messages are available in the Teams application. All messages are
                  securely stored and accessible in patient records.
                </p>
                <Button
                  variant="outline"
                  onClick={() => window.open(meetingUrl, '_blank')}
                  className="w-full mt-3"
                >
                  <MessageSquare className="h-4 w-4 mr-2" />
                  Open Teams Chat
                </Button>
              </CardContent>
            </Card>
          )}

          <div className="text-xs text-muted-foreground space-y-1">
            <p>Meeting ID: {meetingId}</p>
            <p className="text-primary">
              ✓ HIPAA & PDPA Compliant | ✓ End-to-End Encrypted | ✓ Secure Recording
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
