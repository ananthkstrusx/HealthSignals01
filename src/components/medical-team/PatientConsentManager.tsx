import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Shield, UserCheck, UserX, Info, Calendar, Lock } from 'lucide-react';
import { MedicalTeamMember } from '@/hooks/useMedicalTeams';
import { usePatientMedicalTeamConsents } from '@/hooks/usePatientMedicalTeamConsents';
import { ConsentDetailsDialog } from './ConsentDetailsDialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { MobileInfoCard } from '@/components/medical-services/MedicalServiceMobileLayout';

interface PatientConsentManagerProps {
  teamMembers: MedicalTeamMember[];
}

export const PatientConsentManager: React.FC<PatientConsentManagerProps> = ({ teamMembers }) => {
  const { consents, loading, grantConsent, revokeConsent, hasConsent, getConsentDetails } = usePatientMedicalTeamConsents();
  const [selectedMember, setSelectedMember] = useState<MedicalTeamMember | null>(null);
  const [showConsentDialog, setShowConsentDialog] = useState(false);

  const handleConsentToggle = async (member: MedicalTeamMember, granted: boolean) => {
    if (granted) {
      setSelectedMember(member);
      setShowConsentDialog(true);
    } else {
      await revokeConsent(member.id);
    }
  };

  const handleConsentSubmit = async (consentData: any) => {
    if (selectedMember) {
      await grantConsent({
        medical_team_member_id: selectedMember.id,
        consent_granted: true,
        ...consentData,
      });
      setShowConsentDialog(false);
      setSelectedMember(null);
    }
  };

  if (loading && teamMembers.length === 0) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center">Loading consent settings...</div>
        </CardContent>
      </Card>
    );
  }

  if (teamMembers.length === 0) {
    return (
      <MobileInfoCard
        title="No Team Members Available"
        description="Your medical team hasn't been set up yet. Contact your healthcare provider to add medical team members."
        icon={Info}
        variant="default"
      />
    );
  }

  const grantedCount = teamMembers.filter(member => hasConsent(member.id)).length;

  return (
    <div className="space-y-6">
      <Card className="border-united-blue-light bg-gradient-to-br from-united-blue-muted/20 to-background">
        <CardHeader className="bg-united-navy/5 border-b border-united-blue-light/30">
          <div className="flex items-center gap-3">
            <Shield className="h-6 w-6 text-united-gold" />
            <div>
              <CardTitle className="text-united-navy">Data Sharing Consent Management</CardTitle>
              <CardDescription>Control which medical team members can access your health information. You can grant or revoke access at any time.</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-4">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <UserCheck className="h-5 w-5 text-united-gold" />
              <span className="text-sm font-medium text-united-navy">{grantedCount} Granted</span>
            </div>
            <div className="flex items-center gap-2">
              <UserX className="h-5 w-5 text-muted-foreground" />
              <span className="text-sm font-medium">{teamMembers.length - grantedCount} Pending</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {teamMembers.map((member) => {
          const isGranted = hasConsent(member.id);
          const consentDetails = getConsentDetails(member.id);
          
          return (
            <Card key={member.id} className="hover:shadow-md transition-all border-united-blue-light hover:border-united-gold bg-gradient-to-br from-background to-united-blue-muted/10">
              <CardHeader className="pb-3 bg-united-blue-muted/10 border-b border-united-blue-light/30">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <Avatar className="h-12 w-12 flex-shrink-0 border-2 border-united-blue-light">
                      <AvatarImage src={member.image_url} alt={member.name} />
                      <AvatarFallback className="bg-united-navy text-white">{member.name.split(' ').map(n => n[0]).join('')}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <CardTitle className="text-base truncate text-united-navy">{member.name}</CardTitle>
                      <CardDescription className="text-sm">
                        {member.role} • {member.specialty}
                      </CardDescription>
                    </div>
                  </div>
                  <Switch
                    checked={isGranted}
                    onCheckedChange={(checked) => handleConsentToggle(member, checked)}
                    disabled={loading}
                  />
                </div>
              </CardHeader>
              <CardContent className="space-y-3 pt-3">
                <div className="flex items-center gap-2 text-sm">
                  <Badge className={isGranted ? 'bg-united-gold text-white' : 'bg-muted text-muted-foreground'}>
                    {isGranted ? (
                      <>
                        <UserCheck className="h-3 w-3 mr-1" />
                        Access Granted
                      </>
                    ) : (
                      <>
                        <UserX className="h-3 w-3 mr-1" />
                        No Access
                      </>
                    )}
                  </Badge>
                  {consentDetails?.consent_type && (
                    <Badge variant="outline" className="text-xs">
                      <Lock className="h-3 w-3 mr-1" />
                      {consentDetails.consent_type.replace('_', ' ')}
                    </Badge>
                  )}
                </div>

                {isGranted && consentDetails && (
                  <div className="space-y-2 pt-2 border-t text-xs text-muted-foreground">
                    {consentDetails.consent_date && (
                      <div className="flex items-center gap-2">
                        <Calendar className="h-3 w-3" />
                        <span>Granted: {new Date(consentDetails.consent_date).toLocaleDateString()}</span>
                      </div>
                    )}
                    {consentDetails.expires_at && (
                      <div className="flex items-center gap-2">
                        <Calendar className="h-3 w-3" />
                        <span>Expires: {new Date(consentDetails.expires_at).toLocaleDateString()}</span>
                      </div>
                    )}
                    {consentDetails.data_categories && consentDetails.data_categories.length > 0 && (
                      <div className="text-xs">
                        <span className="font-medium">Access to:</span> {consentDetails.data_categories.join(', ')}
                      </div>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2 pt-2 text-xs text-muted-foreground">
                  {member.email && (
                    <div className="truncate">
                      <span className="font-medium">Email:</span> {member.email}
                    </div>
                  )}
                  {member.phone && (
                    <div className="truncate">
                      <span className="font-medium">Phone:</span> {member.phone}
                    </div>
                  )}
                  {member.city && member.state && (
                    <div className="col-span-2 truncate">
                      <span className="font-medium">Location:</span> {member.city}, {member.state}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <ConsentDetailsDialog
        open={showConsentDialog}
        onOpenChange={setShowConsentDialog}
        teamMember={selectedMember}
        onSubmit={handleConsentSubmit}
      />
    </div>
  );
};
