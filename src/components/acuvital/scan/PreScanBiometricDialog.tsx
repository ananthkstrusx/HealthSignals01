/**
 * PreScanBiometricDialog
 * 
 * Dialog shown before SpectraSense scan to verify user identity.
 * Supports biometric verification and skip option.
 * Future: SMS OTP verification.
 */

import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { BiometricIcon, getBiometricPlatform } from '@/components/auth/BiometricIcon';
import { Loader2, ShieldCheck, MessageSquare, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface PreScanBiometricDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onVerify: () => Promise<boolean>;
  onSkip: (rememberChoice: boolean) => Promise<void>;
  isVerifying: boolean;
  biometricAvailable: boolean;
  biometricTypeName: string;
  verificationFailed?: boolean;
}

export const PreScanBiometricDialog: React.FC<PreScanBiometricDialogProps> = ({
  open,
  onOpenChange,
  onVerify,
  onSkip,
  isVerifying,
  biometricAvailable,
  biometricTypeName,
  verificationFailed = false,
}) => {
  const [rememberChoice, setRememberChoice] = useState(false);
  const [isSkipping, setIsSkipping] = useState(false);
  const platform = getBiometricPlatform();

  const handleVerify = async () => {
    await onVerify();
  };

  const handleSkip = async () => {
    setIsSkipping(true);
    await onSkip(rememberChoice);
    setIsSkipping(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-united-gold" />
            Verify Your Identity
          </DialogTitle>
          <DialogDescription>
            Confirm your identity before starting the SpectraSense scan for accurate results.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Biometric Verification Section */}
          {biometricAvailable ? (
            <div className="space-y-4">
              {/* Biometric Icon */}
              <div className="flex justify-center">
                <div className={cn(
                  "p-6 rounded-full",
                  verificationFailed 
                    ? "bg-destructive/10 border-2 border-destructive" 
                    : "bg-united-gold/10 border-2 border-united-gold/30"
                )}>
                  <BiometricIcon 
                    platform={platform} 
                    className={cn(
                      "h-12 w-12",
                      verificationFailed ? "text-destructive" : "text-united-gold"
                    )} 
                  />
                </div>
              </div>

              {/* Status Message */}
              {verificationFailed && (
                <div className="flex items-center gap-2 text-destructive text-sm justify-center">
                  <AlertCircle className="h-4 w-4" />
                  <span>Verification failed. Please try again.</span>
                </div>
              )}

              {/* Description */}
              <p className="text-sm text-muted-foreground text-center">
                Verify using <strong>{biometricTypeName}</strong> to ensure scan results 
                are linked to your health profile.
              </p>

              {/* Verify Button */}
              <Button
                onClick={handleVerify}
                disabled={isVerifying || isSkipping}
                className="w-full bg-united-gold hover:bg-united-gold/90 text-united-navy"
                size="lg"
              >
                {isVerifying ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Verifying...
                  </>
                ) : (
                  <>
                    <BiometricIcon platform={platform} className="mr-2 h-5 w-5" />
                    Verify with {biometricTypeName}
                  </>
                )}
              </Button>
            </div>
          ) : (
            <div className="text-center space-y-4">
              <div className="flex justify-center">
                <div className="p-6 rounded-full bg-muted border-2 border-muted-foreground/20">
                  <ShieldCheck className="h-12 w-12 text-muted-foreground" />
                </div>
              </div>
              <p className="text-sm text-muted-foreground">
                Biometric authentication is not set up on this device. 
                You can proceed without verification or set up biometrics in Settings.
              </p>
            </div>
          )}

          {/* Divider */}
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-background px-2 text-muted-foreground">or</span>
            </div>
          </div>

          {/* Skip Section */}
          <div className="space-y-4">
            {/* Remember Choice Checkbox */}
            <div className="flex items-center space-x-2">
              <Checkbox
                id="remember-choice"
                checked={rememberChoice}
                onCheckedChange={(checked) => setRememberChoice(checked === true)}
              />
              <Label 
                htmlFor="remember-choice" 
                className="text-sm text-muted-foreground cursor-pointer"
              >
                Don't ask again on this device
              </Label>
            </div>

            {/* Skip Button */}
            <Button
              onClick={handleSkip}
              disabled={isVerifying || isSkipping}
              variant="outline"
              className="w-full"
            >
              {isSkipping ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Proceeding...
                </>
              ) : (
                'Skip for Now'
              )}
            </Button>
          </div>

          {/* Future SMS OTP Option */}
          <div className="flex items-center gap-2 text-muted-foreground opacity-60 justify-center pt-2">
            <MessageSquare className="h-4 w-4" />
            <span className="text-xs">SMS OTP verification coming soon</span>
          </div>

          {/* Privacy Notice */}
          <p className="text-xs text-muted-foreground text-center border-t pt-4">
            Your biometric data stays on your device and is never sent to our servers. 
            Verification confirms you are the account holder for accurate scan results.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
};
