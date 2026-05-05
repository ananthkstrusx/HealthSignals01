
import { useState, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

interface FileEditingCapabilities {
  canEdit: boolean;
  isEnabled: boolean;
  enableEditing: () => void;
  disableEditing: () => void;
}

export const useFileEditing = (): FileEditingCapabilities => {
  const { user, hasPermission } = useAuth();
  const { toast } = useToast();
  const [isEnabled, setIsEnabled] = useState(false);

  // SECURITY FIX: Use only server-validated permissions
  const canEdit = hasPermission(['super_user']);

  const enableEditing = useCallback(() => {
    if (!canEdit) {
      toast({
        title: 'Access Denied',
        description: 'You need super user permissions to enable file editing.',
        variant: 'destructive'
      });
      return;
    }

    setIsEnabled(true);
    toast({
      title: 'File Editing Enabled',
      description: 'You can now edit files directly in the application.',
    });

    // Enable dev mode capabilities
    if (typeof window !== 'undefined') {
      localStorage.setItem('lovable_dev_mode', 'true');
      localStorage.setItem('lovable_file_editing', 'true');
    }
  }, [canEdit, toast]);

  const disableEditing = useCallback(() => {
    setIsEnabled(false);
    toast({
      title: 'File Editing Disabled',
      description: 'File editing has been disabled.',
    });

    // Disable dev mode capabilities
    if (typeof window !== 'undefined') {
      localStorage.removeItem('lovable_dev_mode');
      localStorage.removeItem('lovable_file_editing');
    }
  }, [toast]);

  return {
    canEdit,
    isEnabled,
    enableEditing,
    disableEditing
  };
};
