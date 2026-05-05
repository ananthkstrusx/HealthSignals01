/**
 * AcuVital Consent Manager
 * 
 * Patient-facing component for managing data access consents.
 * Allows patients to grant, modify, and revoke access to their health data.
 */

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Shield, 
  UserCheck, 
  UserX, 
  Clock, 
  AlertTriangle,
  Plus,
  History
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { AcuVitalConsentEnforcement, AcuVitalConsent } from '@/services/acuvital/consentEnforcement';
import { VITAL_CATEGORIES, getRoleDisplayName } from '@/services/acuvital/rbacPermissions';
import { AcuVitalConsentGrantDialog } from './AcuVitalConsentGrantDialog';
import { AcuVitalPatientAuditTrail } from './AcuVitalPatientAuditTrail';
import { toast } from 'sonner';
import { formatDistanceToNow } from 'date-fns';

interface AcuVitalConsentManagerProps {
  patientId: string;
  showGrantButton?: boolean;
  showAuditTrail?: boolean;
}

export function AcuVitalConsentManager({ 
  patientId, 
  showGrantButton = true,
  showAuditTrail = true 
}: AcuVitalConsentManagerProps) {
  const { user } = useAuth();
  const [consents, setConsents] = useState<AcuVitalConsent[]>([]);
  const [loading, setLoading] = useState(true);
  const [grantDialogOpen, setGrantDialogOpen] = useState(false);

  useEffect(() => {
    fetchConsents();
  }, [patientId]);

  const fetchConsents = async () => {
    setLoading(true);
    const data = await AcuVitalConsentEnforcement.getPatientConsents(patientId);
    setConsents(data);
    setLoading(false);
  };

  const handleRevoke = async (consent: AcuVitalConsent) => {
    const result = await AcuVitalConsentEnforcement.revokeConsent(
      consent.id,
      patientId,
      'patient_revoked'
    );

    if (result.success) {
      toast.success('Access revoked', {
        description: `${getRoleDisplayName(consent.grantee_role as any)} access has been revoked immediately.`,
      });
      fetchConsents();
    } else {
      toast.error('Failed to revoke', {
        description: result.error,
      });
    }
  };

  const activeConsents = consents.filter(c => c.is_active);
  const expiredConsents = consents.filter(c => !c.is_active);

  return (
    <Card className="border-united-gold/30">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Shield className="h-6 w-6 text-united-gold" />
            <div>
              <CardTitle className="text-lg">Consent Management</CardTitle>
              <CardDescription>
                Control who can access your health data
              </CardDescription>
            </div>
          </div>
          {showGrantButton && (
            <Button onClick={() => setGrantDialogOpen(true)} size="sm">
              <Plus className="h-4 w-4 mr-1" />
              Grant Access
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="active">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="active" className="flex items-center gap-1">
              <UserCheck className="h-4 w-4" />
              Active ({activeConsents.length})
            </TabsTrigger>
            <TabsTrigger value="history" className="flex items-center gap-1">
              <History className="h-4 w-4" />
              History
            </TabsTrigger>
            {showAuditTrail && (
              <TabsTrigger value="audit" className="flex items-center gap-1">
                <Clock className="h-4 w-4" />
                Audit Trail
              </TabsTrigger>
            )}
          </TabsList>

          <TabsContent value="active" className="mt-4 space-y-3">
            {loading ? (
              <div className="text-center py-8 text-muted-foreground">
                Loading consents...
              </div>
            ) : activeConsents.length === 0 ? (
              <div className="text-center py-8">
                <UserX className="h-12 w-12 mx-auto text-muted-foreground mb-2" />
                <p className="text-muted-foreground">No active consents</p>
                <p className="text-sm text-muted-foreground">
                  You haven't granted access to anyone yet.
                </p>
              </div>
            ) : (
              activeConsents.map((consent) => (
                <ConsentCard
                  key={consent.id}
                  consent={consent}
                  onRevoke={() => handleRevoke(consent)}
                />
              ))
            )}
          </TabsContent>

          <TabsContent value="history" className="mt-4 space-y-3">
            {expiredConsents.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No expired or revoked consents
              </div>
            ) : (
              expiredConsents.map((consent) => (
                <ConsentCard
                  key={consent.id}
                  consent={consent}
                  isHistory
                />
              ))
            )}
          </TabsContent>

          {showAuditTrail && (
            <TabsContent value="audit" className="mt-4">
              <AcuVitalPatientAuditTrail patientId={patientId} />
            </TabsContent>
          )}
        </Tabs>
      </CardContent>

      <AcuVitalConsentGrantDialog
        open={grantDialogOpen}
        onOpenChange={setGrantDialogOpen}
        patientId={patientId}
        onConsentGranted={fetchConsents}
      />
    </Card>
  );
}

interface ConsentCardProps {
  consent: AcuVitalConsent;
  onRevoke?: () => void;
  isHistory?: boolean;
}

function ConsentCard({ consent, onRevoke, isHistory }: ConsentCardProps) {
  const isExpired = consent.expires_at && new Date(consent.expires_at) < new Date();
  const isExpiringSoon = consent.expires_at && 
    new Date(consent.expires_at) < new Date(Date.now() + 24 * 60 * 60 * 1000);

  return (
    <div className={`p-4 rounded-lg border ${
      isHistory ? 'bg-muted/30 border-muted' : 'bg-card border-border'
    }`}>
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="font-medium">
              {getRoleDisplayName(consent.grantee_role as any)}
            </span>
            <Badge variant={
              consent.consent_type === 'full_access' ? 'default' :
              consent.consent_type === 'read_annotate' ? 'secondary' : 'outline'
            }>
              {consent.consent_type === 'full_access' ? 'Full Access' :
               consent.consent_type === 'read_annotate' ? 'Read + Annotate' : 'Read Only'}
            </Badge>
            {isExpiringSoon && !isExpired && (
              <Badge variant="outline" className="border-amber-500 text-amber-600">
                <AlertTriangle className="h-3 w-3 mr-1" />
                Expiring Soon
              </Badge>
            )}
            {isHistory && (
              <Badge variant="secondary">
                {consent.revoked_reason === 'patient_revoked' ? 'Revoked' : 
                 consent.revoked_reason === 'auto_expired' ? 'Expired' : 'Inactive'}
              </Badge>
            )}
          </div>

          <div className="flex flex-wrap gap-1">
            {consent.vital_categories.map((cat) => {
              const category = VITAL_CATEGORIES.find(c => c.id === cat);
              return (
                <Badge key={cat} variant="outline" className="text-xs">
                  {category?.label || cat}
                </Badge>
              );
            })}
          </div>

          <div className="text-xs text-muted-foreground">
            Granted {formatDistanceToNow(new Date(consent.granted_at), { addSuffix: true })}
            {consent.expires_at && (
              <span>
                {' · '}
                {isExpired ? 'Expired' : `Expires ${formatDistanceToNow(new Date(consent.expires_at), { addSuffix: true })}`}
              </span>
            )}
          </div>
        </div>

        {!isHistory && onRevoke && (
          <Button
            variant="outline"
            size="sm"
            onClick={onRevoke}
            className="text-destructive border-destructive/50 hover:bg-destructive/10"
          >
            <UserX className="h-4 w-4 mr-1" />
            Revoke
          </Button>
        )}
      </div>
    </div>
  );
}

export default AcuVitalConsentManager;
