
import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent } from '@/components/ui/card';
import { Eye, EyeOff, Save, TestTube } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { usePaymentProviders } from '@/hooks/usePaymentProviders';
import { PaymentProvider, PaymentProviderType } from '@/types/payment';

interface PaymentProviderDialogProps {
  provider: PaymentProvider | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: () => void;
}

const PROVIDER_CONFIGS: Record<PaymentProviderType, {
  credentials: Array<{ key: string; label: string; type: string; required: boolean }>;
  settings: Array<{ key: string; label: string; type: string; options?: string[]; required: boolean }>;
}> = {
  stripe: {
    credentials: [
      { key: 'secret_key', label: 'Secret Key', type: 'password', required: true },
      { key: 'publishable_key', label: 'Publishable Key', type: 'text', required: true },
      { key: 'webhook_secret', label: 'Webhook Secret', type: 'password', required: false }
    ],
    settings: [
      { key: 'currency', label: 'Default Currency', type: 'select', options: ['usd', 'eur', 'gbp', 'inr'], required: true },
      { key: 'capture_method', label: 'Capture Method', type: 'select', options: ['automatic', 'manual'], required: true }
    ]
  },
  paypal: {
    credentials: [
      { key: 'client_id', label: 'Client ID', type: 'text', required: true },
      { key: 'client_secret', label: 'Client Secret', type: 'password', required: true }
    ],
    settings: [
      { key: 'environment', label: 'Environment', type: 'select', options: ['sandbox', 'live'], required: true },
      { key: 'currency', label: 'Default Currency', type: 'select', options: ['usd', 'eur', 'gbp'], required: true }
    ]
  },
  razorpay: {
    credentials: [
      { key: 'key_id', label: 'Key ID', type: 'text', required: true },
      { key: 'key_secret', label: 'Key Secret', type: 'password', required: true },
      { key: 'webhook_secret', label: 'Webhook Secret', type: 'password', required: false }
    ],
    settings: [
      { key: 'currency', label: 'Default Currency', type: 'select', options: ['inr'], required: true },
      { key: 'receipt_prefix', label: 'Receipt Prefix', type: 'text', required: false }
    ]
  }
};

const PaymentProviderDialog: React.FC<PaymentProviderDialogProps> = ({
  provider,
  isOpen,
  onClose,
  onSave
}) => {
  const [formData, setFormData] = useState<PaymentProvider | null>(null);
  const [showSecrets, setShowSecrets] = useState<Record<string, boolean>>({});
  const [testing, setTesting] = useState(false);
  const { toast } = useToast();
  const { createProvider, updateProvider, testProvider } = usePaymentProviders();

  useEffect(() => {
    if (provider) {
      setFormData({
        id: provider.id || '',
        provider: provider.provider,
        region: provider.region || 'Global',
        is_active: provider.is_active || false,
        credentials: provider.credentials || {},
        api_settings: provider.api_settings || {},
        created_at: provider.created_at || new Date().toISOString(),
        updated_at: provider.updated_at || new Date().toISOString()
      });
    }
  }, [provider]);

  if (!provider || !formData) return null;

  const config = PROVIDER_CONFIGS[provider.provider];
  if (!config) return null;

  const handleSave = async () => {
    try {
      if (formData.id) {
        await updateProvider(formData.id, {
          region: formData.region,
          is_active: formData.is_active,
          credentials: formData.credentials,
          api_settings: formData.api_settings
        });
      } else {
        await createProvider({
          provider: formData.provider,
          region: formData.region,
          is_active: formData.is_active,
          credentials: formData.credentials,
          api_settings: formData.api_settings
        });
      }
      toast({
        title: 'Success',
        description: 'Payment provider configuration saved successfully'
      });
      onSave();
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to save payment provider configuration',
        variant: 'destructive'
      });
    }
  };

  const handleTest = async () => {
    if (!formData.id) {
      toast({
        title: 'Error',
        description: 'Please save the configuration first before testing',
        variant: 'destructive'
      });
      return;
    }

    setTesting(true);
    try {
      const result = await testProvider(formData.id);
      if (result.success) {
        toast({
          title: 'Success',
          description: 'Payment provider connection test successful'
        });
      } else {
        toast({
          title: 'Test Failed',
          description: result.error || 'Failed to connect to payment provider',
          variant: 'destructive'
        });
      }
    } catch (error) {
      toast({
        title: 'Test Failed',
        description: 'Failed to test payment provider connection',
        variant: 'destructive'
      });
    } finally {
      setTesting(false);
    }
  };

  const updateCredential = (key: string, value: string) => {
    setFormData(prev => prev ? {
      ...prev,
      credentials: { ...prev.credentials, [key]: value }
    } : null);
  };

  const updateSetting = (key: string, value: string) => {
    setFormData(prev => prev ? {
      ...prev,
      api_settings: { ...prev.api_settings, [key]: value }
    } : null);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            Configure {provider.provider.charAt(0).toUpperCase() + provider.provider.slice(1)}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="region">Region</Label>
              <Select
                value={formData.region}
                onValueChange={(value) => setFormData(prev => prev ? { ...prev, region: value } : null)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select region" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Global">Global</SelectItem>
                  <SelectItem value="Asia">Asia</SelectItem>
                  <SelectItem value="Europe">Europe</SelectItem>
                  <SelectItem value="North America">North America</SelectItem>
                  <SelectItem value="India">India</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="is_active"
                checked={formData.is_active}
                onCheckedChange={(checked) => setFormData(prev => prev ? { ...prev, is_active: checked } : null)}
              />
              <Label htmlFor="is_active">Active</Label>
            </div>
          </div>

          <Card>
            <CardContent className="pt-6">
              <h4 className="font-medium mb-4">API Credentials</h4>
              <div className="space-y-4">
                {config.credentials.map((field) => (
                  <div key={field.key}>
                    <Label htmlFor={field.key}>
                      {field.label}
                      {field.required && <span className="text-red-500 ml-1">*</span>}
                    </Label>
                    <div className="relative">
                      <Input
                        id={field.key}
                        type={field.type === 'password' && !showSecrets[field.key] ? 'password' : 'text'}
                        value={formData.credentials[field.key] || ''}
                        onChange={(e) => updateCredential(field.key, e.target.value)}
                        placeholder={`Enter ${field.label.toLowerCase()}`}
                        required={field.required}
                      />
                      {field.type === 'password' && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="absolute right-0 top-0 h-full px-3"
                          onClick={() => setShowSecrets(prev => ({ ...prev, [field.key]: !prev[field.key] }))}
                        >
                          {showSecrets[field.key] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <h4 className="font-medium mb-4">API Settings</h4>
              <div className="space-y-4">
                {config.settings.map((field) => (
                  <div key={field.key}>
                    <Label htmlFor={field.key}>
                      {field.label}
                      {field.required && <span className="text-red-500 ml-1">*</span>}
                    </Label>
                    {field.type === 'select' ? (
                      <Select
                        value={formData.api_settings[field.key] || ''}
                        onValueChange={(value) => updateSetting(field.key, value)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder={`Select ${field.label.toLowerCase()}`} />
                        </SelectTrigger>
                        <SelectContent>
                          {field.options?.map((option) => (
                            <SelectItem key={option} value={option}>
                              {option.toUpperCase()}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <Input
                        id={field.key}
                        type={field.type}
                        value={formData.api_settings[field.key] || ''}
                        onChange={(e) => updateSetting(field.key, e.target.value)}
                        placeholder={`Enter ${field.label.toLowerCase()}`}
                        required={field.required}
                      />
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-between pt-4">
            <Button
              variant="outline"
              onClick={handleTest}
              disabled={testing || !formData.id}
            >
              <TestTube className="h-4 w-4 mr-2" />
              {testing ? 'Testing...' : 'Test Connection'}
            </Button>
            
            <div className="space-x-2">
              <Button variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button onClick={handleSave}>
                <Save className="h-4 w-4 mr-2" />
                Save Configuration
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default PaymentProviderDialog;
