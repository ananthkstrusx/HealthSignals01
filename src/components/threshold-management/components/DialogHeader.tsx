
import React from 'react';
import { DialogHeader as UIDialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Stethoscope, AlertCircle, Info } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

interface DialogHeaderProps {
  onClose: () => void;
}

const DialogHeader: React.FC<DialogHeaderProps> = ({ onClose }) => {
  const { user } = useAuth();

  return (
    <>
      <UIDialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <Stethoscope className="h-5 w-5 text-blue-600" />
          Set Patient Medical Threshold
        </DialogTitle>
      </UIDialogHeader>

      <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
        <div className="flex items-start gap-2">
          <Info className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
          <div>
            <h4 className="font-medium text-blue-900 mb-2">Medical Threshold Guidelines</h4>
            <p className="text-sm text-blue-700">
              Set evidence-based medical thresholds for patient monitoring. These thresholds are personalized 
              based on the patient's age, gender, and medical conditions to ensure optimal clinical care.
              {user?.role === 'nurse' && (
                <span className="block mt-2 font-medium">
                  Note: As a nurse, thresholds you create will require physician approval before becoming active.
                </span>
              )}
            </p>
          </div>
        </div>
      </div>
    </>
  );
};

export default DialogHeader;
