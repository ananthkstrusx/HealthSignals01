import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Shield, CheckCircle, Clock, Send, Users } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useSecurePermissions } from '@/hooks/useSecurePermissions';
import { UniversalConsentManagement } from './UniversalConsentManagement';
import { PendingConsentRequests } from './PendingConsentRequests';
import { ClinicianConsentView } from './ClinicianConsentView';

/**
 * Role-aware Consent Dashboard
 * - Patient/Senior: manage active consents, review pending requests, grant/revoke
 * - Physician/Nurse/Family: view patients who granted access, send requests
 */
export const ConsentDashboard: React.FC = () => {
  const { user } = useAuth();
  const { roles, loading: rolesLoading } = useSecurePermissions();

  if (!user || rolesLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </CardContent>
      </Card>
    );
  }

  const isPatientOrSenior = roles.some(r => ['patient', 'senior'].includes(r));
  const isClinician = roles.some(r => ['physician', 'nurse', 'pa_admin', 'medical_provider'].includes(r));
  const isFamilyOrEA = roles.some(r => ['family_member', 'executive_assistant'].includes(r));
  const isSuperUser = roles.includes('super_user' as any);

  // Super users and clinicians see the clinician view; patients see patient view
  // If user has both roles, show tabs for both
  const showPatientView = isPatientOrSenior || isSuperUser;
  const showClinicianView = isClinician || isFamilyOrEA || isSuperUser;

  if (showPatientView && showClinicianView) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Shield className="h-6 w-6 text-primary" />
          <div>
            <h2 className="text-xl font-bold">Consent Management Center</h2>
            <p className="text-sm text-muted-foreground">
              HIPAA/PDPA compliant data access consent management
            </p>
          </div>
        </div>

        <Tabs defaultValue="my-consents">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="my-consents" className="gap-2">
              <Shield className="h-4 w-4" />
              My Consents
            </TabsTrigger>
            <TabsTrigger value="granted-access" className="gap-2">
              <Users className="h-4 w-4" />
              Patients Who Granted Access
            </TabsTrigger>
          </TabsList>

          <TabsContent value="my-consents" className="space-y-4 mt-4">
            <PendingConsentRequests userId={user.id} />
            <UniversalConsentManagement
              title="My Data Access Consents"
              description="Control who can view your health data across all modules"
            />
          </TabsContent>

          <TabsContent value="granted-access" className="mt-4">
            <ClinicianConsentView />
          </TabsContent>
        </Tabs>
      </div>
    );
  }

  if (showClinicianView) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Shield className="h-6 w-6 text-primary" />
          <div>
            <h2 className="text-xl font-bold">Consent Management Center</h2>
            <p className="text-sm text-muted-foreground">
              View patients who have granted you access to their health data
            </p>
          </div>
        </div>
        <ClinicianConsentView />
      </div>
    );
  }

  // Default: Patient view
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Shield className="h-6 w-6 text-primary" />
        <div>
          <h2 className="text-xl font-bold">Consent Management Center</h2>
          <p className="text-sm text-muted-foreground">
            HIPAA/PDPA compliant — manage who can access your health data
          </p>
        </div>
      </div>
      <PendingConsentRequests userId={user.id} />
      <UniversalConsentManagement
        title="My Data Access Consents"
        description="Control who can view your health data across all modules"
      />
    </div>
  );
};
