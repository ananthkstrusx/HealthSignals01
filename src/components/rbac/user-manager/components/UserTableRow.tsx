
import React from 'react';
import { TableRow, TableCell } from '@/components/ui/table';
import { UserCircle, ShieldCheck } from 'lucide-react';
import { UserData, Organization } from '../types';
import { UserRole } from '@/types/user';
import { UserStatusToggle } from './UserStatusToggle';
import { UserActionsButtons } from './UserActionsButtons';

interface UserTableRowProps {
  user: UserData;
  organizations: Organization[];
  targetSuperUserEmail: string;
  protectedSuperUsers?: string[];
  isUpdatingRole: boolean;
  isUpdatingStatus: boolean;
  onUpdateUserRole: (userId: string, userEmail: string, newRole: UserRole) => void;
  onToggleUserActive: (userId: string, userEmail: string, active: boolean) => void;
  onUserUpdated: () => void;
}

export const UserTableRow: React.FC<UserTableRowProps> = ({
  user,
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
  
  const isSuperUser = (userRole: UserRole): boolean => {
    return userRole === 'super_user';
  };

  console.log('Rendering user:', user.email, user.first_name, user.last_name);

  const displayName = user.first_name || user.last_name 
    ? `${user.first_name} ${user.last_name}`.trim()
    : user.email || 'Unknown User';

  return (
    <TableRow className={!user.is_active ? "opacity-60" : ""}>
      <TableCell>
        <div className="flex items-center">
          <UserCircle className="w-6 h-6 mr-2 text-muted-foreground" />
          <span>
            {displayName}
          </span>
        </div>
      </TableCell>
      <TableCell>{user.email}</TableCell>
      <TableCell className="capitalize">
        <div className="flex items-center">
          {isSuperUser(user.role) && <ShieldCheck className="h-4 w-4 text-primary mr-1" />}
          {user.role}
        </div>
      </TableCell>
      <TableCell>{getOrganizationName(user.organization_id)}</TableCell>
      <TableCell>
        <UserStatusToggle
          user={user}
          targetSuperUserEmail={targetSuperUserEmail}
          protectedSuperUsers={protectedSuperUsers}
          isUpdatingStatus={isUpdatingStatus}
          onToggleUserActive={onToggleUserActive}
        />
      </TableCell>
      <TableCell className="text-right">
        <UserActionsButtons
          user={user}
          organizations={organizations}
          targetSuperUserEmail={targetSuperUserEmail}
          protectedSuperUsers={protectedSuperUsers}
          isUpdatingRole={isUpdatingRole}
          onUpdateUserRole={onUpdateUserRole}
          onUserUpdated={onUserUpdated}
        />
      </TableCell>
    </TableRow>
  );
};
