import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Shield, CheckCircle, XCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { MFASetup } from '@/components/auth/MFASetup';
import { toast } from 'sonner';

export const MFAManagement: React.FC = () => {
  const [mfaEnabled, setMfaEnabled] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [showSetup, setShowSetup] = useState(false);

  useEffect(() => {
    checkMFAStatus();
  }, []);

  const checkMFAStatus = async () => {
    try {
      const { data, error } = await supabase.auth.mfa.listFactors();
      
      if (error) throw error;

      const hasTOTP = data?.totp && data.totp.length > 0;
      setMfaEnabled(hasTOTP);
    } catch (error) {
      console.error('Error checking MFA status:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDisableMFA = async () => {
    try {
      const { data: factors } = await supabase.auth.mfa.listFactors();
      const totpFactor = factors?.totp?.[0];

      if (totpFactor) {
        const { error } = await supabase.auth.mfa.unenroll({
          factorId: totpFactor.id,
        });

        if (error) throw error;

        setMfaEnabled(false);
        toast.success('MFA disabled successfully');
        checkMFAStatus();
      }
    } catch (error: any) {
      console.error('Error disabling MFA:', error);
      toast.error(error.message || 'Failed to disable MFA');
    }
  };

  const handleSetupComplete = () => {
    setShowSetup(false);
    setMfaEnabled(true);
    checkMFAStatus();
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Multi-Factor Authentication
          </CardTitle>
          <CardDescription>Loading MFA status...</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  if (showSetup) {
    return (
      <div className="flex justify-center">
        <MFASetup 
          onComplete={handleSetupComplete}
          onCancel={() => setShowSetup(false)}
        />
      </div>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Shield className="h-5 w-5" />
          Multi-Factor Authentication (MFA)
        </CardTitle>
        <CardDescription>
          Add an extra layer of security to your account
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Alert variant={mfaEnabled ? "default" : "destructive"}>
          {mfaEnabled ? (
            <CheckCircle className="h-4 w-4" />
          ) : (
            <XCircle className="h-4 w-4" />
          )}
          <AlertDescription>
            {mfaEnabled 
              ? 'Two-factor authentication is enabled on your account. Your account has an additional layer of security.'
              : 'Two-factor authentication is not enabled. Enable it to better protect your account and sensitive health data.'}
          </AlertDescription>
        </Alert>

        {!mfaEnabled && (
          <Alert>
            <Shield className="h-4 w-4" />
            <AlertDescription>
              <strong>HIPAA Recommendation:</strong> As a healthcare platform handling Protected Health Information (PHI),
              enabling MFA is strongly recommended for all users, especially medical providers and administrators.
            </AlertDescription>
          </Alert>
        )}

        <div className="space-y-2">
          {mfaEnabled ? (
            <Button
              variant="destructive"
              onClick={handleDisableMFA}
              className="w-full sm:w-auto"
            >
              Disable MFA
            </Button>
          ) : (
            <Button
              onClick={() => setShowSetup(true)}
              className="w-full sm:w-auto"
            >
              Enable MFA
            </Button>
          )}
        </div>

        {mfaEnabled && (
          <div className="text-sm text-muted-foreground">
            <p className="font-semibold mb-2">What's protected:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>Patient medical records and biomarker data</li>
              <li>AI-generated health assessments</li>
              <li>Medical team consent management</li>
              <li>Disease progression tracking data</li>
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
