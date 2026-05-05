
import React, { useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { UserData, Organization } from './types';
import { UserRole } from '@/types/user';
import { OrganizationSection } from './components/OrganizationSection';

interface UsersListProps {
  users: UserData[];
  organizations: Organization[];
  isLoading: boolean;
  targetSuperUserEmail: string;
  protectedSuperUsers: string[];
  isUpdatingRole: boolean;
  isUpdatingStatus: boolean;
  onUpdateUserRole: (userId: string, userEmail: string, newRole: UserRole) => void;
  onToggleUserActive: (userId: string, userEmail: string, active: boolean) => void;
  onUserUpdated: () => void;
}

export const UsersList: React.FC<UsersListProps> = ({
  users,
  organizations,
  isLoading,
  targetSuperUserEmail,
  protectedSuperUsers,
  isUpdatingRole,
  isUpdatingStatus,
  onUpdateUserRole,
  onToggleUserActive,
  onUserUpdated
}) => {
  // Add debugging effect
  useEffect(() => {
    console.log('UsersList component rendered with users:', users);
    console.log('Users count:', users.length);
    console.log('Loading state:', isLoading);
  }, [users, isLoading]);

  // Group users by organization
  const usersByOrganization = users.reduce((groups, user) => {
    const orgId = user.organization_id || 'none';
    if (!groups[orgId]) {
      groups[orgId] = [];
    }
    groups[orgId].push(user);
    return groups;
  }, {} as Record<string, UserData[]>);
  
  // Sort organizations to show "None" at the bottom
  const sortedOrganizationIds = Object.keys(usersByOrganization).sort((a, b) => {
    if (a === 'none') return 1;
    if (b === 'none') return -1;
    const getOrganizationName = (orgId: string | null): string => {
      if (!orgId) return 'None';
      const org = organizations.find(o => o.id === orgId);
      return org ? org.name : 'Unknown';
    };
    return getOrganizationName(a).localeCompare(getOrganizationName(b));
  });

  console.log('UsersByOrganization:', usersByOrganization);
  console.log('SortedOrganizationIds:', sortedOrganizationIds);

  if (isLoading) {
    console.log('Rendering loading state');
    return (
      <Card>
        <CardHeader>
          <CardTitle>Manage Users</CardTitle>
          <CardDescription>Loading users...</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-center py-4">Loading users...</p>
        </CardContent>
      </Card>
    );
  }

  if (users.length === 0) {
    console.log('Rendering empty state - no users found');
    return (
      <Card>
        <CardHeader>
          <CardTitle>Manage Users</CardTitle>
          <CardDescription>View and manage all user accounts</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-center text-muted-foreground py-4">
            No users found. Create one to get started.
          </p>
        </CardContent>
      </Card>
    );
  }

  console.log('Rendering users list with', users.length, 'users');

  return (
    <Card>
      <CardHeader>
        <CardTitle>Manage Users ({users.length} total)</CardTitle>
        <CardDescription>
          View and manage all user accounts
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-8">
          {sortedOrganizationIds.map(orgId => {
            const orgUsers = usersByOrganization[orgId];
            
            return (
              <OrganizationSection
                key={orgId}
                orgId={orgId}
                orgUsers={orgUsers}
                organizations={organizations}
                targetSuperUserEmail={targetSuperUserEmail}
                protectedSuperUsers={protectedSuperUsers}
                isUpdatingRole={isUpdatingRole}
                isUpdatingStatus={isUpdatingStatus}
                onUpdateUserRole={onUpdateUserRole}
                onToggleUserActive={onToggleUserActive}
                onUserUpdated={onUserUpdated}
              />
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
};
