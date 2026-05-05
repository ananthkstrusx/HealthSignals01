
import React from 'react';
import { Switch } from '@/components/ui/switch';
import { 
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogAction,
  AlertDialogCancel
} from '@/components/ui/alert-dialog';
import { UserData } from '../types';

interface UserStatusToggleProps {
  user: UserData;
  targetSuperUserEmail: string;
  protectedSuperUsers?: string[];
  isUpdatingStatus: boolean;
  onToggleUserActive: (userId: string, userEmail: string, active: boolean) => void;
}

export const UserStatusToggle: React.FC<UserStatusToggleProps> = ({
  user,
  targetSuperUserEmail,
  protectedSuperUsers,
  isUpdatingStatus,
  onToggleUserActive
}) => {
  const isProtectedUser = protectedSuperUsers?.includes(user.email) || false;
  return (
    <div className="flex items-center space-x-2">
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Switch 
            checked={user.is_active} 
            disabled={isUpdatingStatus || isProtectedUser}
          />
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {user.is_active ? 'Deactivate User' : 'Activate User'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {user.is_active 
                ? `Are you sure you want to deactivate ${user.email}? They will no longer be able to access the system.`
                : `Are you sure you want to activate ${user.email}? They will regain access to the system.`
              }
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={() => onToggleUserActive(user.id, user.email, !user.is_active)}
            >
              {user.is_active ? 'Deactivate' : 'Activate'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <span>
        {user.is_active ? 'Active' : 'Inactive'}
      </span>
    </div>
  );
};
