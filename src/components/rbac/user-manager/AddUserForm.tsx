
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { UserPlus } from 'lucide-react';
import { PersonalInfoFields } from './form/PersonalInfoFields';
import { RoleOrganizationFields } from './form/RoleOrganizationFields';
import { TrialAccessFields } from './form/TrialAccessFields';
import { SetPasswordDialog } from './SetPasswordDialog';
import { useUserForm } from './form/useUserForm';

interface Organization {
  id: string;
  name: string;
}

interface AddUserFormProps {
  organizations?: Organization[];
  onUserCreated?: () => void;
}

export const AddUserForm: React.FC<AddUserFormProps> = ({
  organizations = [],
  onUserCreated
}) => {
  const [localOrganizations, setLocalOrganizations] = React.useState(organizations);
  const [isTrialUser, setIsTrialUser] = React.useState(false);
  const [trialDurationDays, setTrialDurationDays] = React.useState(30);
  const [autoExtend, setAutoExtend] = React.useState(false);
  const [maxExtensions, setMaxExtensions] = React.useState(3);
  
  const { 
    formData, 
    loading, 
    showPasswordDialog,
    createdUserId,
    createdUserEmail,
    updateFormData, 
    handleSubmit,
    resetForm,
    setShowPasswordDialog
  } = useUserForm(onUserCreated);

  // Update local organizations when prop changes
  React.useEffect(() => {
    setLocalOrganizations(organizations);
  }, [organizations]);

  // Find Trusx Digital Solutions Inc organization and set it as default
  React.useEffect(() => {
    const trusxOrg = localOrganizations.find(org => 
      org.name.toLowerCase().includes('trusx') || 
      org.name.toLowerCase().includes('digital solutions')
    );
    if (trusxOrg && !formData.organization_id) {
      updateFormData({ organization_id: trusxOrg.id });
    }
  }, [localOrganizations, formData.organization_id, updateFormData]);

  const handleOrganizationCreated = (orgId: string, orgName: string) => {
    // Add new organization to local list
    setLocalOrganizations(prev => [...prev, { id: orgId, name: orgName }]);
  };

  const isFormValid = formData.contact_email && formData.first_name && formData.last_name;

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserPlus className="h-5 w-5" />
            Add New User
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            
            <PersonalInfoFields
              firstName={formData.first_name}
              lastName={formData.last_name}
              email={formData.contact_email}
              onFirstNameChange={(value) => updateFormData({ first_name: value })}
              onLastNameChange={(value) => updateFormData({ last_name: value })}
              onEmailChange={(value) => updateFormData({ contact_email: value })}
            />

            <RoleOrganizationFields
              role={formData.role}
              organizationId={formData.organization_id}
              organizations={localOrganizations}
              onRoleChange={(role) => updateFormData({ role })}
              onOrganizationChange={(organizationId) => updateFormData({ organization_id: organizationId })}
              onOrganizationCreated={handleOrganizationCreated}
            />

            <TrialAccessFields
              isTrialUser={isTrialUser}
              trialDurationDays={trialDurationDays}
              autoExtend={autoExtend}
              maxExtensions={maxExtensions}
              onTrialUserChange={setIsTrialUser}
              onTrialDurationChange={setTrialDurationDays}
              onAutoExtendChange={setAutoExtend}
              onMaxExtensionsChange={setMaxExtensions}
            />

            <Button 
              type="submit" 
              disabled={loading || !isFormValid}
              className="w-full"
            >
              {loading ? 'Creating...' : `Create ${isTrialUser ? 'Trial ' : ''}User`}
            </Button>
          </form>
        </CardContent>
      </Card>

      {createdUserId && (
        <SetPasswordDialog
          open={showPasswordDialog}
          onOpenChange={setShowPasswordDialog}
          userId={createdUserId}
          userEmail={createdUserEmail}
          isNewUser={true}
          mandatory={true}
          onPasswordSet={() => {
            // Only reset form and close dialog after password is set
            resetForm();
            setShowPasswordDialog(false);
          }}
        />
      )}
    </>
  );
};
