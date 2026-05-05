import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { useSeniorCareTeam } from '@/hooks/useSeniorCareTeam';
import { UserPlus, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

interface AddCareTeamMemberProps {
  seniorId: string;
}

export const AddCareTeamMember: React.FC<AddCareTeamMemberProps> = ({ seniorId }) => {
  const [selectedProviderId, setSelectedProviderId] = useState<string>('');
  const [relationshipType, setRelationshipType] = useState<'physician' | 'nurse' | 'caregiver'>('physician');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { availableProviders, addCareTeamMember } = useSeniorCareTeam(seniorId);

  console.log('Available providers in AddCareTeamMember:', availableProviders);

  // Filter providers by role
  const physicians = availableProviders.filter((p: any) => p.role === 'physician');
  const nurses = availableProviders.filter((p: any) => p.role === 'nurse');
  const pas = availableProviders.filter((p: any) => p.role === 'pa_admin');

  console.log('Filtered providers - Physicians:', physicians, 'Nurses:', nurses, 'PAs:', pas);
  console.log('Current relationship type:', relationshipType);

  const handleAddMember = async () => {
    if (!selectedProviderId) {
      toast.error('Please select a care provider');
      return;
    }

    setIsSubmitting(true);
    try {
      addCareTeamMember({
        care_provider_id: selectedProviderId,
        relationship_type: relationshipType,
        is_primary: false
      });
      setSelectedProviderId('');
      toast.success('Care team member added successfully');
    } catch (error) {
      toast.error('Failed to add care team member');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <UserPlus className="h-5 w-5" />
          Add Care Team Member
        </CardTitle>
        <CardDescription>
          Add physicians, nurses, and physician assistants to the care team
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="role-type">Role Type</Label>
          <Select
            value={relationshipType}
            onValueChange={(value) => {
              setRelationshipType(value as 'physician' | 'nurse' | 'caregiver');
              setSelectedProviderId('');
            }}
          >
            <SelectTrigger id="role-type">
              <SelectValue placeholder="Select role type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="physician">Physician</SelectItem>
              <SelectItem value="nurse">Nurse</SelectItem>
              <SelectItem value="caregiver">Physician Assistant (PA)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="provider">
            {relationshipType === 'physician' ? 'Select Physician' : 
             relationshipType === 'nurse' ? 'Select Nurse' : 
             'Select Physician Assistant'}
          </Label>
          <Select
            value={selectedProviderId}
            onValueChange={setSelectedProviderId}
          >
            <SelectTrigger id="provider">
              <SelectValue placeholder={`Select ${relationshipType}`} />
            </SelectTrigger>
            <SelectContent>
              {relationshipType === 'physician' && physicians.length === 0 && (
                <SelectItem value="none" disabled>No physicians available</SelectItem>
              )}
              {relationshipType === 'physician' && physicians.map((provider: any) => (
                <SelectItem key={provider.id} value={provider.id}>
                  {provider.name} - {provider.role} ({provider.email})
                </SelectItem>
              ))}
              {relationshipType === 'nurse' && nurses.length === 0 && (
                <SelectItem value="none" disabled>No nurses available</SelectItem>
              )}
              {relationshipType === 'nurse' && nurses.map((provider: any) => (
                <SelectItem key={provider.id} value={provider.id}>
                  {provider.name} - {provider.role} ({provider.email})
                </SelectItem>
              ))}
              {relationshipType === 'caregiver' && pas.length === 0 && (
                <SelectItem value="none" disabled>No physician assistants available</SelectItem>
              )}
              {relationshipType === 'caregiver' && pas.map((provider: any) => (
                <SelectItem key={provider.id} value={provider.id}>
                  {provider.name} - {provider.role} ({provider.email})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Button 
          onClick={handleAddMember} 
          disabled={isSubmitting || !selectedProviderId}
          className="w-full"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Adding...
            </>
          ) : (
            <>
              <UserPlus className="mr-2 h-4 w-4" />
              Add to Care Team
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
};
