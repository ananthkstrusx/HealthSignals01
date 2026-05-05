import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Fingerprint, Smartphone, Monitor, Check, AlertCircle, Loader2, Tablet } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useBiometricAuth } from '@/hooks/useBiometricAuth';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useMobileDetection } from '@/hooks/useMobileDetection';
import { useToast } from '@/hooks/use-toast';
import { DeviceFingerprint } from '@/services/deviceFingerprint';

const BiometricEnrollment: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const { capabilities, authenticate, saveCredentials, getBiometricTypeName } = useBiometricAuth();
  const { isNative, deviceType } = useMobileDetection();
  const [enrolling, setEnrolling] = useState(false);
  const [enrolled, setEnrolled] = useState(false);
  const [hasExistingDevice, setHasExistingDevice] = useState(false);
  const [showPasswordDialog, setShowPasswordDialog] = useState(false);
  const [password, setPassword] = useState('');

  useEffect(() => {
    checkExistingDevice();
  }, [user]);

  const checkExistingDevice = async () => {
    if (!user) return;
    
    try {
      const { data, error } = await supabase
        .from('biometric_devices')
        .select('id')
        .eq('user_id', user.id)
        .limit(1);
      
      if (!error && data && data.length > 0) {
        setHasExistingDevice(true);
      }
    } catch (error) {
      console.error('Error checking existing device:', error);
    }
  };

  const handleEnroll = async () => {
    if (!user) return;
    
    console.debug('[BiometricEnrollment] Starting enrollment, isNative:', isNative);
    setEnrolling(true);
    
    try {
      // For browsers (Desktop/Laptop/Mobile web), we need the user's password first
      // This will create the WebAuthn credential which handles biometric prompting
      if (!isNative) {
        console.debug('[BiometricEnrollment] Browser mode - showing password dialog');
        setShowPasswordDialog(true);
        setEnrolling(false);
        return;
      }

      // For native apps ONLY, authenticate with biometric first to verify device capability
      console.debug('[BiometricEnrollment] Native mode - requesting biometric auth');
      const authenticated = await authenticate('Enroll biometric authentication for secure login');
      
      if (!authenticated) {
        console.debug('[BiometricEnrollment] Biometric auth failed or cancelled');
        toast({
          title: "Enrollment Cancelled",
          description: "Please complete biometric verification to enroll this device",
          variant: "default"
        });
        setEnrolling(false);
        return;
      }

      await completeEnrollment();
    } catch (error: any) {
      console.error('[BiometricEnrollment] Enrollment error:', error);
      toast({
        title: "Enrollment Failed",
        description: error.message || "Failed to enroll biometric authentication",
        variant: "destructive"
      });
      setEnrolling(false);
    }
  };

  const handlePasswordSubmit = async () => {
    if (!password || !user?.email) {
      toast({
        title: "Password Required",
        description: "Please enter your password to enable biometric authentication",
        variant: "destructive"
      });
      return;
    }

    console.debug('[BiometricEnrollment] Validating password and creating WebAuthn credential');
    setEnrolling(true);
    
    try {
      // First, validate the password by attempting to sign in
      console.debug('[BiometricEnrollment] Verifying password with Supabase');
      const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: password,
      });

      if (signInError) {
        console.error('[BiometricEnrollment] Password validation failed:', signInError);
        toast({
          title: "Invalid Password",
          description: "The password you entered is incorrect. Please try again.",
          variant: "destructive"
        });
        setEnrolling(false);
        return;
      }

      console.debug('[BiometricEnrollment] Password validated, creating WebAuthn credential');
      
      // For browsers, saveCredentials will create the WebAuthn credential and save device info
      // It will throw an error if something goes wrong
      await saveCredentials(user.email, password);
      
      console.debug('[BiometricEnrollment] Biometric enrollment successful');
      toast({
        title: "Biometric Enrolled",
        description: "Biometric authentication enabled for this device"
      });
      setEnrolled(true);
      setShowPasswordDialog(false);
      setPassword('');
      await checkExistingDevice();
      
      // Refresh the page to show updated status
      setTimeout(() => {
        window.location.reload();
      }, 1000);
    } catch (error: any) {
      console.error('[BiometricEnrollment] Enrollment error:', error);
      
      // Provide more specific error messages
      let errorMessage = "Failed to enroll biometric authentication";
      let errorTitle = "Enrollment Failed";
      
      if (error?.name === 'IframeBlockedError' || (error?.name === 'NotAllowedError' && String(error?.message || '').includes('feature is not enabled'))) {
        const newWin = window.open(window.location.href, '_blank', 'noopener');
        if (newWin) {
          errorTitle = 'Open in New Tab';
          errorMessage = 'Your browser blocked biometric setup in the preview. A new tab has been opened — continue there.';
        } else {
          errorTitle = 'Open in New Tab Required';
          errorMessage = 'Please open this page in a new tab to complete Windows Hello.';
        }
      } else if (error.name === 'NotAllowedError') {
        errorTitle = 'Permission Denied';
        errorMessage = 'You cancelled the biometric setup or denied permission. Please try again.';
      } else if (error.name === 'NotSupportedError') {
        errorTitle = 'Not Supported';
        errorMessage = "Your browser or device doesn't support Windows Hello or biometric authentication.";
      } else if (error.name === 'InvalidStateError') {
        errorTitle = 'Already Enrolled';
        errorMessage = 'This device may already be enrolled. Try refreshing the page.';
      } else if (error.name === 'AbortError') {
        errorTitle = 'Timed Out';
        errorMessage = 'The biometric setup timed out. Please try again.';
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      toast({
        title: errorTitle,
        description: errorMessage,
        variant: "destructive"
      });
      
      setEnrolling(false);
    }
  };

  const completeEnrollment = async () => {
    if (!user) return;

    try {
      // Get device ID
      let deviceId: string;
      if (isNative) {
        const { Preferences } = await import('@capacitor/preferences');
        const storedId = await Preferences.get({ key: 'biometric_device_id' });
        if (storedId.value) {
          deviceId = storedId.value;
        } else {
          const { Device } = await import('@capacitor/device');
          const deviceInfo = await Device.getId();
          deviceId = deviceInfo.identifier;
          await Preferences.set({ key: 'biometric_device_id', value: deviceId });
        }
      } else {
        const storedId = localStorage.getItem('biometric_device_id');
        if (storedId) {
          deviceId = storedId;
        } else {
          deviceId = crypto.randomUUID();
          localStorage.setItem('biometric_device_id', deviceId);
        }
      }

      // Get device info
      let deviceName = 'Unknown Device';
      let platform = 'unknown';
      
      if (isNative) {
        const { Device } = await import('@capacitor/device');
        const info = await Device.getInfo();
        platform = info.platform;
        deviceName = `${info.manufacturer || ''} ${info.model || ''}`.trim() || 'Mobile Device';
      } else {
        const userAgent = navigator.userAgent;
        if (userAgent.includes('Mac')) {
          platform = 'web';
          deviceName = 'Mac Browser';
        } else if (userAgent.includes('Windows')) {
          platform = 'web';
          deviceName = 'Windows Browser';
        } else if (userAgent.includes('Linux')) {
          platform = 'web';
          deviceName = 'Linux Browser';
        } else if (userAgent.includes('iPhone')) {
          platform = 'ios';
          deviceName = 'iPhone Browser';
        } else if (userAgent.includes('iPad')) {
          platform = 'ios';
          deviceName = 'iPad Browser';
        } else if (userAgent.includes('Android')) {
          platform = 'android';
          deviceName = 'Android Browser';
        }
      }

      // Generate device fingerprint
      const deviceFingerprint = await DeviceFingerprint.getOrCreate();
      console.log('[BiometricEnrollment] Generated device fingerprint:', deviceFingerprint.substring(0, 8) + '...');
      
      // Determine biometric type
      let biometricType = 'fingerprint';
      if (capabilities.biometryType.toString().includes('face')) {
        biometricType = 'face';
      } else if (capabilities.biometryType.toString().includes('iris')) {
        biometricType = 'iris';
      }

      // Save to database with fingerprint
      const { error } = await supabase
        .from('biometric_devices')
        .upsert({
          user_id: user.id,
          device_identifier: deviceId,
          device_name: deviceName,
          device_type: deviceType,
          biometric_type: biometricType,
          platform: platform,
          browser: navigator.userAgent,
          device_fingerprint: deviceFingerprint,
          last_used_at: new Date().toISOString(),
          enabled_at: new Date().toISOString(),
        }, {
          onConflict: 'user_id,device_identifier',
        });

      if (error) throw error;

      toast({
        title: "Biometric Enrolled",
        description: `${biometricType.charAt(0).toUpperCase() + biometricType.slice(1)} authentication enabled for this device`
      });

      setEnrolled(true);
      await checkExistingDevice();
      navigate('/account-security', { replace: true });
    } catch (error: any) {
      console.error('Enrollment error:', error);
      toast({
        title: "Enrollment Failed",
        description: error.message || "Failed to enroll biometric authentication",
        variant: "destructive"
      });
    } finally {
      setEnrolling(false);
    }
  };

  // Helper functions - must be defined before use
  const getPlatformIcon = () => {
    if (isNative) {
      if (deviceType === 'mobile') return <Smartphone className="h-5 w-5 text-primary" />;
      if (deviceType === 'tablet') return <Tablet className="h-5 w-5 text-primary" />;
      return <Monitor className="h-5 w-5 text-primary" />;
    }
    
    // For browsers, detect device type from user agent
    const userAgent = navigator.userAgent.toLowerCase();
    if (userAgent.includes('mobile') || userAgent.includes('android')) {
      return <Smartphone className="h-5 w-5 text-primary" />;
    } else if (userAgent.includes('tablet') || userAgent.includes('ipad')) {
      return <Tablet className="h-5 w-5 text-primary" />;
    }
    return <Monitor className="h-5 w-5 text-primary" />;
  };

  const getBiometricTypeLabel = () => {
    // For browsers with WebAuthn support, provide OS-specific names
    if (!isNative && capabilities.isAvailable) {
      const userAgent = navigator.userAgent.toLowerCase();
      if (userAgent.includes('mac')) {
        return 'Touch ID / Face ID';
      } else if (userAgent.includes('windows')) {
        return 'Windows Hello (Fingerprint, Face, or PIN)';
      }
      return 'Biometric Authentication';
    }
    
    // For native apps
    const typeStr = capabilities.biometryType.toString().toLowerCase();
    if (typeStr.includes('face')) return 'Face Recognition';
    if (typeStr.includes('iris')) return 'Iris Scan';
    if (typeStr.includes('fingerprint') || typeStr.includes('touch')) return 'Fingerprint';
    return 'Biometric Authentication';
  };

  const getPlatformName = () => {
    if (isNative) {
      return deviceType === 'mobile' ? 'Mobile App' : 'Tablet App';
    }
    
    // Detect browser device type
    const userAgent = navigator.userAgent.toLowerCase();
    if (userAgent.includes('mobile') || userAgent.includes('android')) {
      return 'Mobile Browser';
    } else if (userAgent.includes('tablet') || userAgent.includes('ipad')) {
      return 'Tablet Browser';
    } else if (userAgent.includes('mac') || userAgent.includes('windows') || userAgent.includes('linux')) {
      return 'Desktop Browser';
    }
    return 'Browser';
  };

  // Show "Add Another Device" option for existing users
  if (hasExistingDevice) {
    // Show option to add current device if not already enrolled
    return (
      <Card id="biometric-enrollment" className="border-primary/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Fingerprint className="h-5 w-5" />
            Add Another Biometric Device
          </CardTitle>
          <CardDescription>
            You have biometric authentication enabled. Add this device for quick access.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Device Capability Status */}
          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div className="flex items-center gap-3">
              {getPlatformIcon()}
              <div>
                <div className="font-medium">
                  {getPlatformName()}
                </div>
                <div className="text-sm text-muted-foreground">
                  {capabilities.isAvailable ? getBiometricTypeLabel() : 'No biometric available'}
                </div>
              </div>
            </div>
            <Badge variant={capabilities.isAvailable ? 'default' : 'secondary'}>
              {capabilities.isAvailable ? (
                <>
                  <Check className="h-3 w-3 mr-1" />
                  Available
                </>
              ) : (
                <>
                  <AlertCircle className="h-3 w-3 mr-1" />
                  Not Available
                </>
              )}
            </Badge>
          </div>

          {capabilities.isAvailable ? (
            <>
              <Alert>
                <Fingerprint className="h-4 w-4" />
                <AlertDescription>
                  Add this {getPlatformName()} to your trusted devices for biometric login.
                </AlertDescription>
              </Alert>
              
              <Button 
                onClick={handleEnroll} 
                disabled={enrolling || !user}
                className="w-full"
                size="lg"
              >
                {enrolling ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Enrolling...
                  </>
                ) : (
                  <>
                    <Fingerprint className="mr-2 h-4 w-4" />
                    Add This Device
                  </>
                )}
              </Button>
            </>
          ) : (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription className="space-y-2">
                <p className="font-semibold">Biometric authentication is not available on this device.</p>
                <p className="text-sm">
                  {!isNative && (
                    <>
                      <strong>Mobile Browser Requirements:</strong>
                      <br />
                      • Your device must have biometric hardware (Face ID, Touch ID, or fingerprint sensor) enabled
                      <br />
                      • Use Safari on iOS or Chrome on Android for best compatibility
                      <br />
                      • Ensure you're accessing the site over HTTPS
                      <br />
                      • Check your browser's site permissions
                    </>
                  )}
                </p>
                <p className="text-xs text-muted-foreground">
                  Check the browser console for detailed diagnostic information.
                </p>
              </AlertDescription>
            </Alert>
          )}
        </CardContent>

        {/* Password Dialog for Browser Enrollment */}
        <Dialog open={showPasswordDialog} onOpenChange={setShowPasswordDialog}>
          <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Fingerprint className="h-5 w-5 text-primary" />
              Add Biometric Device
            </DialogTitle>
            <DialogDescription>
              Enter your password to verify your identity.
            </DialogDescription>
          </DialogHeader>
          <Alert className="mx-6">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              <strong>Next step:</strong> After entering your password, your browser will automatically prompt you to set up {getBiometricTypeLabel()} for this device.
            </AlertDescription>
          </Alert>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="password">Account Password</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && password) {
                      handlePasswordSubmit();
                    }
                  }}
                  placeholder="Enter your account password"
                  disabled={enrolling}
                  autoFocus
                />
                <p className="text-xs text-muted-foreground">
                  This is the password you use to log into your account
                </p>
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setShowPasswordDialog(false);
                  setPassword('');
                }}
                disabled={enrolling}
              >
                Cancel
              </Button>
              <Button onClick={handlePasswordSubmit} disabled={enrolling || !password}>
                {enrolling ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Setting up...
                  </>
                ) : (
                  <>
                    <Fingerprint className="mr-2 h-4 w-4" />
                    Continue
                  </>
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </Card>
    );
  }

  return (
    <Card id="biometric-enrollment" className="border-primary/20">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Fingerprint className="h-5 w-5" />
          Enable Biometric Login
        </CardTitle>
        <CardDescription>
          Set up biometric authentication for quick and secure access
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Device Capability Status */}
        <div className="flex items-center justify-between p-4 border rounded-lg">
          <div className="flex items-center gap-3">
            {getPlatformIcon()}
            <div>
              <div className="font-medium">
                {getPlatformName()}
              </div>
              <div className="text-sm text-muted-foreground">
                {capabilities.isAvailable ? getBiometricTypeLabel() : 'No biometric available'}
              </div>
            </div>
          </div>
          <Badge variant={capabilities.isAvailable ? 'default' : 'secondary'}>
            {capabilities.isAvailable ? (
              <>
                <Check className="h-3 w-3 mr-1" />
                Available
              </>
            ) : (
              <>
                <AlertCircle className="h-3 w-3 mr-1" />
                Not Available
              </>
            )}
          </Badge>
        </div>

        {/* Enrollment Status */}
        {enrolled ? (
          <Alert className="border-green-500/50 bg-green-50 dark:bg-green-950">
            <Check className="h-4 w-4 text-green-600 dark:text-green-400" />
            <AlertDescription className="text-green-700 dark:text-green-300">
              Biometric authentication successfully enabled! Refreshing...
            </AlertDescription>
          </Alert>
        ) : capabilities.isAvailable ? (
          <>
            <Alert>
              <Fingerprint className="h-4 w-4" />
              <AlertDescription>
                {isNative
                  ? 'Your device supports biometric authentication. Click below to enable secure login.'
                  : `Your ${getPlatformName()} supports ${getBiometricTypeLabel()}. Click below to enroll and enable secure biometric login for this device.`}
              </AlertDescription>
            </Alert>
            
            <Button 
              onClick={handleEnroll} 
              disabled={enrolling || !user}
              className="w-full"
              size="lg"
            >
              {enrolling ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Enrolling...
                </>
              ) : (
                <>
                  <Fingerprint className="mr-2 h-4 w-4" />
                  Enable {getBiometricTypeLabel()}
                </>
              )}
            </Button>
          </>
        ) : (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              {isNative
                ? 'Biometric authentication is not available on this device. Make sure biometric sensors are configured in your device settings.'
                : 'Biometric authentication is not available on this device. To use biometric login, you need: (1) A modern browser (Chrome, Safari, Edge, or Firefox), (2) Biometric hardware configured on your device (Touch ID, Face ID, Windows Hello, or fingerprint reader), and (3) A secure HTTPS connection.'}
            </AlertDescription>
          </Alert>
        )}

        {/* Information */}
        <div className="text-xs text-muted-foreground space-y-1 pt-2 border-t">
          <p>• Biometric data never leaves your device</p>
          <p>• You can remove this device anytime</p>
          <p>• Your password remains your backup authentication method</p>
        </div>
      </CardContent>

      {/* Password Dialog for Browser Enrollment */}
      <Dialog open={showPasswordDialog} onOpenChange={setShowPasswordDialog}>
        <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Fingerprint className="h-5 w-5 text-primary" />
            Enable Biometric Authentication
          </DialogTitle>
          <DialogDescription>
            Enter your password to verify your identity.
          </DialogDescription>
        </DialogHeader>
        <Alert className="mx-6">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            <strong>Next step:</strong> After entering your password, your browser will automatically prompt you to set up {getBiometricTypeLabel()} for this device.
          </AlertDescription>
        </Alert>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="password">Account Password</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && password) {
                    handlePasswordSubmit();
                  }
                }}
                placeholder="Enter your account password"
                disabled={enrolling}
                autoFocus
              />
              <p className="text-xs text-muted-foreground">
                This is the password you use to log into your account
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowPasswordDialog(false);
                setPassword('');
              }}
              disabled={enrolling}
            >
              Cancel
            </Button>
            <Button onClick={handlePasswordSubmit} disabled={enrolling || !password}>
              {enrolling ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Setting up...
                </>
              ) : (
                <>
                  <Fingerprint className="mr-2 h-4 w-4" />
                  Continue
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
};

export default BiometricEnrollment;
