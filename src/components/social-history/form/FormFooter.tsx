
import React from 'react';
import { Button } from '@/components/ui/button';

export interface FormFooterProps {
  onCancel: () => void;
  isSubmitting: boolean;
  formId: string;
}

const FormFooter: React.FC<FormFooterProps> = ({ onCancel, isSubmitting, formId }) => {
  return (
    <div className="border-t pt-4 bg-background">
      <div className="flex justify-end space-x-2">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button 
          type="submit" 
          form={formId}
          disabled={isSubmitting}
        >
          {isSubmitting ? 'Saving...' : 'Save Entry'}
        </Button>
      </div>
    </div>
  );
};

export default FormFooter;
