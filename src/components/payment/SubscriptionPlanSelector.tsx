
import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Check } from 'lucide-react';
import { SubscriptionPlan, SubscriptionPricing } from '@/types/subscription';

interface SubscriptionPlanSelectorProps {
  serviceId: string;
  serviceName: string;
  pricing: SubscriptionPricing;
  selectedPlan: SubscriptionPlan;
  onPlanSelect: (plan: SubscriptionPlan) => void;
  onSubscribe: (serviceId: string, plan: SubscriptionPlan) => void;
  isOneTimeAvailable?: boolean;
  onOneTimePurchase?: (serviceId: string) => void;
}

const SubscriptionPlanSelector: React.FC<SubscriptionPlanSelectorProps> = ({
  serviceId,
  serviceName,
  pricing,
  selectedPlan,
  onPlanSelect,
  onSubscribe,
  isOneTimeAvailable = true,
  onOneTimePurchase
}) => {
  const monthlyPrice = pricing.monthly_price;
  const annualPrice = pricing.annual_price;
  const annualMonthlyEquivalent = annualPrice / 12;
  const savings = ((monthlyPrice - annualMonthlyEquivalent) / monthlyPrice) * 100;

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold">{serviceName} - Choose Your Plan</h3>
      
      <div className="grid gap-4 md:grid-cols-2">
        {/* Monthly Plan */}
        <Card 
          className={`cursor-pointer transition-all ${
            selectedPlan === 'monthly' 
              ? 'ring-2 ring-primary border-primary' 
              : 'hover:border-muted-foreground'
          }`}
          onClick={() => onPlanSelect('monthly')}
        >
          <CardContent className="p-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-lg font-medium">Monthly Plan</h4>
                {selectedPlan === 'monthly' && (
                  <Check className="h-5 w-5 text-primary" />
                )}
              </div>
              
              <div className="space-y-1">
                <div className="text-2xl font-bold">
                  {pricing.currency_symbol}{monthlyPrice}
                  <span className="text-sm font-normal text-muted-foreground">/month</span>
                </div>
                <p className="text-sm text-muted-foreground">
                  Billed monthly
                </p>
              </div>
              
              <ul className="space-y-2 text-sm">
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-green-500" />
                  Cancel anytime
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-green-500" />
                  Full access to all features
                </li>
              </ul>
            </div>
          </CardContent>
        </Card>

        {/* Annual Plan */}
        <Card 
          className={`cursor-pointer transition-all relative ${
            selectedPlan === 'annual' 
              ? 'ring-2 ring-primary border-primary' 
              : 'hover:border-muted-foreground'
          }`}
          onClick={() => onPlanSelect('annual')}
        >
          {savings > 0 && (
            <Badge className="absolute -top-2 left-1/2 transform -translate-x-1/2 bg-green-500">
              Save {Math.round(savings)}%
            </Badge>
          )}
          
          <CardContent className="p-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-lg font-medium">Annual Plan</h4>
                {selectedPlan === 'annual' && (
                  <Check className="h-5 w-5 text-primary" />
                )}
              </div>
              
              <div className="space-y-1">
                <div className="text-2xl font-bold">
                  {pricing.currency_symbol}{annualPrice}
                  <span className="text-sm font-normal text-muted-foreground">/year</span>
                </div>
                <p className="text-sm text-muted-foreground">
                  {pricing.currency_symbol}{annualMonthlyEquivalent.toFixed(2)}/month when billed annually
                </p>
              </div>
              
              <ul className="space-y-2 text-sm">
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-green-500" />
                  2 months free
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-green-500" />
                  Cancel anytime
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-green-500" />
                  Full access to all features
                </li>
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-3">
        <Button 
          onClick={() => onSubscribe(serviceId, selectedPlan)}
          className="w-full"
          size="lg"
        >
          Subscribe to {selectedPlan === 'monthly' ? 'Monthly' : 'Annual'} Plan
        </Button>
        
        {isOneTimeAvailable && onOneTimePurchase && (
          <Button 
            variant="outline"
            onClick={() => onOneTimePurchase(serviceId)}
            className="w-full"
          >
            One-Time Purchase Available
          </Button>
        )}
      </div>
    </div>
  );
};

export default SubscriptionPlanSelector;
