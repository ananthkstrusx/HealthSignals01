
import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import FamilyHistoryForm from './FamilyHistoryForm';
import { FamilyHistoryEntry } from './data-models';

export interface AddFamilyHistoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (entry: Omit<FamilyHistoryEntry, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => Promise<any>;
  onCancel?: () => void;
  isSubmitting?: boolean;
}

const AddFamilyHistoryDialog: React.FC<AddFamilyHistoryDialogProps> = ({
  open,
  onOpenChange,
  onSubmit,
  onCancel = () => onOpenChange(false),
  isSubmitting = false
}) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Add Family Health History</DialogTitle>
        </DialogHeader>
        <FamilyHistoryForm
          onSubmit={onSubmit}
          onCancel={onCancel}
          isSubmitting={isSubmitting}
        />
      </DialogContent>
    </Dialog>
  );
};

export default AddFamilyHistoryDialog;
