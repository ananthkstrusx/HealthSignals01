
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Settings, CreditCard, Shield, Globe, Zap } from 'lucide-react';
import { SettingsMobileLayout } from '@/components/settings/SettingsMobileLayout';
import { MobileSettingsTabs } from '@/components/settings/MobileSettingsTabs';
import PaymentProvidersManager from '@/components/payment-settings/PaymentProvidersManager';
import RegionalPaymentSettings from '@/components/payment-settings/RegionalPaymentSettings';

const PaymentSettings: React.FC = () => {
  const badges = [
    { label: 'Secure Integration', variant: 'default' as const, icon: Shield },
    { label: 'Multi-Region Support', variant: 'secondary' as const, icon: Globe },
    { label: 'API Management', variant: 'outline' as const, icon: Zap }
  ];

  const providersContent = (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CreditCard className="h-5 w-5" />
          Payment Provider Integrations
        </CardTitle>
      </CardHeader>
      <CardContent>
        <PaymentProvidersManager />
      </CardContent>
    </Card>
  );

  const regionalContent = (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Globe className="h-5 w-5" />
          Regional Payment Configuration
        </CardTitle>
      </CardHeader>
      <CardContent>
        <RegionalPaymentSettings />
      </CardContent>
    </Card>
  );

  const tabs = [
    {
      value: 'providers',
      label: 'Payment Providers',
      icon: CreditCard,
      content: providersContent
    },
    {
      value: 'regional',
      label: 'Regional Settings',
      icon: Globe,
      content: regionalContent
    }
  ];

  return (
    <SettingsMobileLayout
      title="Payment Settings"
      description="Configure payment providers for different regions and manage API credentials securely with support for multiple payment gateways"
      icon={Settings}
      badges={badges}
    >
      <MobileSettingsTabs
        tabs={tabs}
        defaultValue="providers"
        variant="default"
      />
    </SettingsMobileLayout>
  );
};

export default PaymentSettings;
