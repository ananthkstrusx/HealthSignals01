
import { MedicalTeamMember } from '@/hooks/useMedicalTeams';

export interface MedicalTeamUserManagementProps {
  teamMembers: MedicalTeamMember[];
}

export interface CreateUserFormData {
  selectedTeamMember: string;
  userEmail: string;
  password: string;
  userName: string;
  userRole: string;
}

export interface OrganizationUser {
  id: string;
  medical_team_member_id: string;
  organization_id: string;
  user_id?: string;
  role: string;
  status: string;
  invited_by?: string;
  invited_at: string;
  activated_at?: string;
  created_at: string;
  updated_at: string;
}
