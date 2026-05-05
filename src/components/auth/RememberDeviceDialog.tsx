import React from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Shield, Clock } from 'lucide-react';

interface RememberDeviceDialogProps {
  open: boolean;
  onRemember: () => void;
  onSkip: () => void;
}

export const RememberDeviceDialog: React.FC<RememberDeviceDialogProps> = ({
  open,
  onRemember,
  onSkip,
}) => {
  return (
    <AlertDialog open={open}>
      <AlertDialogContent className="max-w-md">
        <AlertDialogHeader>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 rounded-full bg-primary/10">
              <Shield className="h-6 w-6 text-primary" />
            </div>
            <AlertDialogTitle>Remember This Device?</AlertDialogTitle>
          </div>
          <AlertDialogDescription className="text-left space-y-3">
            <p>
              Would you like to trust this device for the next 30 days? You won't need to verify your identity with biometrics each time you log in.
            </p>
            <div className="flex items-center gap-2 text-sm text-muted-foreground bg-muted/50 p-3 rounded-lg">
              <Clock className="h-4 w-4 flex-shrink-0" />
              <span>Device trust expires automatically after 30 days for your security.</span>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="flex-col sm:flex-row gap-2">
          <AlertDialogCancel onClick={onSkip} className="w-full sm:w-auto">
            Not Now
          </AlertDialogCancel>
          <AlertDialogAction onClick={onRemember} className="w-full sm:w-auto">
            Remember Device
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
