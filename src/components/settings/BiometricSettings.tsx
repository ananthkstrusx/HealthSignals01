import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Fingerprint, Shield } from 'lucide-react';
import { useBiometricAuth } from '@/hooks/useBiometricAuth';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

export const BiometricSettings: React.FC = () => {
  const {
    capabilities,
    isBiometricEnabled,
    disableBiometric,
    saveCredentials,
    getBiometricTypeName,
    checkBiometricEnabled,
  } = useBiometricAuth();
  const { toast } = useToast();
  const [showPasswordDialog, setShowPasswordDialog] = useState(false);
  const [password, setPassword] = useState('');
  const [isEnabling, setIsEnabling] = useState(false);

  const handleToggleBiometric = async (enabled: boolean) => {
    if (!enabled) {
      const success = await disableBiometric();
      if (success) {
        toast({
          title: "Biometric Login Disabled",
          description: "You will need to use your password to log in",
        });
        // Refresh state to ensure consistency
        await checkBiometricEnabled();
      }
    } else {
      setShowPasswordDialog(true);
    }
  };

  const handleEnableBiometric = async () => {
    if (!password) {
      toast({
        title: "Password Required",
        description: "Please enter your password to enable biometric authentication",
        variant: "destructive",
      });
      return;
    }

    setIsEnabling(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user?.email) {
        throw new Error('User email not found');
      }

      const success = await saveCredentials(user.email, password);
      
      if (success) {
        // Refresh state to ensure consistency with storage
        await checkBiometricEnabled();
        
        toast({
          title: "Biometric Authentication Enabled",
          description: `${getBiometricTypeName()} has been successfully enabled for quick login`,
        });
        setShowPasswordDialog(false);
        setPassword('');
      } else {
        toast({
          title: "Failed to Enable Biometric",
          description: "Please check your password and try again",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Error enabling biometric:', error);
      toast({
        title: "Error",
        description: "Failed to enable biometric authentication",
        variant: "destructive",
      });
    } finally {
      setIsEnabling(false);
    }
  };

  if (!capabilities.isAvailable) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Fingerprint className="h-5 w-5" />
            Biometric Authentication
          </CardTitle>
          <CardDescription>
            Biometric authentication is not available on this device
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Fingerprint className="h-5 w-5" />
          Biometric Authentication
        </CardTitle>
        <CardDescription>
          Use {getBiometricTypeName()} to quickly and securely access your account
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label htmlFor="biometric-toggle">Enable {getBiometricTypeName()}</Label>
            <p className="text-sm text-muted-foreground">
              {isBiometricEnabled
                ? `${getBiometricTypeName()} is enabled for quick login`
                : `Enable ${getBiometricTypeName()} for faster authentication`}
            </p>
          </div>
          <Switch
            id="biometric-toggle"
            checked={isBiometricEnabled}
            onCheckedChange={handleToggleBiometric}
          />
        </div>

        <div className="pt-4 border-t">
          <div className="flex items-start gap-3">
            <Shield className="h-5 w-5 text-muted-foreground mt-0.5" />
            <div className="space-y-1">
              <p className="text-sm font-medium">Security Information</p>
              <p className="text-xs text-muted-foreground">
                Your credentials are encrypted and stored securely on this device only.
                Biometric data never leaves your device.
              </p>
            </div>
          </div>
        </div>
      </CardContent>

      <Dialog open={showPasswordDialog} onOpenChange={setShowPasswordDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Enable {getBiometricTypeName()}</DialogTitle>
            <DialogDescription>
              Please enter your password to enable biometric authentication
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleEnableBiometric();
                  }
                }}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowPasswordDialog(false);
                setPassword('');
              }}
              disabled={isEnabling}
            >
              Cancel
            </Button>
            <Button onClick={handleEnableBiometric} disabled={isEnabling}>
              {isEnabling ? 'Enabling...' : 'Enable Biometric'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
};
