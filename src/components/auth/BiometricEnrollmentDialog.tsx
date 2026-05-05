import React, { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Lock, Shield, Zap, Clock, Info, Smartphone, Monitor } from 'lucide-react';
import { BiometricIcon, getBiometricPlatform } from './BiometricIcon';
import { secureLog } from '@/utils/secureLogger';
import { detectPlatform } from '@/services/biometricCredentialValidator';

interface BiometricEnrollmentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEnroll: (password: string) => Promise<void>;
  email: string;
  biometricTypeName: string;
  isReEnrollment?: boolean;
}

// Platform-specific setup instructions
const getPlatformInstructions = (platform: string): { title: string; steps: string[] } => {
  switch (platform) {
    case 'windows':
      return {
        title: 'Windows Hello Setup',
        steps: [
          'Ensure Windows Hello is configured in Settings > Accounts > Sign-in options',
          'You may need to set up a PIN, fingerprint, or facial recognition first',
          'When prompted, use your configured Windows Hello method to complete enrollment',
        ],
      };
    case 'macos':
      return {
        title: 'Touch ID Setup',
        steps: [
          'Touch ID must be enabled in System Preferences > Touch ID',
          'Place your finger on the Touch ID sensor when prompted',
          'Complete the authentication to save your credentials securely',
        ],
      };
    case 'ios':
      return {
        title: 'Face ID / Touch ID Setup',
        steps: [
          'Ensure Face ID or Touch ID is enabled in Settings > Face ID & Passcode',
          'Grant permission when the app requests biometric access',
          'Authenticate with Face ID or Touch ID when prompted',
        ],
      };
    case 'android':
      return {
        title: 'Fingerprint Setup',
        steps: [
          'Ensure fingerprint is set up in Settings > Security > Fingerprint',
          'Grant permission when the app requests biometric access',
          'Place your finger on the sensor when prompted',
        ],
      };
    default:
      return {
        title: 'Biometric Setup',
        steps: [
          'Follow the on-screen prompts to set up biometric authentication',
          'Ensure your device has biometric authentication enabled',
        ],
      };
  }
};

export const BiometricEnrollmentDialog: React.FC<BiometricEnrollmentDialogProps> = ({
  open,
  onOpenChange,
  onEnroll,
  email,
  biometricTypeName,
  isReEnrollment = false,
}) => {
  const [password, setPassword] = useState('');
  const [isEnrolling, setIsEnrolling] = useState(false);
  const [error, setError] = useState('');
  const [showInstructions, setShowInstructions] = useState(false);
  const platform = getBiometricPlatform();
  const detectedPlatform = detectPlatform();
  const instructions = getPlatformInstructions(detectedPlatform);

  const handleEnroll = async () => {
    if (!password) {
      setError('Please enter your password');
      return;
    }

    setIsEnrolling(true);
    setError('');

    try {
      await onEnroll(password);
      setPassword('');
      onOpenChange(false);
    } catch (error: any) {
      // Handle iframe blocked error gracefully
      if (error?.name === 'IframeBlockedError' || (error?.name === 'NotAllowedError' && String(error?.message || '').includes('feature is not enabled'))) {
        const newWin = window.open(window.location.href, '_blank', 'noopener');
        if (newWin) {
          setError('Biometric setup is blocked in the preview. A new tab has been opened — please continue there.');
        } else {
          setError('Please open this page in a new tab to enable biometric login.');
        }
      } else if (error?.name === 'NotAllowedError') {
        setError('You cancelled the biometric setup or denied permission. Please try again.');
      } else if (error?.name === 'AbortError') {
        setError('The biometric setup timed out. Please try again.');
      } else {
        secureLog.error('Enrollment error in dialog:', error);
        setError(error.message || 'Failed to enable biometric login');
      }
    } finally {
      setIsEnrolling(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 rounded-full bg-primary/10">
              <BiometricIcon platform={platform} className="h-6 w-6 text-primary" />
            </div>
            <DialogTitle className="text-xl">
              {isReEnrollment ? `Re-enable ${biometricTypeName}` : `Enable ${biometricTypeName}`}
            </DialogTitle>
          </div>
          <DialogDescription className="text-left">
            {isReEnrollment 
              ? "Your biometric credential needs to be set up again on this device. Enter your password to re-enable."
              : "Log in faster and more securely without typing your password every time."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Platform-specific instructions toggle */}
          {isReEnrollment && (
            <Alert className="bg-orange-500/10 border-orange-500/30">
              <AlertDescription className="text-xs">
                Your previous biometric credentials were incomplete or corrupted. 
                Please re-enter your password to set up biometric login again.
              </AlertDescription>
            </Alert>
          )}
          
          {/* Platform instructions */}
          <Button 
            variant="ghost" 
            size="sm" 
            className="w-full justify-start text-xs text-muted-foreground"
            onClick={() => setShowInstructions(!showInstructions)}
          >
            <Info className="h-3 w-3 mr-1" />
            {showInstructions ? 'Hide' : 'Show'} {instructions.title} instructions
          </Button>
          
          {showInstructions && (
            <div className="bg-muted/50 rounded-md p-3 text-xs space-y-2">
              <p className="font-medium flex items-center gap-2">
                {detectedPlatform === 'windows' || detectedPlatform === 'macos' || detectedPlatform === 'linux' 
                  ? <Monitor className="h-4 w-4" /> 
                  : <Smartphone className="h-4 w-4" />}
                {instructions.title}
              </p>
              <ol className="list-decimal pl-4 space-y-1 text-muted-foreground">
                {instructions.steps.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
            </div>
          )}

          {/* Benefits */}
          <div className="space-y-3">
            <div className="flex items-start gap-3 text-sm">
              <Zap className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-medium">Faster Login</p>
                <p className="text-muted-foreground text-xs">One tap to access your account</p>
              </div>
            </div>
            <div className="flex items-start gap-3 text-sm">
              <Shield className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-medium">More Secure</p>
                <p className="text-muted-foreground text-xs">Your biometric data stays on your device</p>
              </div>
            </div>
            <div className="flex items-start gap-3 text-sm">
              <Clock className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-medium">Passwordless</p>
                <p className="text-muted-foreground text-xs">No need to remember or type passwords</p>
              </div>
            </div>
          </div>

          {/* Privacy Notice */}
          <Alert className="bg-muted/50 border-muted">
            <Info className="h-4 w-4" />
            <AlertDescription className="text-xs ml-2">
              By enabling biometric login, you consent to using your device's biometric authentication for secure access. 
              Your biometric data is never sent to our servers and remains encrypted on your device.
            </AlertDescription>
          </Alert>

          {/* Password Input */}
          <div className="space-y-2">
            <Label htmlFor="enroll-password">Confirm your password to enable</Label>
            <div className="relative">
              <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                id="enroll-password"
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError('');
                }}
                className="pl-10"
                disabled={isEnrolling}
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleEnroll();
                  }
                }}
              />
            </div>
            {error && (
              <Alert variant="destructive" className="py-2">
                <AlertDescription className="text-xs">{error}</AlertDescription>
              </Alert>
            )}
            <p className="text-xs text-muted-foreground">
              Email: {email}
            </p>
          </div>
        </div>

        <DialogFooter className="flex-col sm:flex-row gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setPassword('');
              setError('');
              onOpenChange(false);
            }}
            disabled={isEnrolling}
            className="w-full sm:w-auto"
          >
            Maybe Later
          </Button>
          <Button
            type="button"
            onClick={handleEnroll}
            disabled={isEnrolling || !password}
            className="w-full sm:w-auto bg-primary hover:bg-primary/90"
          >
            {isEnrolling ? 'Enabling...' : 'Enable Now'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
