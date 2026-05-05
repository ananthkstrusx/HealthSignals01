
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Subscription, SubscriptionPlan } from '@/types/subscription';

// Helper function to convert database subscription to our Subscription type
const convertDatabaseSubscription = (dbSub: any): Subscription => {
  return {
    id: dbSub.id,
    user_id: dbSub.user_id,
    service_id: dbSub.service_id,
    plan: dbSub.plan as SubscriptionPlan,
    status: dbSub.status,
    current_period_start: dbSub.current_period_start,
    current_period_end: dbSub.current_period_end,
    cancel_at_period_end: dbSub.cancel_at_period_end,
    stripe_subscription_id: dbSub.stripe_subscription_id,
    paypal_subscription_id: dbSub.paypal_subscription_id,
    razorpay_subscription_id: dbSub.razorpay_subscription_id,
    created_at: dbSub.created_at,
    updated_at: dbSub.updated_at
  };
};

export const useSubscriptions = () => {
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchSubscriptions = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('subscriptions')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      // Convert database subscriptions to our Subscription type
      const convertedSubscriptions = (data || []).map(convertDatabaseSubscription);
      setSubscriptions(convertedSubscriptions);
    } catch (error: any) {
      console.error('Error fetching subscriptions:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch subscriptions',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const createSubscription = async (serviceId: string, plan: SubscriptionPlan) => {
    try {
      const { data, error } = await supabase.functions.invoke('create-subscription', {
        body: { serviceId, plan }
      });

      if (error) throw error;

      if (data?.url) {
        // Redirect to payment provider
        window.open(data.url, '_blank');
      }

      toast({
        title: 'Success',
        description: 'Subscription checkout initiated'
      });

      return data;
    } catch (error: any) {
      console.error('Error creating subscription:', error);
      toast({
        title: 'Error',
        description: 'Failed to create subscription',
        variant: 'destructive'
      });
      throw error;
    }
  };

  const cancelSubscription = async (subscriptionId: string) => {
    try {
      const { error } = await supabase.functions.invoke('cancel-subscription', {
        body: { subscriptionId }
      });

      if (error) throw error;

      toast({
        title: 'Success',
        description: 'Subscription cancelled successfully'
      });

      fetchSubscriptions(); // Refresh the list
    } catch (error: any) {
      console.error('Error cancelling subscription:', error);
      toast({
        title: 'Error',
        description: 'Failed to cancel subscription',
        variant: 'destructive'
      });
      throw error;
    }
  };

  const getActiveSubscription = (serviceId: string): Subscription | null => {
    return subscriptions.find(
      sub => sub.service_id === serviceId && sub.status === 'active'
    ) || null;
  };

  useEffect(() => {
    fetchSubscriptions();
  }, []);

  return {
    subscriptions,
    loading,
    createSubscription,
    cancelSubscription,
    getActiveSubscription,
    refetch: fetchSubscriptions
  };
};
