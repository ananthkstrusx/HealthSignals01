
import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import SocialHistoryForm from './SocialHistoryForm';
import { SocialHistoryEntry } from '@/hooks/useSocialHistory';

interface EditEntryDialogProps {
  entry: any;
  onSubmit: (data: any) => Promise<boolean | void>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isSubmitting: boolean;
}

const EditEntryDialog: React.FC<EditEntryDialogProps> = ({
  entry,
  onSubmit,
  open,
  onOpenChange,
  isSubmitting
}) => {
  // Create a wrapper function that ensures boolean return
  const handleSubmit = async (data: any): Promise<boolean> => {
    const result = await onSubmit(data);
    return result === undefined ? true : !!result;
  };

  const handleCancel = () => {
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[550px]">
        <DialogHeader>
          <DialogTitle>Edit Social History Entry</DialogTitle>
        </DialogHeader>
        <SocialHistoryForm
          initialValues={entry}
          onSubmit={handleSubmit}
          onCancel={handleCancel}
          isSubmitting={isSubmitting}
        />
      </DialogContent>
    </Dialog>
  );
};

export default EditEntryDialog;
