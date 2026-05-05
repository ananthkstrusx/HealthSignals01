
import React from 'react';
import { Table, TableBody, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Separator } from "@/components/ui/separator";
import { UserData, Organization } from '../types';
import { UserRole } from '@/types/user';
import { UserTableRow } from './UserTableRow';

interface OrganizationSectionProps {
  orgId: string;
  orgUsers: UserData[];
  organizations: Organization[];
  targetSuperUserEmail: string;
  protectedSuperUsers: string[];
  isUpdatingRole: boolean;
  isUpdatingStatus: boolean;
  onUpdateUserRole: (userId: string, userEmail: string, newRole: UserRole) => void;
  onToggleUserActive: (userId: string, userEmail: string, active: boolean) => void;
  onUserUpdated: () => void;
}

export const OrganizationSection: React.FC<OrganizationSectionProps> = ({
  orgId,
  orgUsers,
  organizations,
  targetSuperUserEmail,
  protectedSuperUsers,
  isUpdatingRole,
  isUpdatingStatus,
  onUpdateUserRole,
  onToggleUserActive,
  onUserUpdated
}) => {
  const getOrganizationName = (orgId: string | null): string => {
    if (!orgId) return 'None';
    const org = organizations.find(o => o.id === orgId);
    return org ? org.name : 'Unknown';
  };

  const orgName = orgId === 'none' ? 'No Organization' : getOrganizationName(orgId);

  console.log(`Rendering organization: ${orgName} with ${orgUsers.length} users`);

  return (
    <div className="space-y-3">
      <div className="flex items-center">
        <h3 className="text-lg font-medium">{orgName}</h3>
        <p className="ml-2 text-sm text-muted-foreground">({orgUsers.length} users)</p>
      </div>
      <Separator />
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Email</TableHead>
            <TableHead>Role</TableHead>
            <TableHead>Organization</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {orgUsers.map(user => (
            <UserTableRow
              key={user.id}
              user={user}
              organizations={organizations}
              targetSuperUserEmail={targetSuperUserEmail}
              protectedSuperUsers={protectedSuperUsers}
              isUpdatingRole={isUpdatingRole}
              isUpdatingStatus={isUpdatingStatus}
              onUpdateUserRole={onUpdateUserRole}
              onToggleUserActive={onToggleUserActive}
              onUserUpdated={onUserUpdated}
            />
          ))}
        </TableBody>
      </Table>
    </div>
  );
};
