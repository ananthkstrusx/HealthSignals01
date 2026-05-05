
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { CreditCard, DollarSign, Receipt, Shield } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

interface PaymentDetails {
  amount: number;
  currency: string;
  provider: 'stripe' | 'razorpay' | 'paypal';
  insuranceClaimId?: string;
  insuranceApproved: boolean;
}

interface AppointmentPaymentProcessorProps {
  appointmentId: string;
  consultationFee: number;
  onPaymentComplete: (paymentId: string) => void;
}

const AppointmentPaymentProcessor: React.FC<AppointmentPaymentProcessorProps> = ({
  appointmentId,
  consultationFee,
  onPaymentComplete,
}) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [paymentProvider, setPaymentProvider] = useState<'stripe' | 'razorpay' | 'paypal'>('stripe');
  const [insuranceClaimId, setInsuranceClaimId] = useState('');
  const [useInsurance, setUseInsurance] = useState(false);
  const [processing, setProcessing] = useState(false);

  const processPayment = async () => {
    if (!user?.id) return;

    setProcessing(true);
    try {
      // Create payment record
      const { data: paymentData, error: paymentError } = await supabase
        .from('appointment_payments')
        .insert({
          appointment_id: appointmentId,
          payment_provider: paymentProvider,
          amount: consultationFee,
          currency: 'USD',
          payment_status: 'pending',
          insurance_claim_id: useInsurance ? insuranceClaimId : null,
          insurance_approved: false,
        })
        .select()
        .single();

      if (paymentError) throw paymentError;

      // Process payment based on provider
      let paymentResult;
      switch (paymentProvider) {
        case 'stripe':
          paymentResult = await processStripePayment(consultationFee);
          break;
        case 'razorpay':
          paymentResult = await processRazorpayPayment(consultationFee);
          break;
        case 'paypal':
          paymentResult = await processPayPalPayment(consultationFee);
          break;
      }

      // Update payment record with transaction details
      const { error: updateError } = await supabase
        .from('appointment_payments')
        .update({
          payment_status: paymentResult.success ? 'completed' : 'failed',
          transaction_id: paymentResult.transactionId,
          payment_intent_id: paymentResult.paymentIntentId,
          receipt_url: paymentResult.receiptUrl,
        })
        .eq('id', paymentData.id);

      if (updateError) throw updateError;

      if (paymentResult.success) {
        toast({
          title: 'Payment Successful',
          description: 'Your consultation fee has been processed successfully.',
        });
        onPaymentComplete(paymentData.id);
      } else {
        throw new Error('Payment processing failed');
      }
    } catch (error) {
      console.error('Payment error:', error);
      toast({
        title: 'Payment Failed',
        description: 'There was an error processing your payment. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setProcessing(false);
    }
  };

  const processStripePayment = async (amount: number) => {
    // Simulated Stripe payment processing
    // In real implementation, integrate with Stripe API
    return new Promise<any>((resolve) => {
      setTimeout(() => {
        resolve({
          success: true,
          transactionId: `stripe_${Date.now()}`,
          paymentIntentId: `pi_${Date.now()}`,
          receiptUrl: `https://stripe.com/receipt/${Date.now()}`,
        });
      }, 2000);
    });
  };

  const processRazorpayPayment = async (amount: number) => {
    // Simulated Razorpay payment processing
    return new Promise<any>((resolve) => {
      setTimeout(() => {
        resolve({
          success: true,
          transactionId: `rzp_${Date.now()}`,
          paymentIntentId: `pay_${Date.now()}`,
          receiptUrl: `https://razorpay.com/receipt/${Date.now()}`,
        });
      }, 2000);
    });
  };

  const processPayPalPayment = async (amount: number) => {
    // Simulated PayPal payment processing
    return new Promise<any>((resolve) => {
      setTimeout(() => {
        resolve({
          success: true,
          transactionId: `pp_${Date.now()}`,
          paymentIntentId: `PAYID-${Date.now()}`,
          receiptUrl: `https://paypal.com/receipt/${Date.now()}`,
        });
      }, 2000);
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CreditCard className="h-5 w-5" />
          Payment Processing
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg">
          <div className="flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-blue-600" />
            <span className="font-medium">Consultation Fee</span>
          </div>
          <Badge variant="secondary" className="text-lg">
            ${consultationFee.toFixed(2)}
          </Badge>
        </div>

        <div className="space-y-4">
          <div>
            <Label htmlFor="paymentProvider">Payment Provider</Label>
            <Select value={paymentProvider} onValueChange={(value: any) => setPaymentProvider(value)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="stripe">Stripe</SelectItem>
                <SelectItem value="razorpay">Razorpay</SelectItem>
                <SelectItem value="paypal">PayPal</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center space-x-2">
            <input
              type="checkbox"
              id="useInsurance"
              checked={useInsurance}
              onChange={(e) => setUseInsurance(e.target.checked)}
              className="rounded"
            />
            <Label htmlFor="useInsurance">Use Insurance Coverage</Label>
          </div>

          {useInsurance && (
            <div>
              <Label htmlFor="insuranceClaimId">Insurance Claim ID</Label>
              <Input
                id="insuranceClaimId"
                value={insuranceClaimId}
                onChange={(e) => setInsuranceClaimId(e.target.value)}
                placeholder="Enter your insurance claim ID"
              />
            </div>
          )}

          <div className="flex items-center gap-2 p-3 bg-green-50 rounded-lg">
            <Shield className="h-4 w-4 text-green-600" />
            <span className="text-sm text-green-800">
              Your payment is secure and encrypted
            </span>
          </div>
        </div>

        <Button 
          onClick={processPayment} 
          disabled={processing || (useInsurance && !insuranceClaimId)}
          className="w-full"
        >
          {processing ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
              Processing Payment...
            </>
          ) : (
            <>
              <CreditCard className="h-4 w-4 mr-2" />
              Pay ${consultationFee.toFixed(2)}
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
};

export default AppointmentPaymentProcessor;
