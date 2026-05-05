
import { useToast } from '@/components/ui/use-toast';

export const usePageConsentsToasts = () => {
  const { toast } = useToast();

  const showConsentGrantedToast = () => {
    toast({
      title: 'Consent Granted',
      description: 'Page access has been granted to the medical team member',
    });
  };

  const showConsentRevokedToast = () => {
    toast({
      title: 'Consent Revoked',
      description: 'Page access has been revoked from the medical team member',
    });
  };

  const showErrorToast = (action: string) => {
    toast({
      title: 'Error',
      description: `Failed to ${action} consent`,
      variant: 'destructive',
    });
  };

  return {
    showConsentGrantedToast,
    showConsentRevokedToast,
    showErrorToast,
  };
};
