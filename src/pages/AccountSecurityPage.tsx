import React from 'react';
import { Shield } from 'lucide-react';
import AccountSecurityDashboard from '@/components/security/AccountSecurityDashboard';
import BiometricDeviceManagement from '@/components/security/BiometricDeviceManagement';
import BiometricEnrollment from '@/components/security/BiometricEnrollment';
import { MFAManager } from '@/components/rbac/security/MFAManager';

const AccountSecurityPage: React.FC = () => {
  return (
    <div className="container mx-auto px-3 sm:px-4 py-4 sm:py-8">
      <div className="mb-6 sm:mb-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 mb-3 sm:mb-4">
          <Shield className="h-8 w-8 sm:h-10 sm:w-10 text-primary flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl sm:text-3xl font-bold truncate">Account Security</h1>
            <p className="text-sm sm:text-base text-muted-foreground">
              Monitor your login history, devices, and security events
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-6">
        <MFAManager />
        <BiometricEnrollment />
        <BiometricDeviceManagement />
        <AccountSecurityDashboard />
      </div>
    </div>
  );
};

export default AccountSecurityPage;
