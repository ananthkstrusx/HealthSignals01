import React, { useState } from 'react';
import { Accordion } from '@/components/ui/accordion';
import { AccordionSection } from '@/components/dashboard/AccordionSection';
import { Badge } from '@/components/ui/badge';
import { 
  Heart, 
  Shield, 
  Sparkles, 
  Camera, 
  Brain,
  Bell,
  Pill,
  Calendar,
  MessageSquare,
  Smile,
  Users,
  HeartHandshake
} from 'lucide-react';
import { AIHealthScore } from './AIHealthScore';
import { MedicationsWidget } from './MedicationsWidget';
import { AppointmentsWidget } from './AppointmentsWidget';
import { CareTeamWidget } from './CareTeamWidget';
import { WellnessMoodWidget } from './WellnessMoodWidget';
import { CognitiveHealthWidget } from './CognitiveHealthWidget';
import { MessagesWidget } from './MessagesWidget';
import { ConsentRequestBanner } from './ConsentRequestBanner';
import { FamilyMemberApprovalBanner } from './FamilyMemberApprovalBanner';
import { MyConsentsTab } from './MyConsentsTab';
import { AlertFeed } from '../caregiver-view/AlertFeed';
import { EmergencyButton } from './EmergencyButton';
import { useAuth } from '@/contexts/AuthContext';
import { SeniorHealthHub } from '../SeniorHealthHub';
import { HealthDataAccordion } from '../shared/HealthDataAccordion';
// AIHealthInsights removed (legacy VitalFusion)
import { useSecurePermissions } from '@/hooks/useSecurePermissions';
import { PendingConsentRequests } from '@/components/consent/PendingConsentRequests';
import { EmotionalConnectSection } from '../emotional-connect/EmotionalConnectSection';

interface SeniorViewDashboardProps {
  userName?: string;
}

export const SeniorViewDashboard: React.FC<SeniorViewDashboardProps> = ({ userName = 'there' }) => {
  const currentHour = new Date().getHours();
  const greeting = currentHour < 12 ? 'Good Morning' : currentHour < 18 ? 'Good Afternoon' : 'Good Evening';
  const { user } = useAuth();
  const { hasRole } = useSecurePermissions(user?.id);

  // Listen for navigation events from scan completion
  const [expandedSections, setExpandedSections] = useState<string[]>([
    'health-data', 
    'cognitive-health', 
    'alerts'
  ]);

  React.useEffect(() => {
    const handleNavigateToInsights = () => {
      setExpandedSections(prev => 
        prev.includes('ai-insights') ? prev : [...prev, 'ai-insights']
      );
    };
    
    const handleNavigateToVitals = () => {
      setExpandedSections(prev => 
        prev.includes('health-data') ? prev : [...prev, 'health-data']
      );
    };

    window.addEventListener('navigate-to-ai-insights' as any, handleNavigateToInsights);
    window.addEventListener('navigate-to-senior-view' as any, handleNavigateToVitals);
    
    return () => {
      window.removeEventListener('navigate-to-ai-insights' as any, handleNavigateToInsights);
      window.removeEventListener('navigate-to-senior-view' as any, handleNavigateToVitals);
    };
  }, []);
  
  // Check if current user is a senior using server-validated roles
  const isSenior = hasRole('senior');

  return (
    <div className="w-full bg-gradient-to-br from-background via-muted/30 to-accent/10 p-4 md:p-6 rounded-lg">
      <div className="max-w-[1600px] mx-auto space-y-6">
        {/* Header */}
        <div className="bg-card/95 backdrop-blur-sm rounded-2xl p-5 md:p-7 shadow-lg border border-border">
          <h1 className="text-3xl md:text-4xl font-bold text-card-foreground mb-2">
            {greeting}, {userName}! 👋
          </h1>
          <p className="text-lg md:text-xl text-muted-foreground">
            Here's your health at a glance
          </p>
          <div className="flex flex-wrap gap-2 mt-3">
            <Badge className="text-sm px-3 py-1 bg-success text-success-foreground hover:bg-success/90">
              <Heart className="h-3.5 w-3.5 mr-1.5" />
              Monitoring Active
            </Badge>
            <Badge variant="secondary" className="text-sm px-3 py-1">
              <Shield className="h-3.5 w-3.5 mr-1.5" />
              All Systems Normal
            </Badge>
          </div>
        </div>

        {/* Consent Request Banner */}
        <ConsentRequestBanner />

        {/* Family Member Approval Banner */}
        <FamilyMemberApprovalBanner />

        {/* Pending Consent Requests */}
        {user?.id && <PendingConsentRequests userId={user.id} />}

        {/* Accordion Sections */}
        <Accordion 
          type="multiple" 
          value={expandedSections}
          onValueChange={setExpandedSections}
          className="space-y-3"
        >
          {/* My Health Data */}
          <AccordionSection
            sectionId="health-data"
            title="My Health Data"
            icon={Heart}
          >
            <HealthDataAccordion userId={user?.id} />
          </AccordionSection>

          {/* Cognitive Health */}
          <AccordionSection
            sectionId="cognitive-health"
            title="Cognitive Health"
            icon={Brain}
          >
            <CognitiveHealthWidget />
          </AccordionSection>

          {/* AI Health Insights - migrated to AcuVital One */}

          {/* SpectraSense AI Scan */}
          <AccordionSection
            sectionId="scan"
            title="SpectraSense AI Scan"
            icon={Camera}
          >
            <SeniorHealthHub />
          </AccordionSection>

          {/* My Alerts */}
          <AccordionSection
            sectionId="alerts"
            title="My Alerts"
            icon={Bell}
          >
            <AlertFeed patientId={user?.id} />
          </AccordionSection>

          {/* Medications */}
          <AccordionSection
            sectionId="medications"
            title="Medications"
            icon={Pill}
          >
            <MedicationsWidget />
          </AccordionSection>

          {/* Appointments */}
          <AccordionSection
            sectionId="appointments"
            title="Appointments"
            icon={Calendar}
          >
            <AppointmentsWidget />
          </AccordionSection>

          {/* Messages */}
          <AccordionSection
            sectionId="messages"
            title="Messages"
            icon={MessageSquare}
          >
            <MessagesWidget />
          </AccordionSection>

          {/* Emotional Connect */}
          <AccordionSection
            sectionId="emotional-connect"
            title="Emotional Connect"
            icon={HeartHandshake}
          >
            <EmotionalConnectSection userType="senior" />
          </AccordionSection>

          {/* Wellness & Mood */}
          <AccordionSection
            sectionId="wellness"
            title="Wellness & Mood"
            icon={Smile}
          >
            <WellnessMoodWidget />
          </AccordionSection>

          {/* Care Team */}
          <AccordionSection
            sectionId="care-team"
            title="Care Team"
            icon={Users}
          >
            <CareTeamWidget />
          </AccordionSection>

          {/* My Consents */}
          <AccordionSection
            sectionId="consents"
            title="My Consents"
            icon={Shield}
          >
            <MyConsentsTab />
          </AccordionSection>
        </Accordion>
      </div>
      
      <EmergencyButton />
    </div>
  );
};
