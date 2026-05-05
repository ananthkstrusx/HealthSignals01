import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Shield, UserPlus, UserX, AlertCircle, CheckCircle, Clock, 
  Database, History, UserCheck, Users, Stethoscope, Heart 
} from 'lucide-react';
import { useUniversalConsent, ConsentGrant, EligibleUser } from '@/hooks/useUniversalConsent';
import { ConsentGrantDialog } from './ConsentGrantDialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { supabase } from '@/integrations/supabase/client';
import { formatDistanceToNow } from 'date-fns';

interface UniversalConsentManagementProps {
  aiServiceKey?: string;
  aiServiceName?: string;
  title?: string;
  description?: string;
  showGrantButton?: boolean;
}

type ConsentPanel = 'active' | 'grant' | 'history';

export const UniversalConsentManagement: React.FC<UniversalConsentManagementProps> = ({
  aiServiceKey,
  aiServiceName,
  title = 'Data Access Consent',
  description = 'Manage who can access your health data from this service',
  showGrantButton = true,
}) => {
  const { 
    consents, 
    eligibleUsers, 
    loading, 
    loadingUsers, 
    revokeConsent, 
    getActiveConsents,
    aiServices,
  } = useUniversalConsent(aiServiceKey);
  
  const [activePanel, setActivePanel] = useState<ConsentPanel>('active');
  const [showGrantDialog, setShowGrantDialog] = useState(false);
  const [revokeDialogOpen, setRevokeDialogOpen] = useState(false);
  const [selectedConsentId, setSelectedConsentId] = useState<string | null>(null);
  const [profiles, setProfiles] = useState<Record<string, any>>({});
  const [loadingProfiles, setLoadingProfiles] = useState(true);

  // Fetch profiles for consent grantees
  React.useEffect(() => {
    const fetchProfiles = async () => {
      if (consents.length === 0) {
        setLoadingProfiles(false);
        return;
      }

      const granteeIds = [...new Set(consents.map(c => c.medical_team_member_id))];
      
      try {
        const { data: profilesData } = await supabase
          .from('profiles')
          .select('id, first_name, last_name, contact_email')
          .in('id', granteeIds);

        const profileMap = (profilesData || []).reduce((acc, profile) => {
          acc[profile.id] = profile;
          return acc;
        }, {} as Record<string, any>);

        setProfiles(profileMap);
      } catch (error) {
        console.error('Error fetching profiles:', error);
      } finally {
        setLoadingProfiles(false);
      }
    };

    fetchProfiles();
  }, [consents]);

  const handleRevokeClick = (consentId: string) => {
    setSelectedConsentId(consentId);
    setRevokeDialogOpen(true);
  };

  const handleRevokeConfirm = async () => {
    if (!selectedConsentId) return;
    
    try {
      await revokeConsent(selectedConsentId);
    } catch (error) {
      console.error('Error revoking consent:', error);
    } finally {
      setRevokeDialogOpen(false);
      setSelectedConsentId(null);
    }
  };

  const getRoleIcon = (role?: string) => {
    switch (role) {
      case 'physician': return <Stethoscope className="h-4 w-4" />;
      case 'nurse': return <UserCheck className="h-4 w-4" />;
      case 'family_member': return <Heart className="h-4 w-4" />;
      default: return <Users className="h-4 w-4" />;
    }
  };

  const getRoleBadgeVariant = (role?: string) => {
    switch (role) {
      case 'physician': return 'default';
      case 'nurse': return 'secondary';
      case 'family_member': return 'outline';
      default: return 'secondary';
    }
  };

  const getConsentStatusBadge = (consent: ConsentGrant) => {
    if (!consent.consent_granted) {
      return <Badge variant="destructive"><UserX className="h-3 w-3 mr-1" />Revoked</Badge>;
    }
    if (consent.expires_at && new Date(consent.expires_at) < new Date()) {
      return <Badge variant="secondary"><Clock className="h-3 w-3 mr-1" />Expired</Badge>;
    }
    return <Badge variant="default" className="bg-green-600"><CheckCircle className="h-3 w-3 mr-1" />Active</Badge>;
  };

  const getServiceName = (serviceKey?: string) => {
    if (!serviceKey) return 'All AI Services';
    const service = aiServices.find(s => s.page_key === serviceKey);
    return service?.page_name || serviceKey;
  };

  if (loading || loadingProfiles) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            {title}
          </CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const activeConsents = getActiveConsents(aiServiceKey);

  const renderActiveConsents = () => (
    <div className="space-y-4">
      {showGrantButton && (
        <Button 
          onClick={() => setShowGrantDialog(true)}
          className="w-full sm:w-auto gap-2"
        >
          <UserPlus className="h-4 w-4" />
          Grant New Consent
        </Button>
      )}

      {activeConsents.length === 0 ? (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            No active consents. Grant access to physicians, nurses, or family members to allow them to view your {aiServiceName || 'health'} data.
          </AlertDescription>
        </Alert>
      ) : (
        <div className="space-y-3">
          {activeConsents.map(consent => {
            const profile = profiles[consent.medical_team_member_id];
            return (
              <Card key={consent.id} className="border-green-200 bg-green-50/50 dark:bg-green-950/20 dark:border-green-800">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 space-y-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-semibold">
                          {profile ? `${profile.first_name} ${profile.last_name}` : 'Loading...'}
                        </h4>
                        {getConsentStatusBadge(consent)}
                        <Badge variant={getRoleBadgeVariant(consent.grantee_role)} className="gap-1">
                          {getRoleIcon(consent.grantee_role)}
                          {consent.grantee_role?.replace('_', ' ') || 'Unknown'}
                        </Badge>
                      </div>
                      
                      {profile?.contact_email && (
                        <p className="text-sm text-muted-foreground">{profile.contact_email}</p>
                      )}
                      
                      <div className="flex flex-wrap gap-2">
                        <Badge variant="outline" className="text-xs">
                          {consent.consent_type?.replace('_', ' ') || 'Full Access'}
                        </Badge>
                        <Badge variant="outline" className="text-xs">
                          <Database className="h-3 w-3 mr-1" />
                          {getServiceName(consent.ai_service_key)}
                        </Badge>
                        {consent.expires_at && (
                          <Badge variant="outline" className="text-xs">
                            <Clock className="h-3 w-3 mr-1" />
                            Expires: {new Date(consent.expires_at).toLocaleDateString()}
                          </Badge>
                        )}
                      </div>

                      {consent.data_categories && consent.data_categories.length > 0 && (
                        <div className="pt-2">
                          <p className="text-xs font-semibold text-muted-foreground mb-1">
                            Data Categories:
                          </p>
                          <div className="flex flex-wrap gap-1">
                            {consent.data_categories.map((category: string) => (
                              <Badge key={category} variant="secondary" className="text-xs">
                                {category.replace(/_/g, ' ')}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}

                      {consent.notes && (
                        <p className="text-xs text-muted-foreground italic pt-1">
                          Note: {consent.notes}
                        </p>
                      )}
                    </div>

                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleRevokeClick(consent.id)}
                    >
                      <UserX className="h-4 w-4 mr-1" />
                      Revoke
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );

  const renderConsentHistory = () => {
    const sortedConsents = [...consents].sort((a, b) => {
      const dateA = new Date(a.revoked_date || a.consent_date || a.created_at);
      const dateB = new Date(b.revoked_date || b.consent_date || b.created_at);
      return dateB.getTime() - dateA.getTime();
    });

    return (
      <div className="space-y-4">
        {consents.length === 0 ? (
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              No consent history available.
            </AlertDescription>
          </Alert>
        ) : (
          <div className="relative space-y-4 pl-6 border-l-2 border-primary/30">
            {sortedConsents.map((consent, index) => {
              const profile = profiles[consent.medical_team_member_id];
              const isRevoked = !!consent.revoked_date;
              const mainDate = isRevoked ? consent.revoked_date : consent.consent_date;
              
              return (
                <div key={`${consent.id}-${index}`} className="relative pb-2">
                  <div className={`absolute -left-[1.6rem] w-6 h-6 rounded-full border-4 border-background flex items-center justify-center ${
                    isRevoked ? 'bg-destructive' : 'bg-green-600'
                  }`}>
                    {isRevoked ? (
                      <UserX className="h-3 w-3 text-white" />
                    ) : (
                      <UserCheck className="h-3 w-3 text-white" />
                    )}
                  </div>

                  <Card className={`${isRevoked ? 'border-red-200 bg-red-50/30 dark:bg-red-950/20' : 'border-green-200 bg-green-50/30 dark:bg-green-950/20'}`}>
                    <CardContent className="p-3">
                      <div className="flex items-start justify-between gap-2 flex-wrap">
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <Badge variant={isRevoked ? 'destructive' : 'default'} className={!isRevoked ? 'bg-green-600' : ''}>
                              {isRevoked ? 'Revoked' : 'Granted'}
                            </Badge>
                            <Badge variant={getRoleBadgeVariant(consent.grantee_role)} className="gap-1 text-xs">
                              {getRoleIcon(consent.grantee_role)}
                              {consent.grantee_role?.replace('_', ' ')}
                            </Badge>
                          </div>
                          
                          <h4 className="font-semibold text-sm">
                            {profile ? `${profile.first_name} ${profile.last_name}` : 'Loading...'}
                          </h4>

                          <div className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Clock className="h-3 w-3" />
                            {mainDate && formatDistanceToNow(new Date(mainDate), { addSuffix: true })}
                          </div>

                          <Badge variant="outline" className="text-xs">
                            {getServiceName(consent.ai_service_key)}
                          </Badge>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            {title}
          </CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Panel Navigation */}
          <div className="flex gap-2 flex-wrap">
            <Button
              variant={activePanel === 'active' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setActivePanel('active')}
              className="gap-2"
            >
              <CheckCircle className="h-4 w-4" />
              Active Consents
              {activeConsents.length > 0 && (
                <Badge variant="secondary" className="ml-1">{activeConsents.length}</Badge>
              )}
            </Button>
            <Button
              variant={activePanel === 'history' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setActivePanel('history')}
              className="gap-2"
            >
              <History className="h-4 w-4" />
              History
            </Button>
          </div>

          {/* Panel Content */}
          <div className="mt-4">
            {activePanel === 'active' && renderActiveConsents()}
            {activePanel === 'history' && renderConsentHistory()}
          </div>
        </CardContent>
      </Card>

      {/* Grant Consent Dialog */}
      <ConsentGrantDialog
        open={showGrantDialog}
        onOpenChange={setShowGrantDialog}
        aiServiceKey={aiServiceKey}
        aiServiceName={aiServiceName}
        eligibleUsers={eligibleUsers}
        loadingUsers={loadingUsers}
      />

      {/* Revoke Confirmation Dialog */}
      <AlertDialog open={revokeDialogOpen} onOpenChange={setRevokeDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Revoke Access?</AlertDialogTitle>
            <AlertDialogDescription>
              This will immediately revoke this person's access to your {aiServiceName || 'health'} data. 
              They will no longer be able to view your records from this service.
              This action can be reversed by granting new consent.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleRevokeConfirm} 
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Revoke Access
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};
