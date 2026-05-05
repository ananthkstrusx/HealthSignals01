
import React from 'react';
import { Button } from '@/components/ui/button';

interface CVDActionsProps {
  onSubmit: () => void;
  onClearData: () => void;
  isSubmitting: boolean;
  isClearing: boolean;
  disabled: boolean;
}

const CVDActions: React.FC<CVDActionsProps> = ({
  onSubmit,
  onClearData,
  isSubmitting,
  isClearing,
  disabled
}) => {
  return (
    <div className="flex flex-col gap-2">
      <Button 
        onClick={onSubmit} 
        disabled={isSubmitting || disabled}
        className="w-full"
      >
        {isSubmitting ? 'Saving...' : 'Generate CVD Risk Data'}
      </Button>
      
      <Button 
        onClick={onClearData} 
        disabled={isClearing || disabled}
        variant="destructive"
        className="w-full"
      >
        {isClearing ? 'Clearing All Data...' : 'Clear All Disease Progression Data & Start Fresh'}
      </Button>
    </div>
  );
};

export default CVDActions;
