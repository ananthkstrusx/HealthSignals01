import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Lock, HardDrive, Clock, Shield, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';

interface PHIStorageConsentDialogProps {
  open: boolean;
  onAccept: () => void;
  onDecline: () => void;
  userLanguage?: string;
}

export const PHIStorageConsentDialog: React.FC<PHIStorageConsentDialogProps> = ({
  open,
  onAccept,
  onDecline,
  userLanguage = 'en',
}) => {
  const [understood, setUnderstood] = useState(false);

  const handleAccept = () => {
    if (!understood) return;
    onAccept();
    setUnderstood(false);
  };

  const handleDecline = () => {
    onDecline();
    setUnderstood(false);
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && handleDecline()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Lock className="h-6 w-6 text-primary" />
            Local Storage Consent Required
          </DialogTitle>
          <DialogDescription>
            We need your explicit consent to store encrypted health data on your device for offline access.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* What Data */}
          <div className="space-y-2">
            <h3 className="font-semibold flex items-center gap-2">
              <HardDrive className="h-4 w-4" />
              What Data Will Be Stored:
            </h3>
            <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground ml-4">
              <li>Recent vital signs (blood pressure, heart rate, BMI)</li>
              <li>Latest biomarker readings and AI analysis results</li>
              <li>Your profile information and preferences</li>
              <li>Appointment schedules and medication reminders</li>
            </ul>
          </div>

          {/* Why Stored */}
          <div className="space-y-2">
            <h3 className="font-semibold flex items-center gap-2">
              <Shield className="h-4 w-4" />
              Why We Store Data Locally:
            </h3>
            <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground ml-4">
              <li><strong>Offline Access:</strong> View your health data even without internet connection</li>
              <li><strong>Faster Loading:</strong> Instant access to recent readings without server delays</li>
              <li><strong>Better Experience:</strong> Smoother app performance and reduced data usage</li>
            </ul>
          </div>

          {/* Security Measures */}
          <div className="space-y-2">
            <h3 className="font-semibold flex items-center gap-2">
              <Lock className="h-4 w-4" />
              Security & Encryption:
            </h3>
            <div className="bg-muted/50 p-3 rounded-lg space-y-2 text-sm">
              <p>✅ <strong>AES-GCM 256-bit encryption</strong> - Military-grade encryption standard</p>
              <p>✅ <strong>Encryption keys stored in sessionStorage</strong> - Automatically cleared when you close the browser</p>
              <p>✅ <strong>No plaintext storage</strong> - All health data is encrypted before storage</p>
              <p>✅ <strong>Automatic expiration</strong> - Cached data expires after 24 hours</p>
            </div>
          </div>

          {/* Retention Period */}
          <div className="space-y-2">
            <h3 className="font-semibold flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Data Retention:
            </h3>
            <p className="text-sm text-muted-foreground">
              Locally cached data is retained for <strong>maximum 24 hours</strong> or until you:
            </p>
            <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground ml-4">
              <li>Close your browser (encryption keys are cleared)</li>
              <li>Clear browser cache manually</li>
              <li>Log out of your account</li>
              <li>Revoke this consent in Settings</li>
            </ul>
          </div>

          {/* Your Rights */}
          <div className="space-y-2">
            <h3 className="font-semibold">Your Rights:</h3>
            <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground ml-4">
              <li><strong>Right to Decline:</strong> You can choose server-only storage (no local caching)</li>
              <li><strong>Right to Withdraw:</strong> Revoke this consent anytime in Account Settings</li>
              <li><strong>Impact of Declining:</strong> The app will still work, but offline access will be disabled 
                and loading times may be slightly slower</li>
            </ul>
          </div>

          {/* Regional Compliance */}
          <Alert>
            <AlertDescription className="text-xs">
              <strong>Compliance Notice:</strong> This consent complies with PDPA (Malaysia), PDPA (Singapore), 
              DPDPA (India), and HIPAA (USA) requirements for local storage of Protected Health Information (PHI). 
              See our <Link to="/privacy-policy" className="text-primary underline inline-flex items-center gap-1">
                Privacy Policy <ExternalLink className="h-3 w-3" />
              </Link> for full details.
            </AlertDescription>
          </Alert>

          {/* Consent Checkbox */}
          <div className="flex items-start space-x-3 pt-4 border-t">
            <Checkbox
              id="understood"
              checked={understood}
              onCheckedChange={(checked) => setUnderstood(checked === true)}
            />
            <label
              htmlFor="understood"
              className="text-sm leading-relaxed cursor-pointer"
            >
              I have read and understood the above information. I consent to storing encrypted health data on my 
              device for offline access and improved performance. I understand I can withdraw this consent at any 
              time in Account Settings.
            </label>
          </div>
        </div>

        <DialogFooter className="flex-col sm:flex-row gap-2">
          <Button
            variant="outline"
            onClick={handleDecline}
            className="w-full sm:w-auto"
          >
            Decline (Server-Only Storage)
          </Button>
          <Button
            onClick={handleAccept}
            disabled={!understood}
            className="w-full sm:w-auto"
          >
            Accept & Enable Local Caching
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
