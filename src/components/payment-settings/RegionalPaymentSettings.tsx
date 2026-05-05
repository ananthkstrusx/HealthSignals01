
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Globe, MapPin } from 'lucide-react';

const REGIONAL_PROVIDERS = {
  'Asia': [
    { name: 'Razorpay', countries: ['India'], description: 'Leading payment gateway for India' },
    { name: 'Payme', countries: ['Indonesia'], description: 'Popular in Southeast Asia' },
    { name: 'GrabPay', countries: ['Singapore', 'Malaysia', 'Thailand'], description: 'Super app payment solution' },
    { name: 'Alipay', countries: ['China'], description: 'Digital payment platform' }
  ],
  'Europe': [
    { name: 'Klarna', countries: ['Sweden', 'Germany', 'UK'], description: 'Buy now, pay later solution' },
    { name: 'iDEAL', countries: ['Netherlands'], description: 'Dutch online payment method' },
    { name: 'Bancontact', countries: ['Belgium'], description: 'Belgian payment card system' },
    { name: 'SOFORT', countries: ['Germany', 'Austria'], description: 'Direct bank transfer' }
  ],
  'North America': [
    { name: 'Apple Pay', countries: ['US', 'Canada'], description: 'Mobile payment service' },
    { name: 'Google Pay', countries: ['US', 'Canada'], description: 'Digital wallet platform' },
    { name: 'Venmo', countries: ['US'], description: 'P2P payment service' }
  ],
  'Middle East': [
    { name: 'Fawry', countries: ['Egypt'], description: 'Digital payment platform' },
    { name: 'PayTabs', countries: ['Saudi Arabia', 'UAE'], description: 'Regional payment gateway' },
    { name: 'Telr', countries: ['UAE', 'Saudi Arabia'], description: 'Payment processing solution' }
  ],
  'Africa': [
    { name: 'M-Pesa', countries: ['Kenya', 'Tanzania'], description: 'Mobile money transfer service' },
    { name: 'Flutterwave', countries: ['Nigeria', 'Ghana'], description: 'African payment infrastructure' },
    { name: 'Paystack', countries: ['Nigeria'], description: 'Payment processing for Africa' }
  ],
  'South America': [
    { name: 'MercadoPago', countries: ['Argentina', 'Brazil', 'Mexico'], description: 'Latin American payment solution' },
    { name: 'PIX', countries: ['Brazil'], description: 'Instant payment system' },
    { name: 'OXXO', countries: ['Mexico'], description: 'Cash payment network' }
  ]
};

const RegionalPaymentSettings: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="text-center space-y-2">
        <Globe className="h-8 w-8 mx-auto text-muted-foreground" />
        <h3 className="text-lg font-medium">Regional Payment Methods</h3>
        <p className="text-sm text-muted-foreground">
          Popular payment methods by region. Contact support to enable additional providers.
        </p>
      </div>

      <div className="grid gap-6">
        {Object.entries(REGIONAL_PROVIDERS).map(([region, providers]) => (
          <Card key={region}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-5 w-5" />
                {region}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-2">
                {providers.map((provider) => (
                  <div
                    key={provider.name}
                    className="border rounded-lg p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <h4 className="font-medium">{provider.name}</h4>
                      <Badge variant="outline">Coming Soon</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {provider.description}
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {provider.countries.map((country) => (
                        <Badge key={country} variant="secondary" className="text-xs">
                          {country}
                        </Badge>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default RegionalPaymentSettings;
