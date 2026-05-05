
import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { SocialHistoryEntry } from '@/hooks/useSocialHistory';
import SocialHistoryForm from './SocialHistoryForm';

export interface AddEntryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (entry: any) => Promise<boolean>;
  isSubmitting: boolean;
}

const AddEntryDialog: React.FC<AddEntryDialogProps> = ({
  open,
  onOpenChange,
  onSubmit,
  isSubmitting
}) => {
  const handleCancel = () => {
    onOpenChange(false);
  };

  // Create a wrapper function that ensures boolean return
  const handleSubmit = async (entry: any): Promise<boolean> => {
    const result = await onSubmit(entry);
    return result === undefined ? true : !!result;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Add Social History Entry</DialogTitle>
        </DialogHeader>

        <SocialHistoryForm
          onSubmit={handleSubmit}
          onCancel={handleCancel}
          isSubmitting={isSubmitting}
        />
      </DialogContent>
    </Dialog>
  );
};

export default AddEntryDialog;
