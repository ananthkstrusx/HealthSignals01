import React, { memo } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { DataDeletionRequest } from '@/components/settings/DataDeletionRequest';
import { DataExport } from '@/components/settings/DataExport';
import { BiometricSettings } from '@/components/settings/BiometricSettings';
import { BiometricDebugPanel } from '@/components/dev/BiometricDebugPanel';
import { Separator } from '@/components/ui/separator';

const AccountSettings = () => {
  const { user } = useAuth();

  if (!user) return null;

  return (
    <div className="container mx-auto py-4 sm:py-8 px-3 sm:px-4 max-w-4xl space-y-6 sm:space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold mb-2">Account Settings</h1>
        <p className="text-sm sm:text-base text-muted-foreground">
          Manage your data, privacy, and account preferences.
        </p>
      </div>

      <Separator />

      {/* Biometric Authentication Section */}
      <BiometricSettings />

      <Separator />

      {/* Data Export Section */}
      <DataExport userId={user.id} userEmail={user.email || ''} />

      <Separator />

      {/* Data Deletion Section */}
      <DataDeletionRequest userId={user.id} userEmail={user.email || ''} />

      {/* Debug Panel - Dev only */}
      <BiometricDebugPanel className="mt-8" />
    </div>
  );
};

export default AccountSettings;
