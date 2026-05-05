
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Rocket, 
  Building2, 
  Users, 
  Shield, 
  CheckCircle, 
  ArrowRight,
  Clock,
  Zap
} from 'lucide-react';
import { RBACMobileLayout } from './RBACMobileLayout';
import { OnboardingWizard } from './onboarding/OnboardingWizard';

export const RBACQuickStart: React.FC = () => {
  const [showWizard, setShowWizard] = useState(false);

  const features = [
    {
      icon: Building2,
      title: 'Organization Setup',
      description: 'Create your organization with secure access codes',
      time: '2 min'
    },
    {
      icon: Users,
      title: 'User Provisioning',
      description: 'Add team members individually or in bulk',
      time: '5 min'
    },
    {
      icon: Shield,
      title: 'Role Configuration',
      description: 'Set up permissions and access levels',
      time: '3 min'
    }
  ];

  const benefits = [
    'Secure role-based access control',
    'Streamlined user onboarding',
    'Granular permission management',
    'Bulk user import capabilities',
    'Organization-wide settings'
  ];

  if (showWizard) {
    return <OnboardingWizard />;
  }

  return (
    <div className="space-y-6">
      {/* Hero Section */}
      <Card className="border-primary/20 bg-gradient-to-r from-primary/5 to-primary/10">
        <CardContent className="pt-6 sm:pt-8">
          <div className="text-center space-y-3 sm:space-y-4">
            <div className="w-12 h-12 sm:w-16 sm:h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
              <Rocket className="w-6 h-6 sm:w-8 sm:h-8 text-primary" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-bold">RBAC Quick Start</h2>
              <p className="text-muted-foreground mt-2 text-sm sm:text-base">
                Set up your organization's role-based access control in under 10 minutes
              </p>
            </div>
            <div className="flex items-center justify-center space-x-2">
              <Clock className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">~10 minutes to complete</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Features Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
        {features.map((feature, index) => (
          <Card key={index} className="relative">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <feature.icon className="w-6 h-6 sm:w-8 sm:h-8 text-primary" />
                <Badge variant="secondary" className="text-xs">
                  {feature.time}
                </Badge>
              </div>
              <CardTitle className="text-base sm:text-lg">{feature.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">{feature.description}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Benefits */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center text-base sm:text-lg">
            <Zap className="w-4 h-4 sm:w-5 sm:h-5 mr-2 text-primary" />
            What You'll Get
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-2 sm:gap-3">
            {benefits.map((benefit, index) => (
              <div key={index} className="flex items-center space-x-2">
                <CheckCircle className="w-4 h-4 text-green-600 flex-shrink-0" />
                <span className="text-sm">{benefit}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Call to Action */}
      <Card className="border-primary/20">
        <CardContent className="pt-4 sm:pt-6">
          <div className="text-center space-y-3 sm:space-y-4">
            <h3 className="text-base sm:text-lg font-semibold">Ready to Get Started?</h3>
            <p className="text-muted-foreground text-sm sm:text-base">
              Our guided wizard will walk you through each step of the setup process
            </p>
            <Button 
              onClick={() => setShowWizard(true)} 
              size="lg"
              className="w-full sm:w-auto"
            >
              Start RBAC Setup
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Help Section */}
      <Card className="border-blue-200 bg-blue-50 dark:border-blue-800 dark:bg-blue-950">
        <CardContent className="pt-3 sm:pt-4">
          <div className="text-center">
            <p className="text-sm text-blue-700 dark:text-blue-300">
              <strong>Need help?</strong> Each step includes detailed instructions and validation to ensure everything is configured correctly.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
