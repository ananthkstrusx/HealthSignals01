
import React from 'react';
import { UserManager } from '@/components/rbac/UserManager';
import { SecureRoute } from '@/components/security/SecureRoute';
import { OrganizationMobileLayout } from '@/components/organization/OrganizationMobileLayout';
import { Users, Shield } from 'lucide-react';

const Members: React.FC = () => {
  return (
    <SecureRoute requiredRole={['super_user', 'org_admin']}>
      <OrganizationMobileLayout
        title="Organization Members"
        description="Manage user accounts, roles, and permissions. Add users individually or use bulk import from CSV/Excel files to add multiple users at once."
        icon={Users}
        badges={[
          { label: "User Management", variant: 'default', icon: Users },
          { label: "Role Assignment", variant: 'secondary', icon: Shield },
          { label: "Bulk Import", variant: 'outline' }
        ]}
      >
        <UserManager />
      </OrganizationMobileLayout>
    </SecureRoute>
  );
};

export default Members;
