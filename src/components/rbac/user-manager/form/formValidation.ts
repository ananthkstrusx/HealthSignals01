
import { UserRole } from '@/types/roles';

export interface UserFormData {
  contact_email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  organization_id: string;
}

export const validateUserForm = (formData: UserFormData): string | null => {
  if (!formData.contact_email || !formData.first_name || !formData.last_name) {
    return 'Please fill in all required fields';
  }
  
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(formData.contact_email)) {
    return 'Please enter a valid email address';
  }
  
  return null;
};

export const getInitialFormData = (): UserFormData => ({
  contact_email: '',
  first_name: '',
  last_name: '',
  role: 'patient' as UserRole,
  organization_id: ''
});
