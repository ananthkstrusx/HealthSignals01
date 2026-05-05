
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { UserCircle, ShieldCheck, Calendar, Mail, Phone, MoreHorizontal, Key, Pencil } from 'lucide-react';
import { UserData, Organization } from './types';
import { UserRole } from '@/types/user';
import { SetPasswordDialog } from './SetPasswordDialog';
import { EditUserDialog } from './components/EditUserDialog';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';

interface OrganizationUserListProps {
  organizations: Organization[];
  usersByOrganization: Record<string, UserData[]>;
  targetSuperUserEmail: string;
  protectedSuperUsers?: string[];
  isUpdatingRole: boolean;
  isUpdatingStatus: boolean;
  onUpdateUserRole: (userId: string, userEmail: string, newRole: UserRole) => void;
  onToggleUserActive: (userId: string, userEmail: string, active: boolean) => void;
  onUserUpdated?: () => void;
}

const roleColors = {
  super_user: 'bg-red-100 text-red-800 border-red-200',
  org_admin: 'bg-purple-100 text-purple-800 border-purple-200',
  physician: 'bg-blue-100 text-blue-800 border-blue-200',
  nurse: 'bg-green-100 text-green-800 border-green-200',
  pa_admin: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  patient: 'bg-gray-100 text-gray-800 border-gray-200',
};

const availableRoles: { value: UserRole; label: string }[] = [
  { value: 'patient', label: 'Patient' },
  { value: 'senior', label: 'Senior' },
  { value: 'family_member', label: 'Family Member' },
  { value: 'physician', label: 'Physician' },
  { value: 'nurse', label: 'Nurse' },
  { value: 'pa_admin', label: 'PA Admin' },
  { value: 'org_admin', label: 'Organization Admin' },
  { value: 'super_user', label: 'Super User' },
];

export const OrganizationUserList: React.FC<OrganizationUserListProps> = ({
  organizations,
  usersByOrganization,
  targetSuperUserEmail,
  protectedSuperUsers = [],
  isUpdatingRole,
  isUpdatingStatus,
  onUpdateUserRole,
  onToggleUserActive,
  onUserUpdated
}) => {
  const [showPasswordDialog, setShowPasswordDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserData | null>(null);

  const formatDate = (dateString: string | undefined) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getOrganizationName = (orgId: string | null): string => {
    if (!orgId) return 'No Organization';
    const org = organizations.find(o => o.id === orgId);
    return org ? org.name : 'Unknown Organization';
  };

  const handlePasswordManagement = (user: UserData) => {
    setSelectedUser(user);
    setShowPasswordDialog(true);
  };

  const handleEditProfile = (user: UserData) => {
    setSelectedUser(user);
    setShowEditDialog(true);
  };

  const handleUserUpdatedCallback = () => {
    if (onUserUpdated) {
      onUserUpdated();
    }
  };

  const renderUserRow = (user: UserData) => {
    const isProtectedUser = protectedSuperUsers?.includes(user.email) || false;
    
    return (
    <TableRow key={user.id} className={!user.is_active ? "opacity-60 bg-gray-50" : ""}>
      <TableCell>
        <div className="flex items-center space-x-3">
          <UserCircle className="w-8 h-8 text-gray-400" />
          <div>
            <div className="font-medium text-gray-900">
              {user.first_name} {user.last_name}
            </div>
            <div className="text-sm text-gray-500 flex items-center mt-1">
              <Mail className="w-3 h-3 mr-1" />
              {user.email}
            </div>
          </div>
        </div>
      </TableCell>
      
      <TableCell>
        <Badge 
          variant="outline" 
          className={`${roleColors[user.role]} font-medium`}
        >
          {user.role === 'super_user' && <ShieldCheck className="w-3 h-3 mr-1" />}
          {user.role.replace('_', ' ').toUpperCase()}
        </Badge>
      </TableCell>
      
      <TableCell className="text-sm text-gray-600">
        <div className="flex items-center">
          <Calendar className="w-3 h-3 mr-1" />
          {formatDate(user.created_at)}
        </div>
      </TableCell>
      
      <TableCell>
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
          <span className="text-sm">
            {user.is_active ? (
              <Badge variant="default" className="bg-green-100 text-green-800 border-green-200">
                Active
              </Badge>
            ) : (
              <Badge variant="secondary" className="bg-red-100 text-red-800 border-red-200">
                Inactive
              </Badge>
            )}
          </span>
        </div>
      </TableCell>
      
      <TableCell>
        <div className="flex items-center space-x-2">
          {isProtectedUser ? (
            <Badge variant="outline" className="bg-yellow-100 text-yellow-800">
              Protected Super User
            </Badge>
          ) : (
            <Select
              value={user.role}
              onValueChange={(value: UserRole) => onUpdateUserRole(user.id, user.email, value)}
              disabled={isUpdatingRole}
            >
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {availableRoles.map((role) => (
                  <SelectItem key={role.value} value={role.value}>
                    {role.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-8 w-8 p-0">
                <span className="sr-only">Open menu</span>
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => handleEditProfile(user)}>
                <Pencil className="mr-2 h-4 w-4" />
                Edit Profile
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handlePasswordManagement(user)}>
                <Key className="mr-2 h-4 w-4" />
                Manage Password
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
         </div>
       </TableCell>
     </TableRow>
     );
   };

  // Sort organizations to show "No Organization" at the bottom
  const sortedOrganizationIds = Object.keys(usersByOrganization).sort((a, b) => {
    if (a === 'none') return 1;
    if (b === 'none') return -1;
    return getOrganizationName(a).localeCompare(getOrganizationName(b));
  });

  const totalUsers = Object.values(usersByOrganization).reduce((sum, users) => sum + users.length, 0);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">User Management</h2>
          <p className="text-gray-600 mt-1">
            Manage users across {organizations.length} organizations ({totalUsers} total users)
          </p>
        </div>
      </div>

      {sortedOrganizationIds.map(orgId => {
        const orgUsers = usersByOrganization[orgId];
        const orgName = getOrganizationName(orgId);
        
        return (
          <Card key={orgId} className="shadow-sm">
            <CardHeader className="bg-gray-50">
              <CardTitle className="text-lg flex items-center justify-between">
                <span>{orgName}</span>
                <Badge variant="outline" className="bg-white">
                  {orgUsers.length} user{orgUsers.length !== 1 ? 's' : ''}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50">
                    <TableHead className="font-semibold">User</TableHead>
                    <TableHead className="font-semibold">Role</TableHead>
                    <TableHead className="font-semibold">Created</TableHead>
                    <TableHead className="font-semibold">Status</TableHead>
                    <TableHead className="font-semibold">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orgUsers.length > 0 ? (
                    orgUsers.map(user => renderUserRow(user))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8 text-gray-500">
                        No users found in this organization
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        );
      })}

      {totalUsers === 0 && (
        <Card>
          <CardContent className="text-center py-12">
            <UserCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Users Found</h3>
            <p className="text-gray-600">
              Create your first user to get started with user management.
            </p>
          </CardContent>
        </Card>
      )}

      {selectedUser && (
        <>
          <EditUserDialog
            open={showEditDialog}
            onOpenChange={setShowEditDialog}
            user={selectedUser}
            organizations={organizations}
            onUserUpdated={handleUserUpdatedCallback}
          />
          <SetPasswordDialog
            open={showPasswordDialog}
            onOpenChange={setShowPasswordDialog}
            userId={selectedUser.id}
            userEmail={selectedUser.email}
            isNewUser={false}
          />
        </>
      )}
    </div>
  );
};
