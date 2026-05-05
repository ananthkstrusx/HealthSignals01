
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CreditCard, Shield, CheckCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useRegionalSettings } from '@/hooks/useRegionalSettings';

interface ConsultationService {
  id: string;
  service_name: string;
  consultation_type: string;
  price: number;
  currency: string;
  is_active: boolean;
}

interface ConsultationPaymentGatewayProps {
  selectedService: ConsultationService;
  onPaymentSuccess: (paymentId: string, serviceId: string) => void;
  onCancel: () => void;
}

const ConsultationPaymentGateway: React.FC<ConsultationPaymentGatewayProps> = ({
  selectedService,
  onPaymentSuccess,
  onCancel
}) => {
  const { toast } = useToast();
  const { settings } = useRegionalSettings();
  const [processing, setProcessing] = useState(false);

  const getPaymentGateways = () => {
    // Get available payment gateways based on region/country
    const gateways = [];
    
    if (settings?.region === 'Asia' || settings?.country === 'IN') {
      gateways.push({
        id: 'razorpay',
        name: 'Razorpay',
        icon: '💳',
        description: 'Secure payments via Razorpay'
      });
    }
    
    if (settings?.region === 'North America' || settings?.country === 'US') {
      gateways.push({
        id: 'stripe',
        name: 'Stripe',
        icon: '💳',
        description: 'Secure payments via Stripe'
      });
    }
    
    if (settings?.region === 'Europe' || settings?.region === 'Asia') {
      gateways.push({
        id: 'paypal',
        name: 'PayPal',
        icon: '🏦',
        description: 'Pay with PayPal'
      });
    }

    // Fallback gateways
    if (gateways.length === 0) {
      gateways.push(
        {
          id: 'stripe',
          name: 'Stripe',
          icon: '💳',
          description: 'Secure payments via Stripe'
        },
        {
          id: 'paypal',
          name: 'PayPal',
          icon: '🏦',
          description: 'Pay with PayPal'
        }
      );
    }

    return gateways;
  };

  const handlePayment = async (gatewayId: string) => {
    setProcessing(true);
    
    try {
      toast({
        title: 'Processing Payment',
        description: `Redirecting to ${gatewayId} for secure payment...`,
      });

      // Simulate payment processing
      setTimeout(() => {
        const paymentId = `payment_${Date.now()}_${gatewayId}`;
        
        toast({
          title: 'Payment Successful',
          description: 'Your consultation has been booked successfully!',
        });
        
        onPaymentSuccess(paymentId, selectedService.id);
        setProcessing(false);
      }, 2000);

    } catch (error) {
      console.error('Payment error:', error);
      toast({
        title: 'Payment Failed',
        description: 'There was an error processing your payment. Please try again.',
        variant: 'destructive'
      });
      setProcessing(false);
    }
  };

  const getCurrencySymbol = (currency: string) => {
    const symbols: Record<string, string> = {
      'USD': '$',
      'EUR': '€',
      'GBP': '£',
      'INR': '₹',
      'JPY': '¥',
      'CAD': 'C$',
      'AUD': 'A$'
    };
    return symbols[currency] || currency;
  };

  const gateways = getPaymentGateways();

  return (
    <div className="space-y-6">
      {/* Service Summary */}
      <Card className="border-united-navy/20 bg-united-navy/5 dark:bg-united-navy/10">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle className="h-5 w-5" />
            Consultation Summary
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Service:</span>
              <span className="font-medium">{selectedService.consultation_type}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Amount:</span>
              <span className="font-medium text-lg">
                {getCurrencySymbol(selectedService.currency)}{selectedService.price.toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Region:</span>
              <span className="font-medium">{settings?.region || 'Global'}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Payment Gateways */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CreditCard className="h-5 w-5" />
            Select Payment Method
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {gateways.map((gateway) => (
            <div key={gateway.id} className="border rounded-lg p-4 hover:bg-gray-50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{gateway.icon}</span>
                  <div>
                    <h4 className="font-medium">{gateway.name}</h4>
                    <p className="text-sm text-muted-foreground">{gateway.description}</p>
                  </div>
                </div>
                <Button
                  onClick={() => handlePayment(gateway.id)}
                  disabled={processing}
                  className="ml-4"
                >
                  {processing ? 'Processing...' : 'Pay Now'}
                </Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Security Notice */}
      <Card className="border-united-gold/30 bg-united-gold/5 dark:bg-united-gold/10">
        <CardContent className="pt-4">
          <div className="flex items-center gap-2 text-sm text-united-navy dark:text-united-gold">
            <Shield className="h-4 w-4" />
            <span>Your payment is secured with industry-standard encryption</span>
          </div>
        </CardContent>
      </Card>

      {/* Actions */}
      <div className="flex gap-3">
        <Button variant="outline" onClick={onCancel} className="flex-1">
          Cancel
        </Button>
      </div>
    </div>
  );
};

export default ConsultationPaymentGateway;
