
import React, { useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Eye, EyeOff, TestTube2, Save } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DiseaseType } from '@/types/diseaseProgression';
import { useToast } from '@/hooks/use-toast';

export interface APIKeyInputProps {
  diseaseType?: DiseaseType;
  title?: string;
  apiKey: string;
  apiUrl: string;
  oauthPassword: string;
  lastSync?: string;
  isEnabled: boolean;
  onSave: (
    diseaseType: keyof any,
    apiKey: string,
    apiUrl: string,
    oauthPassword: string
  ) => Promise<void>;
  onTestConnection?: (diseaseType: DiseaseType) => Promise<void>;
}

export function APIKeyInput({ 
  diseaseType,
  title, 
  apiKey,
  apiUrl,
  oauthPassword,
  lastSync,
  isEnabled,
  onSave,
  onTestConnection
}: APIKeyInputProps) {
  const { toast } = useToast();
  const [showPassword, setShowPassword] = useState(false);
  const [newApiUrl, setNewApiUrl] = useState('');
  const [newOauthPassword, setNewOauthPassword] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isTesting, setIsTesting] = useState(false);

  // Initialize form values when props change
  useEffect(() => {
    setNewApiUrl(apiUrl || '');
    setNewOauthPassword(oauthPassword || '');
  }, [apiUrl, oauthPassword]);
  
  const handleSave = async () => {
    if (!onSave || !diseaseType) {
      console.error('Missing onSave function or diseaseType');
      toast({
        title: 'Error',
        description: 'Missing configuration parameters',
        variant: 'destructive'
      });
      return;
    }

    // Validation
    const trimmedUrl = newApiUrl.trim();
    const trimmedPassword = newOauthPassword.trim();

    if (!trimmedUrl) {
      toast({
        title: 'Validation Error',
        description: 'API URL is required',
        variant: 'destructive'
      });
      return;
    }

    if (!trimmedPassword) {
      toast({
        title: 'Validation Error',
        description: 'OAuth token is required',
        variant: 'destructive'
      });
      return;
    }

    // Basic URL validation
    try {
      new URL(trimmedUrl);
    } catch {
      toast({
        title: 'Validation Error',
        description: 'Please enter a valid URL',
        variant: 'destructive'
      });
      return;
    }
    
    setIsSaving(true);
    try {
      console.log('Saving API configuration for:', diseaseType);
      console.log('API URL:', trimmedUrl);
      console.log('OAuth Password length:', trimmedPassword.length);
      
      await onSave(diseaseType, '', trimmedUrl, trimmedPassword);
      
      toast({
        title: 'Success',
        description: `${title} configuration saved successfully`,
      });
    } catch (error: any) {
      console.error('Error saving API configuration:', error);
      // Don't show another toast if the parent already showed one
    } finally {
      setIsSaving(false);
    }
  };

  const handleTestConnection = async () => {
    if (!onTestConnection || !diseaseType) return;
    
    const trimmedUrl = newApiUrl.trim();
    const trimmedPassword = newOauthPassword.trim();

    if (!trimmedUrl || !trimmedPassword) {
      toast({
        title: 'Validation Error',
        description: 'Please save the configuration first before testing',
        variant: 'destructive'
      });
      return;
    }
    
    setIsTesting(true);
    try {
      await onTestConnection(diseaseType);
    } catch (error) {
      console.error('Error testing API connection:', error);
    } finally {
      setIsTesting(false);
    }
  };

  const hasChanges = newApiUrl.trim() !== (apiUrl || '') || 
                    newOauthPassword.trim() !== (oauthPassword || '');

  return (
    <Card className="w-full">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        {lastSync && (
          <div className="text-xs text-muted-foreground">
            Last synced: {new Date(lastSync).toLocaleString()}
          </div>
        )}
        <div className="text-xs text-muted-foreground">
          Status: {isEnabled ? 'Enabled' : 'Disabled'}
        </div>
      </CardHeader>
      <CardContent className="space-y-4 pt-1">
        <div className="space-y-2">
          <label className="text-sm font-medium">API URL *</label>
          <Input
            type="text"
            value={newApiUrl}
            onChange={(e) => setNewApiUrl(e.target.value)}
            placeholder="https://api.example.com/cvd-risk"
            disabled={!isEnabled || isSaving}
            className="w-full"
          />
          <div className="text-xs text-muted-foreground">
            Enter the complete API endpoint URL
          </div>
        </div>
        
        <div className="space-y-2">
          <label className="text-sm font-medium">OAuth Token *</label>
          <div className="relative">
            <Input
              type={showPassword ? 'text' : 'password'}
              value={newOauthPassword}
              onChange={(e) => setNewOauthPassword(e.target.value)}
              placeholder="Enter your OAuth token/subscription key"
              className="pr-10"
              disabled={!isEnabled || isSaving}
            />
            
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-0 top-0 h-full"
              disabled={!isEnabled || isSaving}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </Button>
          </div>
          <div className="text-xs text-muted-foreground">
            This is your API subscription key or OAuth token
          </div>
        </div>
        
        <div className="flex flex-col sm:flex-row justify-between gap-2 pt-2">
          <Button 
            onClick={handleSave}
            disabled={isSaving || !isEnabled || !newApiUrl.trim() || !newOauthPassword.trim() || (!hasChanges && Boolean(apiUrl) && Boolean(oauthPassword))}
            className="w-full sm:flex-1"
          >
            <Save className="mr-2 h-4 w-4" />
            {isSaving ? 'Saving...' : 'Save Config'}
          </Button>
          
          {onTestConnection && (
            <Button
              variant="outline"
              onClick={handleTestConnection}
              disabled={isTesting || !isEnabled || !newOauthPassword.trim() || !newApiUrl.trim()}
              className="w-full sm:flex-1"
            >
              {isTesting ? 'Testing...' : 'Test'}
              {!isTesting && <TestTube2 className="ml-2 h-4 w-4" />}
            </Button>
          )}
        </div>
        
        {(!newApiUrl.trim() || !newOauthPassword.trim()) && isEnabled && (
          <div className="text-xs text-amber-600 bg-amber-50 p-2 rounded">
            Both API URL and OAuth token are required to save the configuration
          </div>
        )}

        {!isEnabled && (
          <div className="text-xs text-gray-600 bg-gray-50 p-2 rounded">
            Enable this disease type first to configure API settings
          </div>
        )}
      </CardContent>
    </Card>
  );
}
