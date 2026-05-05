
import { useState, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';
import { UserFormData, validateUserForm, getInitialFormData } from './formValidation';
import { createUserViaEdgeFunction, checkForDuplicateUser } from './userCreationService';

export const useUserForm = (onUserCreated?: () => void) => {
  const { toast } = useToast();
  const [formData, setFormData] = useState<UserFormData>(getInitialFormData());
  const [loading, setLoading] = useState(false);
  const [showPasswordDialog, setShowPasswordDialog] = useState(false);
  const [createdUserId, setCreatedUserId] = useState<string | null>(null);
  const [createdUserEmailStored, setCreatedUserEmailStored] = useState<string>('');

  const updateFormData = useCallback((updates: Partial<UserFormData>) => {
    setFormData(prev => ({ ...prev, ...updates }));
  }, []);

  const resetForm = useCallback(() => {
    setFormData(getInitialFormData());
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const validationError = validateUserForm(formData);
    if (validationError) {
      toast({
        title: 'Error',
        description: validationError,
        variant: 'destructive'
      });
      return;
    }

    setLoading(true);
    
    try {
      console.log('Creating user with data:', formData);

      // Check for duplicate email first
      const existingUser = await checkForDuplicateUser(formData.contact_email);

      if (existingUser) {
        toast({
          title: 'Duplicate User',
          description: 'A user with this email already exists.',
          variant: 'destructive'
        });
        return;
      }

      // Create user via edge function
      const result = await createUserViaEdgeFunction(formData);
      
      toast({
        title: 'User Created',
        description: `Successfully created ${formData.first_name} ${formData.last_name} as ${formData.role}`,
      });

      // Store the created user ID and email BEFORE resetting form
      setCreatedUserEmailStored(formData.contact_email);
      setCreatedUserId(result.user.id);
      setShowPasswordDialog(true);

      // DON'T reset form here - let the password dialog handle it after password is set

      if (onUserCreated) {
        onUserCreated();
      }

    } catch (error: any) {
      console.error('Error creating user:', error);
      
      // Check if it's a network/fetch error
      const isFetchError = error?.name === 'FunctionsFetchError' || 
                          error?.message?.includes('Failed to fetch') ||
                          error?.message?.includes('Failed to send a request');
      
      if (isFetchError) {
        toast({
          title: 'Connection Error',
          description: 'Unable to reach the user creation service. The edge function may be deploying. Please wait a moment and try again.',
          variant: 'destructive',
          duration: 5000,
        });
      } else {
        toast({
          title: 'Error',
          description: error.message || 'Failed to create user. Please ensure the edge function is properly configured.',
          variant: 'destructive'
        });
      }
    } finally {
      setLoading(false);
    }
  };

  return {
    formData,
    loading,
    showPasswordDialog,
    createdUserId,
    createdUserEmail: createdUserEmailStored, // Use stored email instead of form data
    updateFormData,
    handleSubmit,
    resetForm,
    setShowPasswordDialog
  };
};
