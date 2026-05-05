
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Settings, Plus, CheckCircle, XCircle } from 'lucide-react';
import PaymentProviderDialog from './PaymentProviderDialog';
import { usePaymentProviders } from '@/hooks/usePaymentProviders';
import { PaymentProvider, PaymentProviderType } from '@/types/payment';

const PROVIDER_INFO: Record<PaymentProviderType, {
  name: string;
  description: string;
  regions: string[];
  logo: string;
  features: string[];
}> = {
  stripe: {
    name: 'Stripe',
    description: 'Global payment processing platform',
    regions: ['Global'],
    logo: '💳',
    features: ['Credit Cards', 'Digital Wallets', 'Bank Transfers']
  },
  paypal: {
    name: 'PayPal',
    description: 'Digital payment platform',
    regions: ['Global'],
    logo: '🅿️',
    features: ['PayPal Balance', 'Credit Cards', 'Bank Transfers']
  },
  razorpay: {
    name: 'Razorpay',
    description: 'India\'s leading payment gateway',
    regions: ['India'],
    logo: '💙',
    features: ['UPI', 'Net Banking', 'Cards', 'Wallets']
  }
};

const PaymentProvidersManager: React.FC = () => {
  const [selectedProvider, setSelectedProvider] = useState<PaymentProvider | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { providers, loading, updateProvider } = usePaymentProviders();

  const handleProviderClick = (provider: PaymentProvider) => {
    setSelectedProvider(provider);
    setIsDialogOpen(true);
  };

  const handleAddProvider = (providerType: PaymentProviderType) => {
    const newProvider: PaymentProvider = {
      id: '',
      provider: providerType,
      region: 'Global',
      is_active: false,
      credentials: {},
      api_settings: {},
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    setSelectedProvider(newProvider);
    setIsDialogOpen(true);
  };

  const handleToggleProvider = async (provider: PaymentProvider) => {
    await updateProvider(provider.id, { is_active: !provider.is_active });
  };

  if (loading) {
    return <div>Loading payment providers...</div>;
  }

  return (
    <>
      <div className="space-y-6">
        {Object.entries(PROVIDER_INFO).map(([providerType, info]) => {
          const existingProvider = providers.find(p => p.provider === providerType);
          
          return (
            <Card key={providerType} className="relative">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{info.logo}</span>
                    <div>
                      <CardTitle className="text-lg">{info.name}</CardTitle>
                      <p className="text-sm text-muted-foreground">{info.description}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {existingProvider ? (
                      <>
                        <Badge variant={existingProvider.is_active ? 'default' : 'secondary'}>
                          {existingProvider.is_active ? 'Active' : 'Inactive'}
                        </Badge>
                        {existingProvider.is_active ? (
                          <CheckCircle className="h-5 w-5 text-green-500" />
                        ) : (
                          <XCircle className="h-5 w-5 text-gray-400" />
                        )}
                      </>
                    ) : (
                      <Badge variant="outline">Not Configured</Badge>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <p className="text-sm font-medium mb-2">Supported Regions:</p>
                    <div className="flex gap-2">
                      {info.regions.map(region => (
                        <Badge key={region} variant="outline">{region}</Badge>
                      ))}
                    </div>
                  </div>
                  
                  <div>
                    <p className="text-sm font-medium mb-2">Features:</p>
                    <div className="flex flex-wrap gap-2">
                      {info.features.map(feature => (
                        <Badge key={feature} variant="secondary">{feature}</Badge>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t">
                    {existingProvider ? (
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={existingProvider.is_active}
                            onCheckedChange={() => handleToggleProvider(existingProvider)}
                          />
                          <span className="text-sm">
                            {existingProvider.is_active ? 'Enabled' : 'Disabled'}
                          </span>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleProviderClick(existingProvider)}
                        >
                          <Settings className="h-4 w-4 mr-2" />
                          Configure
                        </Button>
                      </div>
                    ) : (
                      <Button
                        onClick={() => handleAddProvider(providerType as PaymentProviderType)}
                        className="ml-auto"
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Add {info.name}
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <PaymentProviderDialog
        provider={selectedProvider}
        isOpen={isDialogOpen}
        onClose={() => setIsDialogOpen(false)}
        onSave={() => {
          setIsDialogOpen(false);
          setSelectedProvider(null);
        }}
      />
    </>
  );
};

export default PaymentProvidersManager;
