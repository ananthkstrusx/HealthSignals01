import React, { useState, useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Shield, Smartphone, AlertTriangle, Key } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import QRCode from 'react-qr-code';

/**
 * Full-page MFA setup for admins
 * No app chrome, no sidebar - just MFA setup flow
 * Enforced for super_user, org_admin, and pa_admin roles
 */
export const MFARequired: React.FC = () => {
  const { user } = useAuth();
  const [step, setStep] = useState<'warning' | 'setup' | 'verify'>('warning');
  const [totpUri, setTotpUri] = useState('');
  const [factorId, setFactorId] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [mfaComplete, setMfaComplete] = useState(false);
  const [checkingMFA, setCheckingMFA] = useState(true);

  useEffect(() => {
    checkExistingMFA();
  }, []);

  const checkExistingMFA = async () => {
    try {
      const { data } = await supabase.auth.mfa.listFactors();
      const hasVerifiedTotp = data?.totp?.some((f) => f.status === 'verified');

      // Also check current session AAL so we don't redirect before MFA is completed for this session
      const { data: { session } } = await supabase.auth.getSession();
      const aal = (session?.user as any)?.aal || 'aal1';

      if (hasVerifiedTotp && aal === 'aal2') {
        // User has MFA configured and this session is already AAL2
        setMfaComplete(true);
      } else if (hasVerifiedTotp) {
        // User has MFA configured but this session is only AAL1 – require a fresh verification
        setStep('verify');
        const existingFactor = data?.totp?.find((f) => f.status === 'verified');
        if (existingFactor) {
          setFactorId(existingFactor.id);
        }
      }
    } catch (error) {
      console.error('Error checking MFA status:', error);
    } finally {
      setCheckingMFA(false);
    }
  };

  const startEnrollment = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: 'totp',
        friendlyName: 'Authenticator App',
      });

      if (error) throw error;

      setTotpUri(data.totp.uri);
      setFactorId(data.id);
      setStep('setup');
    } catch (error: any) {
      toast.error(error.message || 'Failed to initialize MFA setup');
    } finally {
      setIsLoading(false);
    }
  };

  const verifyAndComplete = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (verificationCode.length !== 6) {
      toast.error('Please enter a 6-digit code');
      return;
    }

    setIsLoading(true);
    try {
      const { error } = await supabase.auth.mfa.challengeAndVerify({
        factorId,
        code: verificationCode.trim(),
      });

      if (error) throw error;

      toast.success('MFA enabled successfully!');
      setMfaComplete(true);
    } catch (error: any) {
      toast.error(error.message || 'Invalid verification code');
      setVerificationCode('');
    } finally {
      setIsLoading(false);
    }
  };

  // If MFA is complete, redirect to intended destination
  if (mfaComplete) {
    const intendedPath = sessionStorage.getItem('mfa_redirect') || '/dashboard';
    sessionStorage.removeItem('mfa_redirect');
    return <Navigate to={intendedPath} replace />;
  }

  if (checkingMFA) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <div className="flex items-center gap-2 mb-2">
            <Shield className="h-6 w-6 text-primary" />
            <CardTitle>Multi-Factor Authentication Required</CardTitle>
          </div>
          <CardDescription>
            {step === 'warning' && 'As an administrator, you must enable MFA to continue.'}
            {step === 'setup' && 'Scan the QR code with your authenticator app.'}
            {step === 'verify' && 'Enter the verification code from your app.'}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {step === 'warning' && (
            <>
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

              <Button 
                onClick={startEnrollment} 
                className="w-full"
                disabled={isLoading}
              >
                <Smartphone className="mr-2 h-4 w-4" />
                {isLoading ? 'Initializing...' : 'Continue to Setup'}
              </Button>
            </>
          )}

          {step === 'setup' && totpUri && (
            <>
              <Alert>
                <Smartphone className="h-4 w-4" />
                <AlertDescription className="text-xs">
                  Scan this QR code with your authenticator app, then enter the 6-digit code to verify.
                </AlertDescription>
              </Alert>

              <div className="flex justify-center p-4 bg-background rounded-lg border">
                <QRCode 
                  value={totpUri} 
                  size={192}
                  style={{ height: "auto", maxWidth: "100%", width: "100%" }}
                />
              </div>

              <form onSubmit={verifyAndComplete} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="totp-code">Verification Code</Label>
                  <Input
                    id="totp-code"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={6}
                    value={verificationCode}
                    onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="000000"
                    className="text-center font-mono text-2xl tracking-widest"
                    autoFocus
                  />
                </div>

                <Button 
                  type="submit"
                  disabled={isLoading || verificationCode.length !== 6}
                  className="w-full"
                >
                  <Key className="mr-2 h-4 w-4" />
                  {isLoading ? 'Verifying...' : 'Verify & Enable MFA'}
                </Button>
              </form>
            </>
          )}

          {step === 'verify' && (
            <form onSubmit={verifyAndComplete} className="space-y-4">
              <Alert>
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription className="text-xs">
                  Enter the 6-digit code from your existing authenticator app to confirm MFA for this session.
                </AlertDescription>
              </Alert>

              <div className="space-y-2">
                <Label htmlFor="totp-code-verify">Verification Code</Label>
                <Input
                  id="totp-code-verify"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={6}
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="000000"
                  className="text-center font-mono text-2xl tracking-widest"
                  autoFocus
                />
              </div>

              <Button 
                type="submit"
                disabled={isLoading || verificationCode.length !== 6}
                className="w-full"
              >
                <Key className="mr-2 h-4 w-4" />
                {isLoading ? 'Verifying...' : 'Verify & Continue'}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default MFARequired;
