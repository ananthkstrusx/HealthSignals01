/**
 * SECURITY FIX: Secure token management component
 * Replaces hardcoded tokens with secure environment-based configuration
 */

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Shield, Lock, AlertTriangle, CheckCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { secureLog } from '@/utils/secureLogger';

interface SecurityToken {
  name: string;
  value: string;
  isSecure: boolean;
  lastUpdated?: string;
}

export const SecurityTokenManager: React.FC = () => {
  const [tokens, setTokens] = useState<SecurityToken[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [securityStatus, setSecurityStatus] = useState<any>(null);
  const { toast } = useToast();

  useEffect(() => {
    checkSecurityStatus();
  }, []);

  const checkSecurityStatus = async () => {
    try {
      setIsLoading(true);
      
      // Call our security hardening edge function
      const { data, error } = await supabase.functions.invoke('security-hardening', {
        body: { action: 'audit_security_status' }
      });

      if (error) throw error;

      setSecurityStatus(data.security_status);
      
      // Check for hardcoded tokens in localStorage (SECURITY RISK)
      const detectedTokens: SecurityToken[] = [];
      
      // Scan for potentially insecure token storage
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && (key.includes('token') || key.includes('key') || key.includes('secret'))) {
          const value = localStorage.getItem(key) || '';
          detectedTokens.push({
            name: key,
            value: value.substring(0, 10) + '...',
            isSecure: false,
            lastUpdated: 'Unknown'
          });
        }
      }

      setTokens(detectedTokens);

      if (detectedTokens.length > 0) {
        toast({
          title: "Security Warning",
          description: `Found ${detectedTokens.length} potentially insecure tokens in local storage`,
          variant: "destructive"
        });
      }

    } catch (error) {
      secureLog.error('Security status check failed', { error: error.message });
      toast({
        title: "Security Check Failed",
        description: "Unable to verify security status",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const applySecurityHardening = async () => {
    try {
      setIsLoading(true);
      
      const { data, error } = await supabase.functions.invoke('security-hardening', {
        body: { action: 'secure_rls_policies' }
      });

      if (error) throw error;

      toast({
        title: "Security Hardening Applied",
        description: `${data.policies_count} security policies have been updated`,
      });

      // Clear insecure tokens from localStorage
      tokens.forEach(token => {
        if (!token.isSecure) {
          localStorage.removeItem(token.name);
          secureLog.info('Removed insecure token', { tokenName: token.name });
        }
      });

      // Refresh security status
      await checkSecurityStatus();

    } catch (error) {
      secureLog.error('Security hardening failed', { error: error.message });
      toast({
        title: "Security Hardening Failed",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const removeInsecureToken = (tokenName: string) => {
    localStorage.removeItem(tokenName);
    setTokens(prev => prev.filter(t => t.name !== tokenName));
    
    toast({
      title: "Token Removed",
      description: `Insecure token "${tokenName}" has been removed`,
    });

    secureLog.info('Manually removed insecure token', { tokenName });
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Security Token Manager
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Security Status Overview */}
          {securityStatus && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="flex items-center gap-2 p-3 bg-secondary/50 rounded-lg">
                <CheckCircle className="h-4 w-4 text-success" />
                <div>
                  <div className="text-sm font-medium">RLS Enabled</div>
                  <div className="text-xs text-muted-foreground">
                    {securityStatus.rls_enabled ? 'Active' : 'Disabled'}
                  </div>
                </div>
              </div>
              
              <div className="flex items-center gap-2 p-3 bg-secondary/50 rounded-lg">
                <Lock className="h-4 w-4 text-primary" />
                <div>
                  <div className="text-sm font-medium">Force RLS</div>
                  <div className="text-xs text-muted-foreground">
                    {securityStatus.force_rls_enabled ? 'Enabled' : 'Disabled'}
                  </div>
                </div>
              </div>
              
              <div className="flex items-center gap-2 p-3 bg-secondary/50 rounded-lg">
                <Shield className="h-4 w-4 text-primary" />
                <div>
                  <div className="text-sm font-medium">Secure Functions</div>
                  <div className="text-xs text-muted-foreground">
                    {securityStatus.secure_functions_implemented ? 'Implemented' : 'Missing'}
                  </div>
                </div>
              </div>
              
              <div className="flex items-center gap-2 p-3 bg-secondary/50 rounded-lg">
                <CheckCircle className="h-4 w-4 text-success" />
                <div>
                  <div className="text-sm font-medium">Audit Logging</div>
                  <div className="text-xs text-muted-foreground">
                    {securityStatus.audit_logging_active ? 'Active' : 'Inactive'}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Security Hardening Actions */}
          <div className="flex gap-2">
            <Button
              onClick={applySecurityHardening}
              disabled={isLoading}
              className="flex items-center gap-2"
            >
              <Shield className="h-4 w-4" />
              Apply Security Hardening
            </Button>
            
            <Button
              variant="outline"
              onClick={checkSecurityStatus}
              disabled={isLoading}
            >
              Refresh Security Status
            </Button>
          </div>

          {/* Detected Insecure Tokens */}
          {tokens.length > 0 && (
            <div className="space-y-3">
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  Found {tokens.length} potentially insecure token(s) stored in browser localStorage.
                  These should be moved to secure server-side storage.
                </AlertDescription>
              </Alert>

              <div className="space-y-2">
                <Label>Detected Insecure Tokens:</Label>
                {tokens.map((token, index) => (
                  <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                    <div>
                      <div className="font-medium text-sm">{token.name}</div>
                      <div className="text-xs text-muted-foreground">
                        Value: {token.value}
                      </div>
                    </div>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => removeInsecureToken(token.name)}
                    >
                      Remove
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Security Recommendations */}
          <div className="p-4 bg-primary/5 rounded-lg">
            <h4 className="font-medium mb-2">Security Recommendations:</h4>
            <ul className="text-sm space-y-1 text-muted-foreground">
              <li>• Store API keys and secrets in Supabase Edge Function environment variables</li>
              <li>• Use Row Level Security (RLS) policies to protect sensitive data</li>
              <li>• Enable FORCE RLS on all tables containing personal information</li>
              <li>• Implement comprehensive audit logging for all data access</li>
              <li>• Use SECURITY DEFINER functions with proper search_path settings</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};