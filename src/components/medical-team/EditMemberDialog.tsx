
import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { MedicalTeamMember, CreateMedicalTeamMember } from '@/hooks/useMedicalTeams';
import { AddTeamMemberForm } from './AddTeamMemberForm';

interface EditMemberDialogProps {
  editingMember: MedicalTeamMember | null;
  onClose: () => void;
  onUpdate: (data: CreateMedicalTeamMember) => Promise<void>;
  loading: boolean;
}

export const EditMemberDialog: React.FC<EditMemberDialogProps> = ({
  editingMember,
  onClose,
  onUpdate,
  loading,
}) => {
  return (
    <Dialog open={!!editingMember} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Team Member</DialogTitle>
        </DialogHeader>
        {editingMember && (
          <AddTeamMemberForm
            onSubmit={onUpdate}
            onCancel={onClose}
            loading={loading}
            initialData={{
              name: editingMember.name,
              specialty: editingMember.specialty,
              role: editingMember.role,
              email: editingMember.email,
              phone: editingMember.phone,
              region: editingMember.region,
              country: editingMember.country,
              state: editingMember.state,
              city: editingMember.city,
              availability: editingMember.availability,
              image_url: editingMember.image_url,
              is_online: editingMember.is_online,
              qualifications: editingMember.qualifications,
              date_of_birth: editingMember.date_of_birth,
              medical_license_number: editingMember.medical_license_number,
              license_expiry_date: editingMember.license_expiry_date,
              license_state: editingMember.license_state,
              years_of_experience: editingMember.years_of_experience,
              biography: editingMember.biography,
              education: editingMember.education,
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
};
