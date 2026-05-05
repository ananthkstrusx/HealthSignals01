
import React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Progress } from '@/components/ui/progress';

interface SubscriptionStatusProps {
  subscription: any;
  trialInfo: any;
  isLoading: boolean;
}

export const SubscriptionStatus: React.FC<SubscriptionStatusProps> = ({ 
  subscription, 
  trialInfo,
  isLoading 
}) => {
  const getStatusText = () => {
    if (isLoading) return { title: 'Loading...', desc: 'Please wait while we check your subscription status.' };
    
    if (subscription?.status === 'active') {
      return { 
        title: `${subscription.plan_id} Plan`, 
        desc: `Your subscription is active until ${new Date(subscription.end_date).toLocaleDateString()}.` 
      };
    }
    
    if (trialInfo) {
      const today = new Date();
      const endDate = new Date(trialInfo.end_date);
      const daysLeft = Math.ceil((endDate.getTime() - today.getTime()) / (1000 * 3600 * 24));
      
      if (daysLeft > 0) {
        return { 
          title: 'Trial Active', 
          desc: `You have ${daysLeft} days left in your free trial.`,
          progress: (7 - daysLeft) / 7 * 100
        };
      } else {
        return { 
          title: 'Trial Expired', 
          desc: 'Your free trial has expired. Please subscribe to continue using AI Biomarkers.'
        };
      }
    }
    
    return { 
      title: 'No Subscription', 
      desc: 'Start your 7-day free trial or subscribe now to access AI Biomarkers.'
    };
  };
  
  const status = getStatusText();
  
  return (
    <Card>
      <CardHeader>
        <CardTitle>{isLoading ? <Skeleton className="h-6 w-32" /> : status.title}</CardTitle>
        <CardDescription>{isLoading ? <Skeleton className="h-4 w-64" /> : status.desc}</CardDescription>
      </CardHeader>
      
      {status.progress !== undefined && (
        <CardContent>
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span>Trial Period</span>
              <span>7 days</span>
            </div>
            <Progress value={status.progress} />
          </div>
        </CardContent>
      )}
      
      <CardFooter className="flex justify-end gap-2">
        {!subscription?.status && (
          <>
            {!trialInfo && (
              <Button variant="outline">Start Free Trial</Button>
            )}
            <Button>Subscribe Now</Button>
          </>
        )}
      </CardFooter>
    </Card>
  );
};
