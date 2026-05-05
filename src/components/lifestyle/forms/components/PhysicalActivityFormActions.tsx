
import React from 'react';
import { Button } from '@/components/ui/button';

interface PhysicalActivityFormActionsProps {
  isSubmitting: boolean;
  initialData?: any;
  onCancel: () => void;
}

const PhysicalActivityFormActions: React.FC<PhysicalActivityFormActionsProps> = ({
  isSubmitting,
  initialData,
  onCancel
}) => {
  return (
    <div className="flex justify-end space-x-2">
      <Button
        type="button"
        variant="outline"
        onClick={onCancel}
        disabled={isSubmitting}
      >
        Cancel
      </Button>
      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Saving...' : initialData ? 'Update Activity' : 'Log Activity'}
      </Button>
    </div>
  );
};

export default PhysicalActivityFormActions;
