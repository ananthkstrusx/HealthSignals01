
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Shield, Users, Settings, FileText } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useMedicalTeams } from '@/hooks/useMedicalTeams';
import { useRoleBasedConsents } from '@/hooks/useRoleBasedConsents';
import { PatientConsentView } from './PatientConsentView';
import { RoleDefaultsManager } from './RoleDefaultsManager';
import { ConsentInitializer } from './ConsentInitializer';

export const RoleBasedConsentManager: React.FC = () => {
  const { user, hasPermission } = useAuth();
  const { teams } = useMedicalTeams();
  const {
    applicationPages,
    roleDefaults,
    patientConsents,
    loading,
    error,
    initializeConsentForTeamMember,
    updatePatientConsent,
    updateRoleDefault,
    hasConsent,
    getRoleDefault,
    getConsentStatus,
    groupPagesByCategory,
  } = useRoleBasedConsents();

  const [activeTab, setActiveTab] = useState('patient-view');
  const isAdmin = hasPermission(['super_user', 'org_admin']);
  const pagesByCategory = groupPagesByCategory();

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-300 rounded w-1/4 mb-4"></div>
          <div className="grid grid-cols-1 gap-6">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-64 bg-gray-300 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="text-center text-red-600">
            <p>Error: {error}</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Role-Based Consent Management
          </CardTitle>
          <CardDescription>
            Manage medical team access with role-based defaults and custom permissions
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="patient-view" className="flex items-center gap-2">
                <Users className="h-4 w-4" />
                Patient View
              </TabsTrigger>
              <TabsTrigger value="initialize" className="flex items-center gap-2">
                <FileText className="h-4 w-4" />
                Initialize Consent
              </TabsTrigger>
              {isAdmin && (
                <TabsTrigger value="role-defaults" className="flex items-center gap-2">
                  <Settings className="h-4 w-4" />
                  Role Defaults
                </TabsTrigger>
              )}
            </TabsList>

            <TabsContent value="patient-view" className="space-y-6">
              <PatientConsentView
                teams={teams}
                pagesByCategory={pagesByCategory}
                hasConsent={hasConsent}
                getConsentStatus={getConsentStatus}
                onConsentChange={updatePatientConsent}
              />
            </TabsContent>

            <TabsContent value="initialize" className="space-y-6">
              <ConsentInitializer
                teams={teams}
                roleDefaults={roleDefaults}
                applicationPages={applicationPages}
                getRoleDefault={getRoleDefault}
                onInitializeConsent={initializeConsentForTeamMember}
                userId={user?.id || ''}
              />
            </TabsContent>

            {isAdmin && (
              <TabsContent value="role-defaults" className="space-y-6">
                <RoleDefaultsManager
                  applicationPages={applicationPages}
                  roleDefaults={roleDefaults}
                  pagesByCategory={pagesByCategory}
                  onUpdateRoleDefault={updateRoleDefault}
                />
              </TabsContent>
            )}
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};
