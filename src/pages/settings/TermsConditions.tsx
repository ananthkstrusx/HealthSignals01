import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { SettingsMobileLayout } from '@/components/settings/SettingsMobileLayout';
import { FileText, CheckCircle, Shield, AlertCircle, Calendar, ExternalLink } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useOnboardingStatus } from '@/hooks/useOnboardingStatus';
import { format } from 'date-fns';
import { FullTermsModal } from '@/components/onboarding/FullTermsModal';
import { FullPrivacyPolicyModal } from '@/components/onboarding/FullPrivacyPolicyModal';

const TermsConditions: React.FC = () => {
  const { user } = useAuth();
  const { onboardingData, loading } = useOnboardingStatus(user?.id);
  const [showTerms, setShowTerms] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);

  const badges = [
    { label: 'Terms of Use', variant: 'default' as const, icon: FileText },
    { label: 'Privacy Policy', variant: 'secondary' as const, icon: Shield },
    { label: 'Medical Disclaimer', variant: 'outline' as const, icon: AlertCircle },
  ];

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'Not accepted';
    try {
      return format(new Date(dateString), 'PPpp');
    } catch {
      return 'Invalid date';
    }
  };

  const getStatusBadge = (accepted?: boolean) => {
    return accepted ? (
      <Badge variant="default" className="gap-1 text-[10px] sm:text-xs flex-shrink-0">
        <CheckCircle className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
        Accepted
      </Badge>
    ) : (
      <Badge variant="secondary" className="gap-1 text-[10px] sm:text-xs flex-shrink-0">
        <AlertCircle className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
        Not Accepted
      </Badge>
    );
  };

  if (loading) {
    return (
      <SettingsMobileLayout
        title="Terms & Conditions"
        description="View your accepted agreements and compliance documents"
        icon={FileText}
        badges={badges}
      >
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-center py-12">
              <div className="animate-pulse text-muted-foreground">Loading...</div>
            </div>
          </CardContent>
        </Card>
      </SettingsMobileLayout>
    );
  }

  return (
    <SettingsMobileLayout
      title="Terms & Conditions"
      description="View your accepted agreements and compliance documents"
      icon={FileText}
      badges={badges}
    >
      <Card>
        <CardHeader className="px-3 sm:px-6 pt-4 sm:pt-6 pb-3 sm:pb-4">
          <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
            <FileText className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0" />
            Acceptance History
          </CardTitle>
          <CardDescription className="text-xs sm:text-sm">
            Review your consent and agreement history for Forecura's terms and policies
          </CardDescription>
        </CardHeader>
        <CardContent className="px-3 sm:px-6 pb-4 sm:pb-6 space-y-4 sm:space-y-6">
          {/* Onboarding Status */}
          <div className="space-y-3 sm:space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs sm:text-sm font-semibold">Onboarding Status</h3>
              {onboardingData?.onboarding_completed ? (
                <Badge variant="default" className="gap-1 text-[10px] sm:text-xs">
                  <CheckCircle className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                  Completed
                </Badge>
              ) : (
                <Badge variant="destructive" className="gap-1 text-[10px] sm:text-xs">
                  <AlertCircle className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                  Incomplete
                </Badge>
              )}
            </div>
            
            {onboardingData?.onboarding_completed_at && (
              <div className="flex items-center gap-2 text-[10px] sm:text-sm text-muted-foreground">
                <Calendar className="w-3 h-3 sm:w-4 sm:h-4 flex-shrink-0" />
                <span className="truncate">Completed: {formatDate(onboardingData.onboarding_completed_at)}</span>
              </div>
            )}
            
            {onboardingData?.onboarding_version && (
              <div className="text-[9px] sm:text-xs text-muted-foreground">
                Version: {onboardingData.onboarding_version}
              </div>
            )}
          </div>

          <Separator />

          {/* Terms of Use */}
          <div className="space-y-2 sm:space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-0.5 sm:space-y-1 min-w-0 flex-1">
                <h3 className="text-xs sm:text-sm font-semibold flex items-center gap-1.5 sm:gap-2">
                  <FileText className="w-3 h-3 sm:w-4 sm:h-4 flex-shrink-0" />
                  <span className="truncate">Terms of Use</span>
                </h3>
                <p className="text-[10px] sm:text-xs text-muted-foreground">
                  Platform usage agreement and permitted activities
                </p>
              </div>
              {getStatusBadge(onboardingData?.terms_accepted)}
            </div>
            
            {onboardingData?.terms_accepted_at && (
              <div className="text-[10px] sm:text-xs text-muted-foreground pl-4 sm:pl-6">
                Accepted: {formatDate(onboardingData.terms_accepted_at)}
              </div>
            )}
            
            <Button 
              variant="outline" 
              size="sm" 
              className="w-full sm:w-auto min-h-[44px] text-xs sm:text-sm"
              onClick={() => setShowTerms(true)}
            >
              <ExternalLink className="w-3 h-3 sm:w-4 sm:h-4 mr-1.5 sm:mr-2" />
              View Full Terms
            </Button>
          </div>

          <Separator />

          {/* Privacy Policy */}
          <div className="space-y-2 sm:space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-0.5 sm:space-y-1 min-w-0 flex-1">
                <h3 className="text-xs sm:text-sm font-semibold flex items-center gap-1.5 sm:gap-2">
                  <Shield className="w-3 h-3 sm:w-4 sm:h-4 flex-shrink-0" />
                  <span className="truncate">Privacy & Data Consent</span>
                </h3>
                <p className="text-[10px] sm:text-xs text-muted-foreground">
                  Data processing, storage, and privacy rights (HIPAA, GDPR, DPDP, PDPA)
                </p>
              </div>
              {getStatusBadge(onboardingData?.privacy_consent_accepted)}
            </div>
            
            {onboardingData?.privacy_consent_accepted_at && (
              <div className="text-[10px] sm:text-xs text-muted-foreground pl-4 sm:pl-6">
                Accepted: {formatDate(onboardingData.privacy_consent_accepted_at)}
              </div>
            )}
            
            <Button 
              variant="outline" 
              size="sm" 
              className="w-full sm:w-auto min-h-[44px] text-xs sm:text-sm"
              onClick={() => setShowPrivacy(true)}
            >
              <ExternalLink className="w-3 h-3 sm:w-4 sm:h-4 mr-1.5 sm:mr-2" />
              View Privacy Policy
            </Button>
          </div>

          <Separator />

          {/* Medical Disclaimer */}
          <div className="space-y-2 sm:space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-0.5 sm:space-y-1 min-w-0 flex-1">
                <h3 className="text-xs sm:text-sm font-semibold flex items-center gap-1.5 sm:gap-2">
                  <AlertCircle className="w-3 h-3 sm:w-4 sm:h-4 flex-shrink-0" />
                  <span className="truncate">AI Medical Disclaimer</span>
                </h3>
                <p className="text-[10px] sm:text-xs text-muted-foreground">
                  Understanding AI screening vs. clinical diagnosis
                </p>
              </div>
              {getStatusBadge(onboardingData?.medical_disclaimer_acknowledged)}
            </div>
            
            {onboardingData?.medical_disclaimer_acknowledged_at && (
              <div className="text-[10px] sm:text-xs text-muted-foreground pl-4 sm:pl-6">
                Acknowledged: {formatDate(onboardingData.medical_disclaimer_acknowledged_at)}
              </div>
            )}
            
            <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-2 sm:p-3 text-[10px] sm:text-xs text-foreground/90">
              <p className="flex items-start gap-1.5 sm:gap-2">
                <AlertCircle className="w-3 h-3 sm:w-4 sm:h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                <span>
                  Forecura provides AI screening indicators only, not medical diagnoses. 
                  Always consult a physician for clinical guidance.
                </span>
              </p>
            </div>
          </div>

          {!onboardingData?.onboarding_completed && (
            <>
              <Separator />
              <div className="bg-muted/50 rounded-lg p-3 sm:p-4">
                <p className="text-xs sm:text-sm text-muted-foreground">
                  To complete your onboarding and accept all required agreements, please log out 
                  and log back in to view the onboarding flow.
                </p>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <FullTermsModal open={showTerms} onOpenChange={setShowTerms} />
      <FullPrivacyPolicyModal open={showPrivacy} onOpenChange={setShowPrivacy} />
    </SettingsMobileLayout>
  );
};

export default TermsConditions;
