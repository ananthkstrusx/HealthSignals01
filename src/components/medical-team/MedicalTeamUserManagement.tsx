
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Users, UserPlus } from 'lucide-react';
import { useMedicalTeams } from '@/hooks/useMedicalTeams';
import { CreateUserDialog } from './user-management/CreateUserDialog';
import { OrganizationUsersList } from './user-management/OrganizationUsersList';
import { useUserManagement } from './user-management/useUserManagement';
import { MedicalTeamUserManagementProps } from './user-management/types';

export const MedicalTeamUserManagement: React.FC<MedicalTeamUserManagementProps> = ({
  teamMembers
}) => {
  const { organizationUsers } = useMedicalTeams();
  const {
    showCreateUserDialog,
    setShowCreateUserDialog,
    formData,
    updateFormData,
    handleCreateUser,
    loading,
  } = useUserManagement();

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Medical Team User Management
          </CardTitle>
          <CardDescription>
            Manage user accounts for medical team members and their access to the platform
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex justify-between items-center mb-6">
            <div>
              <h3 className="text-lg font-medium">Organization Users</h3>
              <p className="text-sm text-muted-foreground">
                {organizationUsers.length} users in your organization
              </p>
            </div>
            
            <Button 
              className="flex items-center gap-2"
              onClick={() => setShowCreateUserDialog(true)}
            >
              <UserPlus className="h-4 w-4" />
              Create User Account
            </Button>
          </div>

          <OrganizationUsersList
            organizationUsers={organizationUsers}
            teamMembers={teamMembers}
            onCreateUserClick={() => setShowCreateUserDialog(true)}
          />
        </CardContent>
      </Card>

      <CreateUserDialog
        open={showCreateUserDialog}
        onOpenChange={setShowCreateUserDialog}
        teamMembers={teamMembers}
        formData={formData}
        onFormDataChange={updateFormData}
        onCreateUser={handleCreateUser}
        loading={loading}
      />
    </div>
  );
};
