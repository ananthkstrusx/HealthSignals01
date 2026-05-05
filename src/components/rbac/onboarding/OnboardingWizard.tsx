
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { CheckCircle, Circle, ArrowRight, ArrowLeft } from 'lucide-react';
import { OrganizationSetup } from './steps/OrganizationSetup';
import { UserProvisioning } from './steps/UserProvisioning';
import { RoleConfiguration } from './steps/RoleConfiguration';
import { OnboardingComplete } from './steps/OnboardingComplete';

interface OnboardingStep {
  id: string;
  title: string;
  description: string;
  completed: boolean;
}

export const OnboardingWizard: React.FC = () => {
  const [currentStep, setCurrentStep] = useState(0);
  const [steps, setSteps] = useState<OnboardingStep[]>([
    {
      id: 'organization',
      title: 'Organization Setup',
      description: 'Create your organization and generate access codes',
      completed: false
    },
    {
      id: 'users',
      title: 'User Provisioning',
      description: 'Add team members and assign roles',
      completed: false
    },
    {
      id: 'roles',
      title: 'Role Configuration',
      description: 'Configure permissions and access levels',
      completed: false
    },
    {
      id: 'complete',
      title: 'Complete Setup',
      description: 'Review and finalize your RBAC configuration',
      completed: false
    }
  ]);

  const updateStepCompletion = (stepIndex: number, completed: boolean) => {
    setSteps(prev => prev.map((step, index) => 
      index === stepIndex ? { ...step, completed } : step
    ));
  };

  const nextStep = () => {
    if (currentStep < steps.length - 1) {
      updateStepCompletion(currentStep, true);
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const progress = ((currentStep + 1) / steps.length) * 100;

  const renderStepContent = () => {
    switch (currentStep) {
      case 0:
        return <OrganizationSetup onComplete={() => updateStepCompletion(0, true)} />;
      case 1:
        return <UserProvisioning onComplete={() => updateStepCompletion(1, true)} />;
      case 2:
        return <RoleConfiguration onComplete={() => updateStepCompletion(2, true)} />;
      case 3:
        return <OnboardingComplete />;
      default:
        return null;
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Progress Header */}
      <Card>
        <CardHeader>
          <CardTitle>RBAC Onboarding</CardTitle>
          <CardDescription>
            Set up your organization's role-based access control system
          </CardDescription>
          <Progress value={progress} className="mt-4" />
        </CardHeader>
      </Card>

      {/* Steps Navigation */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            {steps.map((step, index) => (
              <div key={step.id} className="flex items-center">
                <div className="flex flex-col items-center">
                  <div className={`flex items-center justify-center w-10 h-10 rounded-full border-2 ${
                    step.completed 
                      ? 'bg-green-500 border-green-500 text-white' 
                      : index === currentStep 
                        ? 'border-primary bg-primary text-white'
                        : 'border-gray-300 text-gray-400'
                  }`}>
                    {step.completed ? (
                      <CheckCircle className="w-6 h-6" />
                    ) : (
                      <Circle className="w-6 h-6" />
                    )}
                  </div>
                  <div className="mt-2 text-center">
                    <div className="text-sm font-medium">{step.title}</div>
                    <div className="text-xs text-muted-foreground">{step.description}</div>
                  </div>
                </div>
                {index < steps.length - 1 && (
                  <ArrowRight className="w-4 h-4 mx-4 text-gray-400" />
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Step Content */}
      <Card>
        <CardContent className="pt-6">
          {renderStepContent()}
        </CardContent>
      </Card>

      {/* Navigation Buttons */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex justify-between">
            <Button 
              variant="outline" 
              onClick={prevStep} 
              disabled={currentStep === 0}
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Previous
            </Button>
            <Button 
              onClick={nextStep} 
              disabled={currentStep === steps.length - 1 || !steps[currentStep].completed}
            >
              Next
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
