import React, { useState, useEffect } from 'react';
import QRCode from 'react-qr-code';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/components/ui/use-toast';
import { Smartphone, Key, Shield, AlertTriangle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

interface MFAEnforcementModalProps {
  isOpen: boolean;
  onMFAEnabled: () => void;
}

export const MFAEnforcementModal: React.FC<MFAEnforcementModalProps> = ({
  isOpen,
  onMFAEnabled,
}) => {
  const [totpUri, setTotpUri] = useState<string>('');
  const [totpCode, setTotpCode] = useState('');
  const [factorId, setFactorId] = useState<string>('');
  const [isEnrolling, setIsEnrolling] = useState(false);
  const [step, setStep] = useState<'warning' | 'setup'>('warning');
  const { toast } = useToast();

  // Auto-start enrollment when modal opens
  useEffect(() => {
    if (isOpen && step === 'setup' && !totpUri) {
      generateQRCode();
    }
  }, [isOpen, step]);

  const generateQRCode = async () => {
    setIsEnrolling(true);
    try {
      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: 'totp',
        friendlyName: 'Authenticator App',
      });

      if (error) throw error;

      // SECURITY FIX: Use TOTP URI directly instead of SVG HTML to avoid XSS risks
      setTotpUri(data.totp.uri);
      setFactorId(data.id);
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to generate QR code',
        variant: 'destructive',
      });
    } finally {
      setIsEnrolling(false);
    }
  };

  const verifyAndEnableMFA = async () => {
    if (!totpCode || !factorId) return;

    try {
      const cleanCode = totpCode.trim();
      
      const { error } = await supabase.auth.mfa.challengeAndVerify({
        factorId: factorId,
        code: cleanCode,
      });

      if (error) throw error;

      toast({
        title: 'MFA Enabled',
        description: 'Two-factor authentication has been successfully enabled.',
      });
      
      onMFAEnabled();
    } catch (error: any) {
      toast({
        title: 'Invalid Code',
        description: error.message || 'The verification code is incorrect. Please try again.',
        variant: 'destructive',
      });
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={() => {}}>
      <DialogContent 
        className="max-w-md"
        onInteractOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <div className="flex items-center gap-2 mb-2">
            <Shield className="h-6 w-6 text-primary" />
            <DialogTitle>Multi-Factor Authentication Required</DialogTitle>
          </div>
          <DialogDescription>
            {step === 'warning' 
              ? 'As an administrator, you must enable MFA to secure your account.'
              : 'Set up your authenticator app to continue.'}
          </DialogDescription>
        </DialogHeader>

        {step === 'warning' && (
          <div className="space-y-4">
            <Alert>
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                Multi-factor authentication (MFA) is required for all administrators and super users. 
                This adds an extra layer of security to protect sensitive data and operations.
              </AlertDescription>
            </Alert>

            <div className="space-y-2">
              <h4 className="font-medium text-sm">What you'll need:</h4>
              <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
                <li>An authenticator app (Google Authenticator, Microsoft Authenticator, etc.)</li>
                <li>Your smartphone or tablet</li>
              </ul>
            </div>

            <Button onClick={() => setStep('setup')} className="w-full">
              <Smartphone className="mr-2 h-4 w-4" />
              Continue to Setup
            </Button>
          </div>
        )}

        {step === 'setup' && (
          <div className="space-y-4">
            {isEnrolling && (
              <div className="text-center py-4">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                <p className="text-sm text-muted-foreground mt-2">Generating QR code...</p>
              </div>
            )}

            {totpUri && (
              <>
                <Alert>
                  <Smartphone className="h-4 w-4" />
                  <AlertDescription className="text-xs">
                    Scan this QR code with your authenticator app, then enter the 6-digit code to verify.
                  </AlertDescription>
                </Alert>

                <div className="flex justify-center p-4 bg-background rounded-lg border" aria-label="MFA QR code">
                  <QRCode 
                    value={totpUri} 
                    size={192}
                    style={{ height: "auto", maxWidth: "100%", width: "100%" }}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="totp-code-modal" className="text-sm">Verification Code</Label>
                  <Input
                    id="totp-code-modal"
                    value={totpCode}
                    onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="Enter 6-digit code"
                    maxLength={6}
                    className="text-center font-mono text-lg"
                    autoFocus
                  />
                </div>

                <Button 
                  onClick={verifyAndEnableMFA} 
                  disabled={!totpCode || totpCode.length !== 6} 
                  className="w-full"
                >
                  <Key className="mr-2 h-4 w-4" />
                  Verify & Enable MFA
                </Button>
              </>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
