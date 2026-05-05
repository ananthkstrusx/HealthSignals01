
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Shield, Lock, Users } from 'lucide-react';
import { RBACMobileLayout } from './RBACMobileLayout';
import { RoleBasedConsentManager } from './role-based-consent/RoleBasedConsentManager';

export const PageConsentManager: React.FC = () => {
  const badges = [
    { label: 'Role-Based Access', variant: 'default' as const, icon: Shield },
    { label: 'Page Permissions', variant: 'secondary' as const, icon: Lock },
    { label: 'Team Management', variant: 'outline' as const, icon: Users }
  ];

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
            <Shield className="h-4 w-4 sm:h-5 sm:w-5" />
            Enhanced Page Access Consent Management
          </CardTitle>
          <CardDescription className="text-sm">
            Manage medical team access to different areas of your health data with role-based defaults and customizable permissions.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg p-3 sm:p-4 mb-4 sm:mb-6">
            <h4 className="font-medium text-blue-900 dark:text-blue-100 mb-2 text-sm sm:text-base">🚀 New: Role-Based Consent System</h4>
            <p className="text-xs sm:text-sm text-blue-800 dark:text-blue-200">
              This enhanced system provides default permissions based on team member roles (Physician, Nurse, PA Admin), 
              which you can then customize as needed. No more starting from scratch for each team member!
            </p>
          </div>
          <RoleBasedConsentManager />
        </CardContent>
      </Card>
    </div>
  );
};
