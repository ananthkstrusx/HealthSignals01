import React from 'react';
import { HealthSafetyOverview } from './HealthSafetyOverview';
import { AppointmentsCareManagement } from './AppointmentsCareManagement';
import { CognitiveWellbeing } from './CognitiveWellbeing';
import { FamilyCommunication } from './FamilyCommunication';
import { AnalyticsReports } from './AnalyticsReports';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Heart, Loader2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useLinkedSenior } from '@/hooks/useLinkedSenior';
import { EmotionalConnectSection } from '../emotional-connect/EmotionalConnectSection';

interface FamilyViewDashboardProps {
  patientName?: string;
}

export const FamilyViewDashboard: React.FC<FamilyViewDashboardProps> = ({ 
  patientName 
}) => {
  const { user } = useAuth();
  const { linkedSenior, isLoading } = useLinkedSenior(user?.id);
  
  const displayName = patientName || linkedSenior?.seniorName || "Your Loved One";
  const seniorId = linkedSenior?.seniorId;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-4 md:space-y-6">
      {/* Welcome Banner */}
      <Card className="bg-gradient-to-r from-primary/10 via-primary/5 to-background border-primary/20">
        <CardHeader className="pb-3 md:pb-4">
          <CardTitle className="text-lg md:text-xl flex items-center gap-2">
            <Heart className="h-5 w-5 md:h-6 md:w-6 text-primary" />
            Family Care Dashboard
          </CardTitle>
          <CardDescription className="text-sm md:text-base">
            Stay connected with {displayName}'s health and wellbeing
          </CardDescription>
        </CardHeader>
      </Card>

      {!seniorId ? (
        <Card className="border-amber-200 bg-amber-50 dark:bg-amber-950/20">
          <CardContent className="p-6 text-center">
            <p className="text-amber-700 dark:text-amber-300">
              No linked senior found. Please contact support to link your account to a senior family member.
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Health & Safety Overview - now with correct senior ID */}
          <HealthSafetyOverview seniorId={seniorId} />

          {/* Appointments & Care Management */}
          <AppointmentsCareManagement />

          {/* Cognitive & Emotional Wellbeing */}
          <CognitiveWellbeing />

          {/* Emotional Connect - Voice/Video Messages */}
          <EmotionalConnectSection 
            userType="family"
            recipientId={seniorId}
            recipientName={displayName}
          />

          {/* Communication & Interaction */}
          <FamilyCommunication patientName={displayName} />

          {/* Analytics & Reports */}
          <AnalyticsReports />
        </>
      )}
    </div>
  );
};
