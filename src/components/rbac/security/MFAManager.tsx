import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { Smartphone, Key, Shield } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import QRCode from 'react-qr-code';

export const MFAManager: React.FC = () => {
  const [totpSecret, setTotpSecret] = useState<string>('');
  const [totpCode, setTotpCode] = useState('');
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [mfaEnabled, setMfaEnabled] = useState(false);
  const [isEnrolling, setIsEnrolling] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();

  const [factorId, setFactorId] = useState<string>('');

  useEffect(() => {
    checkMFAStatus();
  }, [user]);

  const checkMFAStatus = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase.auth.mfa.listFactors();
      
      if (error) {
        console.error('Error checking MFA status:', error);
        return;
      }

      const totpFactors = data?.totp || [];
      const verifiedFactor = totpFactors.find(f => f.status === 'verified');
      
      if (verifiedFactor) {
        setMfaEnabled(true);
        setFactorId(verifiedFactor.id);
      }
      // Don't clean up unverified factors here - let generateQRCode handle it
    } catch (error) {
      console.error('Error checking MFA status:', error);
    }
  };

  const generateQRCode = async () => {
    if (!user) return;

    setIsEnrolling(true);
    try {
      // Step 1: Clean up ALL existing TOTP factors (verified and unverified)
      toast({
        title: 'Preparing Setup',
        description: 'Cleaning up previous MFA configurations...',
      });

      const { data: factors } = await supabase.auth.mfa.listFactors();
      const allFactors = factors?.totp || [];
      
      if (allFactors.length > 0) {
        console.log(`Cleaning up ${allFactors.length} existing MFA factor(s)...`);
        
        // Use Promise.all to ensure all cleanups complete before proceeding
        const cleanupResults = await Promise.allSettled(
          allFactors.map(factor => supabase.auth.mfa.unenroll({ factorId: factor.id }))
        );
        
        // Log cleanup results
        cleanupResults.forEach((result, index) => {
          if (result.status === 'rejected') {
            console.error(`Failed to cleanup factor ${allFactors[index].id}:`, result.reason);
          }
        });
        
        // Step 2: Add delay to ensure Supabase state is fully updated
        await new Promise(resolve => setTimeout(resolve, 1000));
      }

      // Step 3: Enroll a new TOTP factor with unique name
      toast({
        title: 'Creating Setup',
        description: 'Generating new MFA configuration...',
      });

      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: 'totp',
        friendlyName: `Authenticator App ${new Date().getTime()}`,
      });

      if (error) throw error;

      // Log the full enrollment response for debugging
      console.log('MFA Enrollment Response:', JSON.stringify(data, null, 2));

      // Extract the TOTP URI from the response
      // Supabase returns the otpauth:// URI in data.totp.uri (not qr_code)
      const totpUri = data.totp.uri || data.totp.qr_code;
      
      // Validate the URI format
      if (!totpUri) {
        throw new Error('No TOTP URI received from Supabase');
      }
      
      if (!totpUri.startsWith('otpauth://')) {
        console.error('Invalid TOTP URI format:', totpUri);
        throw new Error('Invalid TOTP URI format received');
      }
      
      console.log('TOTP URI successfully extracted:', totpUri.substring(0, 50) + '...');
      console.log('TOTP URI length:', totpUri.length);
      
      setTotpSecret(totpUri);
      setFactorId(data.id);
      
      toast({
        title: 'Setup Ready',
        description: 'Scan the QR code with your authenticator app',
      });
    } catch (error: any) {
      const errorMessage = error.message || 'Failed to generate QR code';
      
      toast({
        title: 'Setup Failed',
        description: `${errorMessage}. Try using the "Reset MFA" button below.`,
        variant: 'destructive',
      });
      
      console.error('MFA setup error details:', {
        message: error.message,
        stack: error.stack,
        error: error
      });
    } finally {
      setIsEnrolling(false);
    }
  };

  const resetMFA = async () => {
    if (!user) return;

    try {
      toast({
        title: 'Resetting MFA',
        description: 'Clearing all MFA factors...',
      });

      const { data: factors } = await supabase.auth.mfa.listFactors();
      const allFactors = factors?.totp || [];
      
      console.log(`Found ${allFactors.length} factors to clear`);
      
      if (allFactors.length > 0) {
        const cleanupResults = await Promise.allSettled(
          allFactors.map(factor => supabase.auth.mfa.unenroll({ factorId: factor.id }))
        );
        
        const successCount = cleanupResults.filter(r => r.status === 'fulfilled').length;
        console.log(`Successfully cleared ${successCount}/${allFactors.length} factors`);
      }

      setMfaEnabled(false);
      setTotpSecret('');
      setTotpCode('');
      setFactorId('');
      
      toast({
        title: 'MFA Reset Complete',
        description: 'All MFA configurations have been cleared. You can now set up MFA again.',
      });
      
      // Refresh status after a delay
      setTimeout(() => checkMFAStatus(), 1000);
    } catch (error: any) {
      console.error('Error resetting MFA:', error);
      toast({
        title: 'Reset Failed',
        description: error.message || 'Failed to reset MFA',
        variant: 'destructive',
      });
    }
  };

  const verifyAndEnableMFA = async () => {
    if (!user || !totpCode || !factorId) return;

    try {
      const cleanCode = totpCode.trim();
      
      // Verify the TOTP code
      const { data, error } = await supabase.auth.mfa.challengeAndVerify({
        factorId: factorId,
        code: cleanCode,
      });

      if (error) throw error;

      setMfaEnabled(true);
      setTotpSecret('');
      setTotpCode('');
      setFactorId('');
      
      toast({
        title: 'MFA Enabled',
        description: 'Two-factor authentication has been successfully enabled.',
      });
    } catch (error: any) {
      toast({
        title: 'Invalid Code',
        description: error.message || 'The verification code is incorrect. Please try again.',
        variant: 'destructive',
      });
    }
  };

  const disableMFA = async () => {
    if (!user || !factorId) return;

    try {
      const { error } = await supabase.auth.mfa.unenroll({
        factorId: factorId,
      });

      if (error) throw error;

      setMfaEnabled(false);
      setFactorId('');
      
      toast({
        title: 'MFA Disabled',
        description: 'Two-factor authentication has been disabled.',
      });
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to disable MFA',
        variant: 'destructive',
      });
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 sm:h-5 sm:w-5" />
          <CardTitle className="text-base sm:text-lg">Multi-Factor Authentication</CardTitle>
        </div>
        <CardDescription className="text-sm">
          Secure your account with time-based one-time passwords (TOTP)
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="space-y-1">
            <h4 className="font-medium text-sm sm:text-base">MFA Status</h4>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Two-factor authentication using authenticator app
            </p>
          </div>
          <Badge variant={mfaEnabled ? 'default' : 'secondary'} className="self-start sm:self-center">
            {mfaEnabled ? 'Enabled' : 'Disabled'}
          </Badge>
        </div>

        {!mfaEnabled && !totpSecret && (
          <div className="flex flex-col sm:flex-row gap-2">
            <Button onClick={generateQRCode} disabled={isEnrolling} className="w-full sm:w-auto">
              <Smartphone className="mr-2 h-4 w-4" />
              {isEnrolling ? 'Setting up...' : 'Setup MFA'}
            </Button>
            <Button onClick={resetMFA} variant="outline" className="w-full sm:w-auto">
              Reset MFA
            </Button>
          </div>
        )}

        {totpSecret && (
          <div className="space-y-4">
            <Alert>
              <Smartphone className="h-4 w-4" />
              <AlertDescription>
                Scan this QR code with your authenticator app (Google Authenticator, Microsoft Authenticator, Authy, etc.)
              </AlertDescription>
            </Alert>

            <div className="flex justify-center p-4 sm:p-6 bg-white dark:bg-gray-900 rounded-lg border">
              <QRCode value={totpSecret} size={200} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="totp-code" className="text-sm">Verification Code</Label>
              <Input
                id="totp-code"
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ''))}
                placeholder="Enter 6-digit code"
                maxLength={6}
                className="text-center font-mono text-lg"
              />
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <Button onClick={verifyAndEnableMFA} disabled={!totpCode || totpCode.length !== 6} className="w-full sm:flex-1">
                <Key className="mr-2 h-4 w-4" />
                Verify & Enable MFA
              </Button>
              <Button onClick={resetMFA} variant="outline" className="w-full sm:w-auto">
                Cancel & Reset
              </Button>
            </div>
          </div>
        )}

        {mfaEnabled && (
          <div className="space-y-4">
            <div className="bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-lg p-3">
              <div className="flex items-start gap-2">
                <Shield className="h-4 w-4 mt-0.5 flex-shrink-0" />
                <p className="text-xs sm:text-sm text-green-800 dark:text-green-200">
                  MFA is active. You'll be prompted for a verification code after password login.
                </p>
              </div>
            </div>

            <Button variant="destructive" onClick={disableMFA} className="w-full sm:w-auto">
              Disable MFA
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
