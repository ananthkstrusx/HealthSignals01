import React, { useState } from 'react';
import { OnboardingLayout } from './OnboardingLayout';
import { TermsScreen } from './TermsScreen';
import { PrivacyScreen } from './PrivacyScreen';
import { MedicalDisclaimerScreen } from './MedicalDisclaimerScreen';
import { ProfileCompletionScreen } from './ProfileCompletionScreen';
import { useOnboardingStatus } from '@/hooks/useOnboardingStatus';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

interface OnboardingFlowProps {
  onComplete: () => void;
}

export const OnboardingFlow: React.FC<OnboardingFlowProps> = ({ onComplete }) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const { user } = useAuth();
  const { saveOnboardingAcceptance } = useOnboardingStatus(user?.id);

  const handleTermsAccept = async () => {
    if (!user?.id) return;

    try {
      await saveOnboardingAcceptance(user.id, 'terms');
      setCurrentStep(2);
    } catch (error) {
      toast.error('Failed to save terms acceptance. Please try again.');
    }
  };

  const handlePrivacyConsent = async () => {
    if (!user?.id) return;

    try {
      await saveOnboardingAcceptance(user.id, 'privacy');
      setCurrentStep(3);
    } catch (error) {
      toast.error('Failed to save privacy consent. Please try again.');
    }
  };

  const handleMedicalAccept = async () => {
    if (!user?.id) return;

    setIsLoading(true);
    try {
      await saveOnboardingAcceptance(user.id, 'medical');
      // Move to profile completion step instead of completing
      setCurrentStep(4);
    } catch (error) {
      toast.error('Failed to save medical disclaimer. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleProfileComplete = () => {
    toast.success('Onboarding completed successfully!');
    onComplete();
  };

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return <TermsScreen onAccept={handleTermsAccept} />;
      case 2:
        return <PrivacyScreen onConsent={handlePrivacyConsent} />;
      case 3:
        return <MedicalDisclaimerScreen onAccept={handleMedicalAccept} isLoading={isLoading} />;
      case 4:
        return user?.id ? (
          <ProfileCompletionScreen 
            userId={user.id} 
            onComplete={handleProfileComplete} 
          />
        ) : null;
      default:
        return null;
    }
  };

  const stepTitles = [
    { title: 'Welcome to Forecura', subtitle: 'Before you begin, please review our Terms of Use.' },
    { title: 'Your Privacy Matters', subtitle: 'How we handle your data.' },
    { title: 'Important Medical Notice', subtitle: "How to interpret Forecura's AI insights." },
    { title: 'Complete Your Profile', subtitle: 'Required information for personalized care.' },
  ];

  return (
    <OnboardingLayout
      title={stepTitles[currentStep - 1].title}
      subtitle={stepTitles[currentStep - 1].subtitle}
      currentStep={currentStep}
      totalSteps={4}
    >
      {renderStep()}
    </OnboardingLayout>
  );
};
