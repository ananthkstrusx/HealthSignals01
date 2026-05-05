
import React from 'react';
import { Button } from '@/components/ui/button';
import { Loader2, Save } from 'lucide-react';

interface SaveButtonProps {
  isSubmitting: boolean;
  isUploading: boolean;
  disabled?: boolean;
}

const SaveButton: React.FC<SaveButtonProps> = ({
  isSubmitting,
  isUploading,
  disabled
}) => {
  return (
    <div className="flex justify-end">
      <Button 
        type="submit" 
        disabled={disabled || isSubmitting || isUploading}
      >
        {isSubmitting || isUploading ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            {isUploading ? 'Uploading...' : 'Saving...'}
          </>
        ) : (
          <>
            <Save className="mr-2 h-4 w-4" />
            Save Changes
          </>
        )}
      </Button>
    </div>
  );
};

export default SaveButton;
