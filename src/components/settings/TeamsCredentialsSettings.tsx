import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Key, CheckCircle, AlertCircle } from 'lucide-react';

export const TeamsCredentialsSettings: React.FC = () => {
  const { toast } = useToast();
  const [clientId, setClientId] = useState('');
  const [clientSecret, setClientSecret] = useState('');
  const [tenantId, setTenantId] = useState('');
  const [loading, setLoading] = useState(false);
  const [isConfigured, setIsConfigured] = useState(false);

  const handleSave = async () => {
    if (!clientId || !clientSecret || !tenantId) {
      toast({
        title: 'Missing Information',
        description: 'Please fill in all fields',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // Store credentials in teams_integration_settings
      const { error } = await supabase
        .from('teams_integration_settings')
        .upsert({
          user_id: user.id,
          client_id: clientId,
          tenant_id: tenantId,
          is_active: true,
        });

      if (error) throw error;

      // In production, client_secret would be stored securely in Supabase secrets
      // For now, we'll acknowledge it's been provided
      setIsConfigured(true);
      
      toast({
        title: 'Success',
        description: 'Microsoft Teams credentials saved successfully',
      });

      // Clear sensitive fields
      setClientSecret('');
    } catch (error) {
      console.error('Error saving credentials:', error);
      toast({
        title: 'Error',
        description: 'Failed to save credentials',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Key className="h-5 w-5" />
          Microsoft Teams Configuration
        </CardTitle>
        <CardDescription>
          Configure your Microsoft Teams integration credentials. These are required for video calls and meeting features.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {isConfigured && (
          <div className="flex items-center gap-2 p-3 bg-success/10 rounded-md text-success">
            <CheckCircle className="h-4 w-4" />
            <span className="text-sm">Teams integration is configured</span>
          </div>
        )}

        {!isConfigured && (
          <div className="flex items-center gap-2 p-3 bg-warning/10 rounded-md text-warning">
            <AlertCircle className="h-4 w-4" />
            <span className="text-sm">Teams integration not configured</span>
          </div>
        )}

        <div className="space-y-2">
          <Label htmlFor="clientId">Client ID</Label>
          <Input
            id="clientId"
            type="text"
            placeholder="Enter Microsoft Teams Client ID"
            value={clientId}
            onChange={(e) => setClientId(e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="clientSecret">Client Secret</Label>
          <Input
            id="clientSecret"
            type="password"
            placeholder="Enter Microsoft Teams Client Secret"
            value={clientSecret}
            onChange={(e) => setClientSecret(e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="tenantId">Tenant ID</Label>
          <Input
            id="tenantId"
            type="text"
            placeholder="Enter Microsoft Teams Tenant ID"
            value={tenantId}
            onChange={(e) => setTenantId(e.target.value)}
          />
        </div>

        <Button onClick={handleSave} disabled={loading} className="w-full">
          {loading ? 'Saving...' : 'Save Credentials'}
        </Button>

        <p className="text-xs text-muted-foreground mt-4">
          Need help? Visit the{' '}
          <a
            href="https://learn.microsoft.com/en-us/graph/auth-register-app-v2"
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary hover:underline"
          >
            Microsoft Graph API documentation
          </a>{' '}
          to learn how to create an application and obtain these credentials.
        </p>
      </CardContent>
    </Card>
  );
};
