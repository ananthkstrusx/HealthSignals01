
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { MoreHorizontal, Shield, ShieldOff, Key, Pencil } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { SetPasswordDialog } from '../SetPasswordDialog';
import { EditUserDialog } from './EditUserDialog';
import { UserData, Organization } from '../types';
import { UserRole } from '@/types/user';

interface UserActionsButtonsProps {
  user: UserData;
  organizations: Organization[];
  targetSuperUserEmail: string;
  protectedSuperUsers?: string[];
  isUpdatingRole: boolean;
  onUpdateUserRole: (userId: string, userEmail: string, newRole: UserRole) => void;
  onUserUpdated: () => void;
}

export const UserActionsButtons: React.FC<UserActionsButtonsProps> = ({
  user,
  organizations,
  targetSuperUserEmail,
  protectedSuperUsers,
  isUpdatingRole,
  onUpdateUserRole,
  onUserUpdated
}) => {
  const [showPasswordDialog, setShowPasswordDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);

  const isSuperUser = user.role === 'super_user';
  const isProtectedUser = protectedSuperUsers?.includes(user.email) || false;
  const isUpdating = isUpdatingRole && targetSuperUserEmail === user.email;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="h-8 w-8 p-0">
            <span className="sr-only">Open menu</span>
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem
            onClick={() => setShowEditDialog(true)}
          >
            <Pencil className="mr-2 h-4 w-4" />
            Edit Profile
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => setShowPasswordDialog(true)}
          >
            <Key className="mr-2 h-4 w-4" />
            Manage Password
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={() => onUpdateUserRole(user.id, user.email, isSuperUser ? 'patient' : 'super_user')}
            disabled={isUpdating || isProtectedUser}
          >
            {isSuperUser ? (
              <>
                <ShieldOff className="mr-2 h-4 w-4" />
                {isProtectedUser ? 'Protected Super User' : 'Remove Super User'}
              </>
            ) : (
              <>
                <Shield className="mr-2 h-4 w-4" />
                Make Super User
              </>
            )}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <EditUserDialog
        open={showEditDialog}
        onOpenChange={setShowEditDialog}
        user={user}
        organizations={organizations}
        onUserUpdated={onUserUpdated}
      />

      <SetPasswordDialog
        open={showPasswordDialog}
        onOpenChange={setShowPasswordDialog}
        userId={user.id}
        userEmail={user.email}
        isNewUser={false}
      />
    </>
  );
};
