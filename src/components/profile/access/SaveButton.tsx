
import React from 'react';
import { Button } from '@/components/ui/button';
import { Loader2, Save } from 'lucide-react';

interface SaveButtonProps {
  submitting: boolean;
  isLoading: boolean;
}

const SaveButton: React.FC<SaveButtonProps> = ({ submitting, isLoading }) => {
  return (
    <div className="flex justify-end">
      <Button 
        type="submit" 
        disabled={isLoading || submitting}
      >
        {submitting ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Saving...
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
