import { useState } from 'react';
import { useToast } from '@/components/ui/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { CreateUserFormData } from './types';
import { z } from 'zod';

// SECURITY: Input validation schema
const createUserSchema = z.object({
  selectedTeamMember: z.string().min(1, 'Please select a team member'),
  userEmail: z.string().trim().email('Invalid email address').max(255, 'Email too long'),
  password: z.string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number')
    .regex(/[^A-Za-z0-9]/, 'Password must contain at least one special character'),
  userName: z.string().trim().min(1, 'Name is required').max(100, 'Name too long'),
  userRole: z.enum(['physician', 'nurse', 'pa_admin', 'org_admin', 'medical_provider'], {
    errorMap: () => ({ message: 'Please select a valid role' })
  }),
});

export const useUserManagement = () => {
  const { toast } = useToast();
  const [showCreateUserDialog, setShowCreateUserDialog] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<CreateUserFormData>({
    selectedTeamMember: '',
    userEmail: '',
    userName: '',
    userRole: 'medical_provider',
    password: '',
  });

  const updateFormData = (updates: Partial<CreateUserFormData>) => {
    setFormData(prev => ({ ...prev, ...updates }));
  };

  const resetForm = () => {
    setFormData({
      selectedTeamMember: '',
      userEmail: '',
      userName: '',
      userRole: 'medical_provider',
      password: '',
    });
  };

  const handleCreateUser = async () => {
    // SECURITY: Validate input with zod
    const validation = createUserSchema.safeParse(formData);
    
    if (!validation.success) {
      const errors = validation.error.errors.map(err => err.message).join(', ');
      toast({
        title: 'Validation Error',
        description: errors,
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);

    try {
      // Get current session
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      
      if (sessionError || !session) {
        throw new Error('Authentication required. Please log in again.');
      }

      // Split userName into first and last name
      const nameParts = formData.userName.trim().split(' ');
      const firstName = nameParts[0] || '';
      const lastName = nameParts.slice(1).join(' ') || '';

      // SECURITY FIX: Call edge function with proper authorization
      const { data, error } = await supabase.functions.invoke('create_user', {
        body: {
          email: formData.userEmail.trim().toLowerCase(),
          first_name: firstName,
          last_name: lastName,
          role: formData.userRole,
          password: formData.password, // Pass the password to edge function
          // Include organization_id if available in the profile
          organization_id: null, // Will be set from user's organization
        },
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (error) {
        console.error('Edge function error:', error);
        throw new Error(error.message || 'Failed to create user account');
      }

      // Check response status
      if (data?.error) {
        throw new Error(data.error);
      }

      const isNewUser = data?.status === 'created';
      const userExists = data?.status === 'already_exists';

      if (userExists) {
        toast({
          title: 'User Already Exists',
          description: `${formData.userEmail} already has an account. Their profile has been updated.`,
        });
      } else if (isNewUser) {
        toast({
          title: 'User Created Successfully',
          description: `Account created for ${formData.userName}. An email invitation will be sent to ${formData.userEmail}.`,
        });
      } else {
        toast({
          title: 'Success',
          description: `User account processed for ${formData.userEmail}`,
        });
      }
      
      setShowCreateUserDialog(false);
      resetForm();

      // Trigger a reload of the users list
      window.location.reload();

    } catch (error: any) {
      console.error('Error creating user:', error);
      
      const errorMessage = error?.message || 'Failed to create user account';
      
      // Provide user-friendly error messages
      let friendlyMessage = errorMessage;
      
      if (errorMessage.includes('already exists')) {
        friendlyMessage = 'This email address is already registered.';
      } else if (errorMessage.includes('permission') || errorMessage.includes('privileges')) {
        friendlyMessage = 'You do not have permission to create users. Contact your administrator.';
      } else if (errorMessage.includes('Authentication')) {
        friendlyMessage = 'Your session has expired. Please log in again.';
      }
      
      toast({
        title: 'Error Creating User',
        description: friendlyMessage,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  return {
    showCreateUserDialog,
    setShowCreateUserDialog,
    formData,
    updateFormData,
    handleCreateUser,
    loading,
  };
};
