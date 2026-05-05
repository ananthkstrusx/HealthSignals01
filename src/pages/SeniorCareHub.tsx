import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { EnhancedAppointmentBooking } from '@/components/appointments/EnhancedAppointmentBooking';
import { SeniorViewDashboard } from '@/components/senior-care/senior-view/SeniorViewDashboard';
import { CaregiverViewDashboard } from '@/components/senior-care/caregiver-view/CaregiverViewDashboard';
import { CareManagementAdmin } from '@/components/senior-care/admin/CareManagementAdmin';
import { FamilyCommunication } from '@/components/senior-care/family-view/FamilyCommunication';
import { Users, Calendar, Heart, Stethoscope, Settings, Shield } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { SecureRoute } from '@/components/security/SecureRoute';
import type { UserRole } from '@/types/roles';
import { useAuth } from '@/contexts/AuthContext';
import { useRestrictedFeatureAccess } from '@/hooks/useRestrictedFeatureAccess';
import { useSecurePermissions } from '@/hooks/useSecurePermissions';

export default function SeniorCareHub() {
  const [activeView, setActiveView] = useState<'senior' | 'family' | 'caregiver' | 'admin'>('senior');
  const { user } = useAuth();
  const { hasRole, isAdmin, loading: permissionsLoading } = useSecurePermissions(user?.id);
  const navigate = useNavigate();

  // Restrict access to specific email
  // SECURITY FIX: Use role-based authorization instead of hardcoded email
  const { hasRestrictedAccess, loading: authLoading } = useRestrictedFeatureAccess();

  // Check if user can access Caregiver tab (Physician, Nurse, or Super users only)
  const canAccessCaregiverView = isAdmin() || hasRole('physician') || hasRole('nurse');

  if (authLoading || permissionsLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <SecureRoute requireAuth={true}>
      {!hasRestrictedAccess ? (
        <div className="container mx-auto p-6">
          <Card>
            <CardHeader>
              <CardTitle>Access Restricted</CardTitle>
              <CardDescription>
                The Forecura Senior Care Hub is currently in beta and access is restricted to authorized users only.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Please contact your administrator if you believe you should have access.
              </p>
            </CardContent>
          </Card>
        </div>
      ) : (
        <div className="container mx-auto p-3 md:p-6 space-y-4 md:space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">Forecura Senior Care Hub</h1>
          <p className="text-muted-foreground mt-1 md:mt-2 text-sm md:text-base">
            Connect with your care team and family members
          </p>
        </div>
      </div>

      <Tabs value={activeView} onValueChange={(v) => setActiveView(v as 'senior' | 'family' | 'caregiver' | 'admin')}>
        <TabsList className={`grid w-full ${canAccessCaregiverView ? 'grid-cols-4' : 'grid-cols-3'} gap-1 md:gap-2 h-auto p-1`}>
          <TabsTrigger 
            value="senior" 
            className="flex items-center justify-center gap-1 md:gap-2 text-xs md:text-sm py-2 md:py-2.5 px-2 md:px-4 min-w-0"
          >
            <Heart className="h-3 w-3 md:h-4 md:w-4 flex-shrink-0" />
            <span className="hidden sm:inline truncate">Senior View</span>
            <span className="sm:hidden truncate">Senior</span>
          </TabsTrigger>
          <TabsTrigger 
            value="family" 
            className="flex items-center justify-center gap-1 md:gap-2 text-xs md:text-sm py-2 md:py-2.5 px-2 md:px-4 min-w-0"
          >
            <Users className="h-3 w-3 md:h-4 md:w-4 flex-shrink-0" />
            <span className="hidden sm:inline truncate">Family View</span>
            <span className="sm:hidden truncate">Family</span>
          </TabsTrigger>
          {canAccessCaregiverView && (
            <TabsTrigger 
              value="caregiver" 
              className="flex items-center justify-center gap-1 md:gap-2 text-xs md:text-sm py-2 md:py-2.5 px-2 md:px-4 min-w-0"
            >
              <Stethoscope className="h-3 w-3 md:h-4 md:w-4 flex-shrink-0" />
              <span className="hidden sm:inline truncate">Caregiver</span>
              <span className="sm:hidden truncate">Care</span>
            </TabsTrigger>
          )}
          <TabsTrigger 
            value="admin" 
            className="flex items-center justify-center gap-1 md:gap-2 text-xs md:text-sm py-2 md:py-2.5 px-2 md:px-4 min-w-0"
          >
            <Settings className="h-3 w-3 md:h-4 md:w-4 flex-shrink-0" />
            <span className="hidden sm:inline truncate">Admin</span>
            <span className="sm:hidden truncate">Admin</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="senior" className="space-y-4 md:space-y-6 mt-4 md:mt-6">
          <SeniorViewDashboard />
        </TabsContent>

        <TabsContent value="family" className="space-y-4 md:space-y-6 mt-4 md:mt-6">
          <FamilyCommunication patientName="Patient" seniorId={user?.id} />

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base md:text-lg">
                <Calendar className="h-4 w-4 md:h-5 md:w-5" />
                Book Appointment for Patient
              </CardTitle>
              <CardDescription className="text-sm">
                Authorized family members and PAs can schedule appointments
              </CardDescription>
            </CardHeader>
            <CardContent>
              <EnhancedAppointmentBooking
                onBookingComplete={(appointment) => {
                  console.log('Appointment booked by family:', appointment);
                }}
              />
            </CardContent>
          </Card>
        </TabsContent>

        {canAccessCaregiverView && (
          <TabsContent value="caregiver" className="space-y-4 md:space-y-6 mt-4 md:mt-6">
            <CaregiverViewDashboard />
          </TabsContent>
        )}

        <TabsContent value="admin" className="space-y-4 md:space-y-6 mt-4 md:mt-6">
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                Consent Management
              </CardTitle>
              <CardDescription>
                Manage data access permissions and consent requests
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button 
                onClick={() => navigate('/consent')}
                className="flex items-center gap-2"
              >
                <Shield className="h-4 w-4" />
                Go to Consent Center
              </Button>
            </CardContent>
          </Card>
          <CareManagementAdmin />
        </TabsContent>
      </Tabs>
      </div>
      )}
    </SecureRoute>
  );
};
