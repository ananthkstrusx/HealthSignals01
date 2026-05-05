
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Calendar, CreditCard, AlertCircle } from 'lucide-react';
import { ServiceWithPricing } from '@/types/payment';
import { Subscription, SubscriptionPlan, SubscriptionPricing } from '@/types/subscription';
import SubscriptionPlanSelector from './SubscriptionPlanSelector';

interface ServiceSubscriptionCardProps {
  service: ServiceWithPricing;
  subscription?: Subscription | null;
  pricing: SubscriptionPricing;
  onSubscribe: (serviceId: string, plan: SubscriptionPlan) => void;
  onCancel: (subscriptionId: string) => void;
  onOneTimePurchase?: (serviceId: string) => void;
}

const ServiceSubscriptionCard: React.FC<ServiceSubscriptionCardProps> = ({
  service,
  subscription,
  pricing,
  onSubscribe,
  onCancel,
  onOneTimePurchase
}) => {
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan>('monthly');
  const [showPlans, setShowPlans] = useState(false);

  const isSubscribed = subscription?.status === 'active';
  const isExpiringSoon = subscription && new Date(subscription.current_period_end) < new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  if (isSubscribed) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5" />
              {service.service_name}
            </CardTitle>
            <Badge variant="default">Active</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm">
                {subscription.plan === 'monthly' ? 'Monthly' : 'Annual'} Plan
              </span>
            </div>
            <div className="text-sm text-muted-foreground">
              Next billing: {new Date(subscription.current_period_end).toLocaleDateString()}
            </div>
            {isExpiringSoon && (
              <div className="flex items-center gap-2 text-amber-600">
                <AlertCircle className="h-4 w-4" />
                <span className="text-sm">Expires in less than 7 days</span>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <Button
              variant="outline"
              onClick={() => onCancel(subscription.id)}
              className="w-full"
            >
              Cancel Subscription
            </Button>
            {subscription.cancel_at_period_end && (
              <p className="text-sm text-muted-foreground text-center">
                Will cancel at period end
              </p>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (showPlans) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{service.service_name}</CardTitle>
        </CardHeader>
        <CardContent>
          <SubscriptionPlanSelector
            serviceId={service.id}
            serviceName={service.service_name}
            pricing={pricing}
            selectedPlan={selectedPlan}
            onPlanSelect={setSelectedPlan}
            onSubscribe={onSubscribe}
            onOneTimePurchase={onOneTimePurchase}
          />
          <Button
            variant="ghost"
            onClick={() => setShowPlans(false)}
            className="w-full mt-4"
          >
            Back
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{service.service_name}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <div className="text-sm text-muted-foreground">
            Choose from flexible subscription plans
          </div>
          <div className="space-y-1">
            <div className="flex justify-between">
              <span>Monthly:</span>
              <span className="font-medium">
                {pricing.currency_symbol}{pricing.monthly_price}/month
              </span>
            </div>
            <div className="flex justify-between">
              <span>Annual:</span>
              <span className="font-medium">
                {pricing.currency_symbol}{pricing.annual_price}/year
              </span>
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <Button
            onClick={() => setShowPlans(true)}
            className="w-full"
          >
            View Subscription Plans
          </Button>
          {onOneTimePurchase && (
            <Button
              variant="outline"
              onClick={() => onOneTimePurchase(service.id)}
              className="w-full"
            >
              One-Time Purchase
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default ServiceSubscriptionCard;
