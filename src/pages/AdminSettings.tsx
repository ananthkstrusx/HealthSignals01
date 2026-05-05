
import React from 'react';
import { CreateSuperUser } from '@/components/admin/CreateSuperUser';
import { DeleteUser } from '@/components/admin/DeleteUser';
import { FileEditingControl } from '@/components/admin/FileEditingControl';
import { SecurityMonitor } from '@/components/admin/SecurityMonitor';
import { TeamsCredentialsSettings } from '@/components/settings/TeamsCredentialsSettings';
import { SampleDataSeeder } from '@/components/admin/SampleDataSeeder';
import { SecureRoute } from '@/components/security/SecureRoute';

const AdminSettings: React.FC = () => {
  return (
    <SecureRoute requiredRole="admin">
      <div className="container mx-auto py-6 space-y-8">
        <h1 className="text-3xl font-bold mb-6">Admin Settings</h1>
        
        {/* Security Monitor - Top Priority */}
        <SecurityMonitor />

        {/* Teams Integration Settings */}
        <TeamsCredentialsSettings />

        {/* Sample Data Creation */}
        <SampleDataSeeder />
        
        <div className="grid gap-6 md:grid-cols-1 lg:grid-cols-2">
          <div>
            <h2 className="text-xl font-semibold mb-4">Development Controls</h2>
            <FileEditingControl />
          </div>
          
          <div>
            <h2 className="text-xl font-semibold mb-4">Create Super User</h2>
            <CreateSuperUser />
          </div>
          
          <div>
            <h2 className="text-xl font-semibold mb-4">Delete User</h2>
            <DeleteUser />
          </div>
        </div>
      </div>
    </SecureRoute>
  );
};

export default AdminSettings;
