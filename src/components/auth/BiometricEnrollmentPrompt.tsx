import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useNavigate } from 'react-router-dom';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Fingerprint, Shield, X } from 'lucide-react';
import { SecureDataLogger } from '@/utils/secureDataLogger';

const PROMPT_DISMISSED_KEY = 'biometric_enrollment_prompt_dismissed';
const PROMPT_SHOWN_KEY = 'biometric_enrollment_prompt_shown';

export const BiometricEnrollmentPrompt: React.FC = () => {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [showPrompt, setShowPrompt] = useState(false);
  const [hasExistingDevice, setHasExistingDevice] = useState(false);
  const [isSupported, setIsSupported] = useState(false);
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    const checkAndShowPrompt = async () => {
      if (!isAuthenticated || !user?.id) {
        setIsChecking(false);
        return;
      }

      // Check if user dismissed the prompt before
      const dismissed = localStorage.getItem(PROMPT_DISMISSED_KEY);
      if (dismissed === 'true') {
        setIsChecking(false);
        return;
      }

      // Check if we've already shown the prompt in this session
      const shownInSession = sessionStorage.getItem(PROMPT_SHOWN_KEY);
      if (shownInSession === 'true') {
        setIsChecking(false);
        return;
      }

      // Check if biometric authentication is supported (WebAuthn)
      let supported = false;
      try {
        if (window.PublicKeyCredential) {
          supported = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
        }
      } catch (error) {
        SecureDataLogger.error('Error checking WebAuthn support', error);
      }
      
      setIsSupported(supported);

      if (!supported) {
        setIsChecking(false);
        return;
      }

      // Check if user already has biometric devices enrolled
      try {
        const { data: devices, error } = await supabase
          .from('biometric_devices')
          .select('id, is_active')
          .eq('user_id', user.id)
          .limit(1);

        if (error) {
          SecureDataLogger.error('Error checking biometric devices', error);
          setIsChecking(false);
          return;
        }

        const hasDevices = devices && devices.length > 0;
        setHasExistingDevice(hasDevices);

        // Only show prompt if:
        // 1. Biometric is supported
        // 2. User doesn't have any devices enrolled
        // 3. User hasn't dismissed the prompt
        if (supported && !hasDevices && dismissed !== 'true') {
          // Wait a moment before showing to let the UI settle
          setTimeout(() => {
            setShowPrompt(true);
            sessionStorage.setItem(PROMPT_SHOWN_KEY, 'true');
          }, 1500);
        }
      } catch (error) {
        SecureDataLogger.error('Error checking biometric enrollment', error);
      } finally {
        setIsChecking(false);
      }
    };

    checkAndShowPrompt();
  }, [user?.id, isAuthenticated]);

  const handleSetupNow = () => {
    setShowPrompt(false);
    if (window.location.pathname.includes('/account-security')) {
      const el = document.getElementById('biometric-enrollment');
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      navigate('/account-security', { replace: true });
    }
  };
  const handleDismiss = () => {
    setShowPrompt(false);
    localStorage.setItem(PROMPT_DISMISSED_KEY, 'true');
  };

  const handleRemindLater = () => {
    setShowPrompt(false);
    sessionStorage.setItem(PROMPT_SHOWN_KEY, 'true');
  };

  if (!showPrompt || isChecking) {
    return null;
  }

  return (
    <Dialog open={showPrompt} onOpenChange={(open) => !open && handleRemindLater()}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <div className="flex items-center gap-3 mb-2">
            <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
              <Fingerprint className="h-6 w-6 text-primary" />
            </div>
            <DialogTitle className="text-xl">Secure Your Account with Biometric Authentication</DialogTitle>
          </div>
          <DialogDescription className="text-base pt-2">
            Enhance your account security by enabling biometric authentication. Access your account faster and more securely using:
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <Alert className="border-primary/20 bg-primary/5">
            <Shield className="h-4 w-4 text-primary" />
            <AlertDescription className="ml-2">
              <strong className="text-foreground">Available on all your devices:</strong>
              <ul className="mt-2 space-y-1 text-sm">
                <li>• <strong>Windows:</strong> Windows Hello (Fingerprint, Face, or PIN)</li>
                <li>• <strong>Mac:</strong> Touch ID or Face ID</li>
                <li>• <strong>Mobile:</strong> Fingerprint or Face recognition</li>
              </ul>
            </AlertDescription>
          </Alert>

          <div className="bg-muted/50 p-4 rounded-lg">
            <h4 className="font-semibold text-sm mb-2">Benefits:</h4>
            <ul className="text-sm space-y-1.5 text-muted-foreground">
              <li>✓ Faster login without typing passwords</li>
              <li>✓ Enhanced security with biometric verification</li>
              <li>✓ Works across all your devices</li>
              <li>✓ Set up takes less than 30 seconds</li>
            </ul>
          </div>
        </div>

        <DialogFooter className="flex-col sm:flex-row gap-2">
          <Button
            variant="ghost"
            onClick={handleDismiss}
            className="order-3 sm:order-1"
          >
            <X className="h-4 w-4 mr-2" />
            Don't show again
          </Button>
          <Button
            variant="outline"
            onClick={handleRemindLater}
            className="order-2"
          >
            Remind me later
          </Button>
          <Button
            onClick={handleSetupNow}
            className="order-1 sm:order-3"
          >
            <Fingerprint className="h-4 w-4 mr-2" />
            Set up now
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
