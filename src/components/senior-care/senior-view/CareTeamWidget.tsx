import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Users, Phone, Video, MessageCircle, UserPlus } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useTeamsIntegration } from '@/hooks/useTeamsIntegration';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { useSeniorCareTeam } from '@/hooks/useSeniorCareTeam';
import { useSeniorCareMessages } from '@/hooks/useSeniorCareMessages';

export const CareTeamWidget: React.FC = () => {
  const { toast } = useToast();
  const { createTeamsMeeting, loading: teamsLoading } = useTeamsIntegration();
  const { careTeam, availableProviders, isLoading, addCareTeamMember } = useSeniorCareTeam();
  const { sendMessage } = useSeniorCareMessages();
  
  const [showVideoDialog, setShowVideoDialog] = useState(false);
  const [showAddMemberDialog, setShowAddMemberDialog] = useState(false);
  const [selectedMember, setSelectedMember] = useState<any>(null);
  const [selectedProviderId, setSelectedProviderId] = useState('');
  const [relationshipType, setRelationshipType] = useState<'physician' | 'nurse' | 'caregiver' | 'family' | 'therapist' | 'pharmacist'>('nurse');

  const handleVideoCall = async (member: any) => {
    setSelectedMember(member);
    setShowVideoDialog(true);
  };

  const startTeamsMeeting = async () => {
    if (!selectedMember) return;
    
    const startTime = new Date();
    const endTime = new Date(startTime.getTime() + 30 * 60000);

    const meeting = await createTeamsMeeting(
      `video-call-${Date.now()}`,
      `Video Call with ${selectedMember.provider_name}`,
      startTime.toISOString(),
      endTime.toISOString()
    );

    if (meeting?.joinUrl) {
      window.open(meeting.joinUrl, '_blank');
      toast({
        title: 'Teams Meeting Started',
        description: `Connecting you with ${selectedMember.provider_name}...`,
      });
      setShowVideoDialog(false);
    }
  };

  const handleChat = (member: any) => {
    sendMessage({
      recipient_id: member.care_provider_id,
      recipient_type: member.relationship_type as any,
      sender_type: 'senior',
      message_type: 'general',
      subject: 'New message',
      content: '',
      priority: 'normal'
    });
    toast({
      title: 'Message',
      description: `Opening chat with ${member.provider_name}...`,
    });
  };

  const handleCall = (member: any) => {
    if (member.phone_number) {
      window.location.href = `tel:${member.phone_number}`;
    }
  };

  const handleAddMember = () => {
    if (!selectedProviderId || !relationshipType) {
      toast({
        title: 'Error',
        description: 'Please select a provider and relationship type',
        variant: 'destructive'
      });
      return;
    }

    addCareTeamMember({
      care_provider_id: selectedProviderId,
      relationship_type: relationshipType,
      is_primary: false
    });
    
    setShowAddMemberDialog(false);
    setSelectedProviderId('');
    setRelationshipType('nurse');
  };

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  if (isLoading) {
    return (
      <Card className="border-border bg-card shadow-md">
        <CardContent className="p-6 text-center text-muted-foreground">
          Loading care team...
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card className="border-border bg-card shadow-md hover:shadow-lg transition-shadow">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-xl font-bold flex items-center gap-2 text-card-foreground">
              <Users className="h-6 w-6 text-primary" />
              Your Care Team
            </CardTitle>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setShowAddMemberDialog(true)}
              className="h-8 w-8 p-0"
            >
              <UserPlus className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {careTeam.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Users className="h-12 w-12 mx-auto mb-2 opacity-50" />
              <p className="text-sm">No care team members yet</p>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setShowAddMemberDialog(true)}
                className="mt-3"
              >
                <UserPlus className="h-4 w-4 mr-1.5" />
                Add Member
              </Button>
            </div>
          ) : (
            careTeam.map((member) => (
              <Card key={member.id} className="bg-muted/30 border-border hover:bg-muted/50 transition-colors">
                <CardContent className="p-3">
                  <div className="flex items-center gap-2.5">
                    <Avatar className="h-10 w-10 flex-shrink-0">
                      <AvatarFallback className="text-sm font-bold bg-primary text-primary-foreground">
                        {getInitials(member.provider_name)}
                      </AvatarFallback>
                    </Avatar>
                    
                    <div className="flex-grow min-w-0">
                      <h3 className="text-sm font-semibold text-card-foreground truncate">{member.provider_name}</h3>
                      <p className="text-xs text-muted-foreground truncate capitalize">{member.relationship_type}</p>
                      {member.availability_status === 'available' && (
                        <span className="text-xs text-success font-medium">● Available</span>
                      )}
                    </div>

                    <div className="flex gap-1 flex-shrink-0">
                      <Button 
                        size="sm" 
                        variant="ghost" 
                        className="h-8 w-8 p-0 hover:bg-accent"
                        onClick={() => handleCall(member)}
                        title="Voice Call"
                      >
                        <Phone className="h-3.5 w-3.5" />
                      </Button>
                      <Button 
                        size="sm" 
                        variant="ghost" 
                        className="h-8 w-8 p-0 hover:bg-accent hover:text-primary"
                        onClick={() => handleVideoCall(member)}
                        title="Video Call"
                      >
                        <Video className="h-3.5 w-3.5" />
                      </Button>
                      <Button 
                        size="sm" 
                        variant="ghost" 
                        className="h-8 w-8 p-0 hover:bg-accent"
                        onClick={() => handleChat(member)}
                        title="Send Message"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </CardContent>
      </Card>

      <Dialog open={showVideoDialog} onOpenChange={setShowVideoDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Start Teams Video Call</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Start a Microsoft Teams video call with {selectedMember?.provider_name}?
            </p>
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setShowVideoDialog(false)}>
                Cancel
              </Button>
              <Button onClick={startTeamsMeeting} disabled={teamsLoading}>
                {teamsLoading ? 'Starting...' : 'Start Call'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showAddMemberDialog} onOpenChange={setShowAddMemberDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Care Team Member</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Select Provider</Label>
              <Select value={selectedProviderId} onValueChange={setSelectedProviderId}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a provider" />
                </SelectTrigger>
                <SelectContent className="bg-popover z-50">
                  {availableProviders.length === 0 ? (
                    <SelectItem value="none" disabled>No providers available</SelectItem>
                  ) : (
                    availableProviders.map((provider: any) => (
                      <SelectItem key={provider.id} value={provider.id}>
                        {provider.name} - {provider.role} ({provider.email})
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Relationship Type</Label>
              <Select value={relationshipType} onValueChange={(v: any) => setRelationshipType(v)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="physician">Physician</SelectItem>
                  <SelectItem value="nurse">Nurse</SelectItem>
                  <SelectItem value="caregiver">Caregiver</SelectItem>
                  <SelectItem value="family">Family Member</SelectItem>
                  <SelectItem value="therapist">Therapist</SelectItem>
                  <SelectItem value="pharmacist">Pharmacist</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setShowAddMemberDialog(false)}>
                Cancel
              </Button>
              <Button onClick={handleAddMember}>
                Add Member
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};
