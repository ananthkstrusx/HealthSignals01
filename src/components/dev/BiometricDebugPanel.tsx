/**
 * Biometric Debug Panel - Development Only
 * 
 * Shows current biometric state, stored credentials, and platform detection.
 * Provides debugging tools for biometric authentication issues.
 */

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { 
  Bug, 
  RefreshCw, 
  Trash2, 
  CheckCircle, 
  XCircle, 
  AlertTriangle,
  Smartphone,
  Monitor,
  Fingerprint
} from 'lucide-react';
import { 
  validateCredentialsIntegrity, 
  repairMissingCredentials, 
  clearCorruptedCredentials,
  detectPlatform,
  getPlatformLogPrefix,
  type CredentialValidationResult 
} from '@/services/biometricCredentialValidator';
import { useBiometricAuth } from '@/hooks/useBiometricAuth';
import { Capacitor } from '@capacitor/core';

interface BiometricDebugPanelProps {
  className?: string;
}

export const BiometricDebugPanel: React.FC<BiometricDebugPanelProps> = ({ className }) => {
  const [validation, setValidation] = useState<CredentialValidationResult | null>(null);
  const [isValidating, setIsValidating] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  const [isRepairing, setIsRepairing] = useState(false);
  const [storageSnapshot, setStorageSnapshot] = useState<Record<string, string | null>>({});
  
  const { capabilities, isBiometricEnabled, getBiometricTypeName } = useBiometricAuth();
  
  const platform = detectPlatform();
  const logPrefix = getPlatformLogPrefix();
  const isNative = Capacitor.isNativePlatform();
  
  // Load initial state
  useEffect(() => {
    refreshState();
  }, []);
  
  const refreshState = async () => {
    setIsValidating(true);
    try {
      const result = await validateCredentialsIntegrity();
      setValidation(result);
      
      // Capture localStorage snapshot
      if (!isNative) {
        setStorageSnapshot({
          webauthn_credential_id: localStorage.getItem('webauthn_credential_id'),
          encrypted_credentials: localStorage.getItem('encrypted_credentials') ? '[ENCRYPTED DATA]' : null,
          biometric_device_salt: localStorage.getItem('biometric_device_salt') ? '[SALT DATA]' : null,
          biometric_device_id: localStorage.getItem('biometric_device_id'),
          biometric_enabled: localStorage.getItem('biometric_enabled'),
          biometric_rpid: localStorage.getItem('biometric_rpid'),
        });
      }
    } catch (error) {
      console.error('Validation error:', error);
    } finally {
      setIsValidating(false);
    }
  };
  
  const handleClearAll = async () => {
    if (!confirm('This will clear all biometric credentials. You will need to re-enroll. Continue?')) {
      return;
    }
    
    setIsClearing(true);
    try {
      await clearCorruptedCredentials();
      await refreshState();
    } finally {
      setIsClearing(false);
    }
  };
  
  const handleRepair = async () => {
    setIsRepairing(true);
    try {
      await repairMissingCredentials();
      await refreshState();
    } finally {
      setIsRepairing(false);
    }
  };
  
  const StatusIcon = ({ ok }: { ok: boolean }) => 
    ok ? <CheckCircle className="h-4 w-4 text-green-500" /> : <XCircle className="h-4 w-4 text-red-500" />;
  
  // Only show in development
  if (import.meta.env.PROD) {
    return null;
  }
  
  return (
    <Card className={className}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bug className="h-5 w-5 text-orange-500" />
            <CardTitle className="text-lg">Biometric Debug Panel</CardTitle>
          </div>
          <Badge variant="outline" className="text-xs">DEV ONLY</Badge>
        </div>
        <CardDescription>
          Debug biometric authentication issues • {logPrefix}
        </CardDescription>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Platform Info */}
        <div className="flex items-center gap-4 text-sm">
          <div className="flex items-center gap-2">
            {isNative ? <Smartphone className="h-4 w-4" /> : <Monitor className="h-4 w-4" />}
            <span className="font-medium">{platform.toUpperCase()}</span>
          </div>
          <div className="flex items-center gap-2">
            <Fingerprint className="h-4 w-4" />
            <span>{getBiometricTypeName()}</span>
          </div>
          <Badge variant={capabilities.isAvailable ? 'default' : 'secondary'}>
            {capabilities.isAvailable ? 'Available' : 'Not Available'}
          </Badge>
        </div>
        
        <Separator />
        
        {/* Validation Results */}
        {validation && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-medium text-sm">Credential Validation</span>
              <Badge variant={validation.isValid ? 'default' : 'destructive'}>
                {validation.isValid ? 'Valid' : 'Invalid'}
              </Badge>
            </div>
            
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div className="flex items-center gap-2">
                <StatusIcon ok={validation.hasWebAuthnCredential} />
                <span>WebAuthn Credential</span>
              </div>
              <div className="flex items-center gap-2">
                <StatusIcon ok={validation.hasEncryptedCredentials} />
                <span>Encrypted Credentials</span>
              </div>
              <div className="flex items-center gap-2">
                <StatusIcon ok={validation.hasDeviceSalt} />
                <span>Device Salt</span>
              </div>
              <div className="flex items-center gap-2">
                <StatusIcon ok={validation.hasDeviceId} />
                <span>Device ID</span>
              </div>
            </div>
            
            {validation.errors.length > 0 && (
              <Alert variant="destructive" className="py-2">
                <AlertDescription className="text-xs">
                  <strong>Errors:</strong>
                  <ul className="mt-1 list-disc pl-4">
                    {validation.errors.map((e, i) => <li key={i}>{e}</li>)}
                  </ul>
                </AlertDescription>
              </Alert>
            )}
            
            {validation.warnings.length > 0 && (
              <Alert className="py-2 border-yellow-500/50 bg-yellow-500/10">
                <AlertTriangle className="h-4 w-4 text-yellow-500" />
                <AlertDescription className="text-xs ml-2">
                  <strong>Warnings:</strong>
                  <ul className="mt-1 list-disc pl-4">
                    {validation.warnings.map((w, i) => <li key={i}>{w}</li>)}
                  </ul>
                </AlertDescription>
              </Alert>
            )}
          </div>
        )}
        
        <Separator />
        
        {/* Storage Snapshot (Browser only) */}
        {!isNative && Object.keys(storageSnapshot).length > 0 && (
          <div className="space-y-2">
            <span className="font-medium text-sm">LocalStorage Keys</span>
            <div className="bg-muted/50 rounded-md p-2 text-xs font-mono space-y-1">
              {Object.entries(storageSnapshot).map(([key, value]) => (
                <div key={key} className="flex justify-between">
                  <span className="text-muted-foreground">{key}:</span>
                  <span className={value ? 'text-green-600' : 'text-red-500'}>
                    {value || 'null'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
        
        <Separator />
        
        {/* Hook State */}
        <div className="space-y-2">
          <span className="font-medium text-sm">Hook State</span>
          <div className="bg-muted/50 rounded-md p-2 text-xs font-mono space-y-1">
            <div className="flex justify-between">
              <span className="text-muted-foreground">isBiometricEnabled:</span>
              <span className={isBiometricEnabled ? 'text-green-600' : 'text-red-500'}>
                {String(isBiometricEnabled)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">capabilities.isAvailable:</span>
              <span className={capabilities.isAvailable ? 'text-green-600' : 'text-red-500'}>
                {String(capabilities.isAvailable)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">biometryType:</span>
              <span>{capabilities.biometryType}</span>
            </div>
          </div>
        </div>
        
        <Separator />
        
        {/* Actions */}
        <div className="flex flex-wrap gap-2">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={refreshState}
            disabled={isValidating}
          >
            <RefreshCw className={`h-4 w-4 mr-1 ${isValidating ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          
          <Button 
            variant="outline" 
            size="sm" 
            onClick={handleRepair}
            disabled={isRepairing}
          >
            Repair
          </Button>
          
          <Button 
            variant="destructive" 
            size="sm" 
            onClick={handleClearAll}
            disabled={isClearing}
          >
            <Trash2 className="h-4 w-4 mr-1" />
            Clear All
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
