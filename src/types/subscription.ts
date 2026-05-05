
export type SubscriptionPlan = 'monthly' | 'annual';
export type SubscriptionStatus = 'active' | 'inactive' | 'cancelled' | 'past_due' | 'trialing';

export interface Subscription {
  id: string;
  user_id: string;
  service_id: string;
  plan: SubscriptionPlan;
  status: SubscriptionStatus;
  current_period_start: string;
  current_period_end: string;
  cancel_at_period_end: boolean;
  stripe_subscription_id?: string;
  paypal_subscription_id?: string;
  razorpay_subscription_id?: string;
  created_at: string;
  updated_at: string;
}

export interface SubscriptionPricing {
  monthly_price: number;
  annual_price: number;
  currency: string;
  currency_symbol: string;
  annual_discount_percentage?: number;
}
