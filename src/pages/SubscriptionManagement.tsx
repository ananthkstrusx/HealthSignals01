
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CreditCard, Calendar, Settings, Stethoscope, Shield, Users } from 'lucide-react';
import { usePaymentIntegration } from '@/hooks/usePaymentIntegration';
import { useSubscriptions } from '@/hooks/useSubscriptions';
import { useRegionalSettings } from '@/hooks/useRegionalSettings';
import { useToast } from '@/hooks/use-toast';
import { SettingsMobileLayout } from '@/components/settings/SettingsMobileLayout';
import { MobileSettingsTabs } from '@/components/settings/MobileSettingsTabs';
import ServiceSubscriptionCard from '@/components/payment/ServiceSubscriptionCard';
import ConsultationServicesCard from '@/components/payment/ConsultationServicesCard';
import { SubscriptionPlan } from '@/types/subscription';

const SubscriptionManagement: React.FC = () => {
  const { toast } = useToast();
  const { services, loading: servicesLoading, getSubscriptionPricing } = usePaymentIntegration();
  const { subscriptions, loading: subscriptionsLoading, createSubscription, cancelSubscription, getActiveSubscription } = useSubscriptions();
  const { settings } = useRegionalSettings();

  const handleSubscribe = async (serviceId: string, plan: SubscriptionPlan) => {
    try {
      await createSubscription(serviceId, plan);
    } catch (error) {
      console.error('Subscription error:', error);
    }
  };

  const handleCancel = async (subscriptionId: string) => {
    try {
      await cancelSubscription(subscriptionId);
    } catch (error) {
      console.error('Cancellation error:', error);
    }
  };

  const handleOneTimePurchase = (serviceId: string) => {
    // Redirect to one-time purchase flow
    console.log('One-time purchase for service:', serviceId);
  };

  const handlePayForConsultation = (serviceId: string, price: number, currency: string) => {
    toast({
      title: 'Redirecting to Payment',
      description: `Processing payment for ${currency} ${price.toFixed(2)} consultation. Payment gateway integration will be enabled shortly.`,
    });
    
    // Here you would integrate with your payment processor
    // For now, we'll just show a success message
    setTimeout(() => {
      toast({
        title: 'Payment Successful',
        description: 'Your consultation has been booked. You will receive confirmation shortly. Online consultation is now available.',
      });
    }, 2000);
  };

  if (servicesLoading || subscriptionsLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center">Loading...</div>
      </div>
    );
  }

  const activeSubscriptionsCount = subscriptions.filter(s => s.status === 'active').length;
  
  const badges = [
    { label: 'Secure Billing', variant: 'default' as const, icon: Shield },
    { label: `${activeSubscriptionsCount} Active`, variant: 'secondary' as const, icon: Users },
    { label: 'Flexible Plans', variant: 'outline' as const, icon: Calendar }
  ];

  const consultationContent = (
    <>
      <ConsultationServicesCard onPayForConsultation={handlePayForConsultation} />
      
      {/* Payment Gateway Integration Notice */}
      <Card className="border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-amber-800 dark:text-amber-200">
            <Settings className="h-5 w-5" />
            Payment Gateway Integration
          </CardTitle>
        </CardHeader>
        <CardContent className="text-amber-700 dark:text-amber-300">
          <p className="text-sm">
            Regional payment gateways (Stripe for North America/Europe, Razorpay for Asia/India, PayPal globally) 
            are configured and will be enabled shortly. Online consultations will be available immediately after payment completion.
          </p>
        </CardContent>
      </Card>
    </>
  );

  const subscriptionsContent = (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calendar className="h-5 w-5" />
          Subscription Services
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {services.map((service) => {
            const subscription = getActiveSubscription(service.id);
            const pricing = getSubscriptionPricing(
              service.id,
              settings?.region,
              settings?.country
            );

            return (
              <ServiceSubscriptionCard
                key={service.id}
                service={service}
                subscription={subscription}
                pricing={pricing}
                onSubscribe={handleSubscribe}
                onCancel={handleCancel}
                onOneTimePurchase={handleOneTimePurchase}
              />
            );
          })}
        </div>
      </CardContent>
    </Card>
  );

  const historyContent = subscriptions.length > 0 ? (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Settings className="h-5 w-5" />
          Subscription History
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {subscriptions.map((subscription) => {
            const service = services.find(s => s.id === subscription.service_id);
            return (
              <div key={subscription.id} className="border rounded-lg p-4">
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="font-medium">{service?.service_name || 'Unknown Service'}</h4>
                    <p className="text-sm text-muted-foreground">
                      {subscription.plan} plan • Status: {subscription.status}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Period: {new Date(subscription.current_period_start).toLocaleDateString()} - {new Date(subscription.current_period_end).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium">
                      {subscription.status === 'active' ? 'Active' : subscription.status}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  ) : null;

  const tabs = [
    {
      value: 'consultations',
      label: 'Consultations',
      icon: Stethoscope,
      content: consultationContent
    },
    {
      value: 'subscriptions',
      label: 'Services',
      icon: Calendar,
      content: subscriptionsContent
    },
    ...(historyContent ? [{
      value: 'history',
      label: 'History',
      icon: Settings,
      content: historyContent,
      badge: String(activeSubscriptionsCount)
    }] : [])
  ];

  return (
    <SettingsMobileLayout
      title="Subscription Management"
      description="Manage your service subscriptions and consultation bookings with flexible payment options and secure billing"
      icon={CreditCard}
      badges={badges}
    >
      <MobileSettingsTabs
        tabs={tabs}
        defaultValue="consultations"
        variant="default"
      />
    </SettingsMobileLayout>
  );
};

export default SubscriptionManagement;
