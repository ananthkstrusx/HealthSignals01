import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Shield, UserX, AlertCircle, CheckCircle, Clock, Database, History, UserCheck } from 'lucide-react';
import { usePatientMedicalTeamConsents } from '@/hooks/usePatientMedicalTeamConsents';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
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

interface PatientConsentManagementProps {
  title?: string;
  description?: string;
  patientLabel?: string;
}

type ConsentPanel = 'active' | 'history';

export const PatientConsentManagement: React.FC<PatientConsentManagementProps> = ({
  title = 'Senior Consent Management',
  description = 'View all physicians with access to senior health data and manage their permissions',
  patientLabel = 'Patient'
}) => {
  const { consents, loading, revokeConsent, refetch } = usePatientMedicalTeamConsents();
  const { toast } = useToast();
  const [profiles, setProfiles] = useState<Record<string, any>>({});
  const [loadingProfiles, setLoadingProfiles] = useState(true);
  const [revokeDialogOpen, setRevokeDialogOpen] = useState(false);
  const [selectedConsent, setSelectedConsent] = useState<string | null>(null);
  const [activePanel, setActivePanel] = useState<ConsentPanel>('active');

  // Fetch physician profiles
  React.useEffect(() => {
    const fetchProfiles = async () => {
      if (consents.length === 0) {
        setLoadingProfiles(false);
        return;
      }

      const physicianIds = [...new Set(consents.map(c => c.medical_team_member_id))];
      
      try {
        const { data: profilesData, error: profilesError } = await supabase
          .from('profiles')
          .select('id, first_name, last_name, contact_email')
          .in('id', physicianIds);

        if (profilesError) throw profilesError;

        const { data: rolesData } = await supabase
          .from('user_roles')
          .select('user_id, role')
          .in('user_id', physicianIds);

        const rolesMap = new Map((rolesData || []).map(r => [r.user_id, r.role]));

        const profileMap = (profilesData || []).reduce((acc, profile) => {
          acc[profile.id] = {
            ...profile,
            role: rolesMap.get(profile.id) || 'unknown'
          };
          return acc;
        }, {} as Record<string, any>);

        setProfiles(profileMap);
      } catch (error) {
        console.error('Error fetching physician profiles:', error);
      } finally {
        setLoadingProfiles(false);
      }
    };

    fetchProfiles();
  }, [consents]);

  const handleRevokeClick = (consentId: string) => {
    setSelectedConsent(consentId);
    setRevokeDialogOpen(true);
  };

  const handleRevokeConfirm = async () => {
    if (!selectedConsent) return;

    const consent = consents.find(c => c.id === selectedConsent);
    if (!consent) return;

    try {
      await revokeConsent(consent.medical_team_member_id);
      toast({
        title: 'Consent Revoked',
        description: 'Physician access has been successfully revoked.',
      });
      await refetch();
    } catch (error) {
      console.error('Error revoking consent:', error);
    } finally {
      setRevokeDialogOpen(false);
      setSelectedConsent(null);
    }
  };

  const getConsentStatusBadge = (consent: any) => {
    if (!consent.consent_granted) {
      return <Badge variant="destructive"><UserX className="h-3 w-3 mr-1" />Revoked</Badge>;
    }
    if (consent.expires_at && new Date(consent.expires_at) < new Date()) {
      return <Badge variant="secondary"><Clock className="h-3 w-3 mr-1" />Expired</Badge>;
    }
    return <Badge variant="default" className="bg-green-600"><CheckCircle className="h-3 w-3 mr-1" />Active</Badge>;
  };

  const getConsentTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      'full_access': 'Full Access',
      'limited_access': 'Limited Access',
      'emergency_only': 'Emergency Only'
    };
    return labels[type] || type;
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

  const activeConsents = consents.filter(c => 
    c.consent_granted && 
    (!c.expires_at || new Date(c.expires_at) > new Date())
  );

  const sortedConsents = [...consents].sort((a, b) => {
    const dateA = new Date(a.revoked_date || a.consent_date || a.created_at);
    const dateB = new Date(b.revoked_date || b.consent_date || b.created_at);
    return dateB.getTime() - dateA.getTime();
  });

  const renderActiveConsents = () => (
    <>
      {consents.length === 0 ? (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            No consent records found. You haven't granted access to any physicians yet.
          </AlertDescription>
        </Alert>
      ) : (
        <>
          {activeConsents.length === 0 ? (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                No active consents. All physician access has been revoked or expired.
              </AlertDescription>
            </Alert>
          ) : (
            <div className="space-y-3">
              {activeConsents.map(consent => {
                const physician = profiles[consent.medical_team_member_id];
                return (
                  <Card key={consent.id} className="border-green-200 bg-green-50/50 dark:bg-green-950/20 dark:border-green-800">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 space-y-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="font-semibold">
                              {physician ? `${physician.first_name} ${physician.last_name}` : 'Loading...'}
                            </h4>
                            {getConsentStatusBadge(consent)}
                          </div>
                          
                          {physician?.contact_email && (
                            <p className="text-sm text-muted-foreground">{physician.contact_email}</p>
                          )}
                          
                          <div className="flex flex-wrap gap-2">
                            <Badge variant="outline" className="text-xs">
                              {getConsentTypeLabel(consent.consent_type)}
                            </Badge>
                            {consent.expires_at && (
                              <Badge variant="outline" className="text-xs">
                                <Clock className="h-3 w-3 mr-1" />
                                Expires: {new Date(consent.expires_at).toLocaleDateString()}
                              </Badge>
                            )}
                          </div>

                          <div className="pt-2">
                            <p className="text-xs font-semibold text-muted-foreground mb-1 flex items-center gap-1">
                              <Database className="h-3 w-3" />
                              Data Categories Accessible:
                            </p>
                            <div className="flex flex-wrap gap-1">
                              {consent.data_categories?.map((category: string) => (
                                <Badge key={category} variant="secondary" className="text-xs">
                                  {category.replace(/_/g, ' ')}
                                </Badge>
                              ))}
                            </div>
                          </div>

                          {consent.notes && (
                            <p className="text-xs text-muted-foreground italic">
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
        </>
      )}
    </>
  );

  const renderConsentHistory = () => (
    <>
      {consents.length === 0 ? (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            No consent history available. You haven't granted access to any physicians yet.
          </AlertDescription>
        </Alert>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center gap-2 mb-4">
            <History className="h-5 w-5 text-primary" />
            <h3 className="font-semibold text-lg">Consent History Timeline</h3>
          </div>
          
          <div className="relative space-y-4 pl-6 border-l-2 border-primary/30">
            {sortedConsents.map((consent, index) => {
              const physician = profiles[consent.medical_team_member_id];
              const isRevoked = consent.revoked_date;
              const mainDate = isRevoked ? consent.revoked_date : consent.consent_date;
              
              return (
                <div key={`${consent.id}-${index}`} className="relative pb-4">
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
                    <CardContent className="p-4">
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2 flex-wrap">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1 flex-wrap">
                              {isRevoked ? (
                                <Badge variant="destructive" className="text-xs">
                                  <UserX className="h-3 w-3 mr-1" />
                                  Consent Revoked
                                </Badge>
                              ) : (
                                <Badge variant="default" className="bg-green-600 text-xs">
                                  <UserCheck className="h-3 w-3 mr-1" />
                                  Consent Granted
                                </Badge>
                              )}
                            </div>
                            
                            <h4 className="font-semibold text-sm">
                              {physician ? `${physician.first_name} ${physician.last_name}` : 'Loading...'}
                            </h4>
                            
                            {physician?.contact_email && (
                              <p className="text-xs text-muted-foreground">{physician.contact_email}</p>
                            )}
                          </div>

                          <div className="text-right">
                            <div className="flex items-center gap-1 text-xs text-muted-foreground">
                              <Clock className="h-3 w-3" />
                              {mainDate && new Date(mainDate).toLocaleDateString()}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {mainDate && new Date(mainDate).toLocaleTimeString()}
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2 mt-2">
                          <Badge variant="outline" className="text-xs">
                            {getConsentTypeLabel(consent.consent_type)}
                          </Badge>
                          {consent.expires_at && !isRevoked && (
                            <Badge variant="outline" className="text-xs">
                              <Clock className="h-3 w-3 mr-1" />
                              Expires: {new Date(consent.expires_at).toLocaleDateString()}
                            </Badge>
                          )}
                        </div>

                        {!isRevoked && (
                          <div className="mt-2 pt-2 border-t">
                            <p className="text-xs font-semibold text-muted-foreground mb-1 flex items-center gap-1">
                              <Database className="h-3 w-3" />
                              Data Categories:
                            </p>
                            <div className="flex flex-wrap gap-1">
                              {consent.data_categories?.map((category: string) => (
                                <Badge key={category} variant="secondary" className="text-xs">
                                  {category.replace(/_/g, ' ')}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}

                        {consent.notes && (
                          <div className="mt-2 p-2 bg-background/50 rounded border">
                            <p className="text-xs font-semibold text-muted-foreground mb-1">Reason/Notes:</p>
                            <p className="text-xs text-foreground italic">
                              {consent.notes}
                            </p>
                          </div>
                        )}

                        {isRevoked && consent.consent_date && (
                          <div className="mt-2 text-xs text-muted-foreground">
                            Originally granted: {new Date(consent.consent_date).toLocaleDateString()}
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </>
  );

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
          {/* Panel Navigation Buttons */}
          <div className="flex gap-2">
            <Button
              variant={activePanel === 'active' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setActivePanel('active')}
              className="gap-2"
            >
              <CheckCircle className="h-4 w-4" />
              Active Consents
            </Button>
            <Button
              variant={activePanel === 'history' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setActivePanel('history')}
              className="gap-2"
            >
              <History className="h-4 w-4" />
              Consent History
            </Button>
          </div>

          {/* Panel Content */}
          <div className="mt-4">
            {activePanel === 'active' ? renderActiveConsents() : renderConsentHistory()}
          </div>
        </CardContent>
      </Card>

      <AlertDialog open={revokeDialogOpen} onOpenChange={setRevokeDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Revoke Physician Access?</AlertDialogTitle>
            <AlertDialogDescription>
              This will immediately revoke this physician's access to your health data. 
              They will no longer be able to view your medical records or make updates.
              This action can be reversed by granting new consent.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleRevokeConfirm} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Revoke Access
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};
