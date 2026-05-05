
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CheckCircle, Users, Shield, Building2, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const OnboardingComplete: React.FC = () => {
  const navigate = useNavigate();

  const completionItems = [
    {
      icon: Building2,
      title: 'Organization Created',
      description: 'Your organization is set up with access codes for team members'
    },
    {
      icon: Users,
      title: 'Users Provisioned',
      description: 'Team members have been added with appropriate roles'
    },
    {
      icon: Shield,
      title: 'Permissions Configured',
      description: 'Role-based access control is active and secure'
    }
  ];

  const nextSteps = [
    {
      title: 'Manage Users',
      description: 'Add more users or modify existing roles',
      action: () => navigate('/org/members'),
      buttonText: 'Go to Members'
    },
    {
      title: 'Organization Settings',
      description: 'Configure additional organization preferences',
      action: () => navigate('/org/settings'),
      buttonText: 'Open Settings'
    },
    {
      title: 'View Dashboard',
      description: 'Start using the application with your team',
      action: () => navigate('/dashboard'),
      buttonText: 'Go to Dashboard'
    }
  ];

  return (
    <div className="space-y-6">
      <div className="text-center">
        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <CheckCircle className="w-8 h-8 text-green-600" />
        </div>
        <h3 className="text-xl font-semibold text-green-600">Setup Complete!</h3>
        <p className="text-muted-foreground mt-2">
          Your RBAC system is now configured and ready to use
        </p>
      </div>

      {/* Completion Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">What You've Accomplished</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {completionItems.map((item, index) => (
              <div key={index} className="flex items-start space-x-3">
                <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <item.icon className="w-4 h-4 text-green-600" />
                </div>
                <div>
                  <h4 className="font-medium">{item.title}</h4>
                  <p className="text-sm text-muted-foreground">{item.description}</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Next Steps */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Next Steps</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {nextSteps.map((step, index) => (
              <Card key={index} className="border-gray-200">
                <CardContent className="pt-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-medium">{step.title}</h4>
                      <p className="text-sm text-muted-foreground">{step.description}</p>
                    </div>
                    <Button onClick={step.action} variant="outline" size="sm">
                      {step.buttonText}
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Success Message */}
      <Card className="border-green-200 bg-green-50">
        <CardContent className="pt-4">
          <div className="text-center">
            <p className="text-green-700 font-medium">
              🎉 Congratulations! Your team can now securely access the application with proper role-based permissions.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
