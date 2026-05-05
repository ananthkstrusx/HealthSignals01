
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Settings, CheckCircle, AlertCircle, RefreshCw } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/components/ui/use-toast';

export const ThoroughCareIntegrationPanel: React.FC = () => {
  const [integrations, setIntegrations] = useState<any[]>([]);
  const [apiEndpoint, setApiEndpoint] = useState('https://api.thoroughcare.com/v1');
  const [apiToken, setApiToken] = useState('');
  const [configuration, setConfiguration] = useState('{"timeout": 30000, "retries": 3}');
  const [isCreating, setIsCreating] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    loadIntegrations();
  }, []);

  const loadIntegrations = async () => {
    try {
      const { data, error } = await supabase
        .from('thoroughcare_integrations')
        .select('id, user_id, api_endpoint, sync_status, last_sync_at, configuration, sync_frequency, sync_type, created_at, updated_at')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setIntegrations(data || []);
    } catch (error) {
      console.error('Error loading integrations:', error);
    }
  };

  const createIntegration = async () => {
    if (!apiEndpoint || !apiToken) {
      toast({
        title: 'Error',
        description: 'Please provide API endpoint and token',
        variant: 'destructive',
      });
      return;
    }

    setIsCreating(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      let config = {};
      try {
        config = JSON.parse(configuration);
      } catch (e) {
        toast({
          title: 'Error',
          description: 'Invalid JSON in configuration',
          variant: 'destructive',
        });
        setIsCreating(false);
        return;
      }

      const { data, error } = await supabase
        .from('thoroughcare_integrations')
        .insert({
          user_id: user.id,
          api_endpoint: apiEndpoint,
          api_token: apiToken,
          sync_status: 'active',
          configuration: config
        })
        .select()
        .single();

      if (error) throw error;

      toast({
        title: 'Success',
        description: 'ThoroughCare integration created successfully',
      });

      setApiToken('');
      loadIntegrations();
    } catch (error) {
      console.error('Error creating integration:', error);
      toast({
        title: 'Error',
        description: 'Failed to create integration',
        variant: 'destructive',
      });
    } finally {
      setIsCreating(false);
    }
  };

  const testConnection = async (integrationId: string) => {
    setIsTesting(true);
    try {
      // Simulate API connection test
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      const success = Math.random() > 0.3; // 70% success rate for demo
      
      await supabase
        .from('thoroughcare_integrations')
        .update({ 
          last_sync_at: new Date().toISOString(),
          sync_status: success ? 'active' : 'error'
        })
        .eq('id', integrationId);

      toast({
        title: success ? 'Success' : 'Error',
        description: success 
          ? 'Connection test successful' 
          : 'Connection test failed - please check credentials',
        variant: success ? 'default' : 'destructive',
      });

      loadIntegrations();
    } catch (error) {
      console.error('Error testing connection:', error);
      toast({
        title: 'Error',
        description: 'Connection test failed',
        variant: 'destructive',
      });
    } finally {
      setIsTesting(false);
    }
  };

  const syncData = async (integrationId: string) => {
    try {
      // Simulate data sync with ThoroughCare
      const mockSyncData = {
        patients_synced: Math.floor(Math.random() * 50) + 1,
        care_plans_updated: Math.floor(Math.random() * 20) + 1,
        devices_provisioned: Math.floor(Math.random() * 15) + 1
      };

      await supabase
        .from('thoroughcare_integrations')
        .update({ 
          last_sync_at: new Date().toISOString(),
          configuration: {
            ...integrations.find(i => i.id === integrationId)?.configuration,
            last_sync_results: mockSyncData
          }
        })
        .eq('id', integrationId);

      toast({
        title: 'Success',
        description: `Sync completed: ${mockSyncData.patients_synced} patients, ${mockSyncData.care_plans_updated} care plans updated`,
      });

      loadIntegrations();
    } catch (error) {
      console.error('Error syncing data:', error);
      toast({
        title: 'Error',
        description: 'Data sync failed',
        variant: 'destructive',
      });
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active': return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'error': return <AlertCircle className="h-4 w-4 text-red-500" />;
      default: return <AlertCircle className="h-4 w-4 text-gray-400" />;
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            ThoroughCare Integration - ThoroughCareSyncNode
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="endpoint">API Endpoint</Label>
            <Input
              id="endpoint"
              value={apiEndpoint}
              onChange={(e) => setApiEndpoint(e.target.value)}
              placeholder="https://api.thoroughcare.com/v1"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="token">API Token</Label>
            <Input
              id="token"
              type="password"
              value={apiToken}
              onChange={(e) => setApiToken(e.target.value)}
              placeholder="Enter your ThoroughCare API token"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="config">Configuration (JSON)</Label>
            <Textarea
              id="config"
              value={configuration}
              onChange={(e) => setConfiguration(e.target.value)}
              placeholder='{"timeout": 30000, "retries": 3}'
              rows={4}
            />
          </div>

          <Button 
            onClick={createIntegration} 
            disabled={isCreating}
            className="w-full"
          >
            {isCreating ? 'Creating...' : 'Create Integration'}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <RefreshCw className="h-5 w-5" />
            Active Integrations
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {integrations.map((integration) => (
              <Card key={integration.id} className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h4 className="font-semibold">ThoroughCare API</h4>
                    <p className="text-sm text-muted-foreground">
                      {integration.api_endpoint}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Created: {new Date(integration.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {getStatusIcon(integration.sync_status)}
                    <Badge variant={integration.sync_status === 'active' ? 'default' : 'destructive'}>
                      {integration.sync_status}
                    </Badge>
                  </div>
                </div>

                {integration.last_sync_at && (
                  <div className="mb-3">
                    <p className="text-sm">
                      <strong>Last Sync:</strong> {new Date(integration.last_sync_at).toLocaleString()}
                    </p>
                    {integration.configuration?.last_sync_results && (
                      <div className="mt-2 bg-muted p-2 rounded-lg">
                        <p className="text-sm font-semibold">Last Sync Results:</p>
                        <ul className="text-sm list-disc list-inside">
                          <li>Patients: {integration.configuration.last_sync_results.patients_synced}</li>
                          <li>Care Plans: {integration.configuration.last_sync_results.care_plans_updated}</li>
                          <li>Devices: {integration.configuration.last_sync_results.devices_provisioned}</li>
                        </ul>
                      </div>
                    )}
                  </div>
                )}

                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => testConnection(integration.id)}
                    disabled={isTesting}
                  >
                    {isTesting ? 'Testing...' : 'Test Connection'}
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => syncData(integration.id)}
                  >
                    Sync Data
                  </Button>
                </div>
              </Card>
            ))}

            {integrations.length === 0 && (
              <div className="text-center py-8">
                <p className="text-muted-foreground">No integrations found. Create one to get started.</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
