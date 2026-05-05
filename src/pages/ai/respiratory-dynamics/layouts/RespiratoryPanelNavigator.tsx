import React from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Users, 
  Video, 
  Activity, 
  BarChart3, 
  BookOpen,
  Share2,
  Brain,
  FileText,
  Stethoscope,
  HeartPulse,
  TrendingUp,
  Shield,
  LucideIcon,
  ClipboardCheck
} from 'lucide-react';
import { useRespiratoryPanels } from '../context/useRespiratoryPanels';
import { RespiratoryPanel } from '../types/RespiratoryState';

interface PanelConfig {
  id: RespiratoryPanel;
  label: string;
  icon: LucideIcon;
  shortLabel?: string;
}

// Patient workflow - available to patients for capture
const patientCaptureGroup: PanelConfig[] = [
  { id: 'capture', label: 'Capture Recording', icon: Video, shortLabel: 'Capture' },
  { id: 'sessions', label: 'Session History', icon: Activity, shortLabel: 'Sessions' },
];

// Clinician enrollment - physicians/nurses manage patient enrollment
const clinicianEnrollmentGroup: PanelConfig[] = [
  { id: 'patients', label: 'Patient Enrollment', icon: Users, shortLabel: 'Patients' },
];

// Results & Intelligence - visible after physician review
const resultsGroup: PanelConfig[] = [
  { id: 'results', label: 'Results & Insights', icon: FileText, shortLabel: 'Results' },
  { id: 'cough-intelligence', label: 'Cough Intelligence', icon: Stethoscope, shortLabel: 'Cough' },
  { id: 'respiratory-indices', label: 'Risk Indices', icon: HeartPulse, shortLabel: 'Indices' },
  { id: 'longitudinal', label: 'Timeline & Trends', icon: TrendingUp, shortLabel: 'Trends' },
];

// Caregiver sharing - physician/nurse only
const caregiverGroup: PanelConfig[] = [
  { id: 'sharing', label: 'Caregiver Sharing', icon: Share2, shortLabel: 'Sharing' },
];

// Physician review queue
const physicianReviewGroup: PanelConfig[] = [
  { id: 'physician-review', label: 'Review Queue', icon: ClipboardCheck, shortLabel: 'Review' },
];

// Management - general access
const managementGroup: PanelConfig[] = [
  { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
  { id: 'guide', label: 'How-to Guide', icon: BookOpen, shortLabel: 'Guide' },
];

// ML & Governance - super user only
const superUserGroup: PanelConfig[] = [
  { id: 'ml-training', label: 'ML Training', icon: Brain },
  { id: 'governance', label: 'Model Governance', icon: Shield, shortLabel: 'Governance' },
];

export const RespiratoryPanelNavigator: React.FC = () => {
  const { 
    activePanel, 
    setActivePanel, 
    hasMLAccess, 
    isClinician, 
    isPatient,
    canCapture,
    canViewResults,
    canManagePatients 
  } = useRespiratoryPanels();

  const renderButton = (panel: PanelConfig) => (
    <Button
      key={panel.id}
      variant={activePanel === panel.id ? 'default' : 'outline'}
      size="sm"
      onClick={() => setActivePanel(panel.id)}
      className="gap-2 whitespace-nowrap"
    >
      <panel.icon className="h-4 w-4" />
      <span className="hidden sm:inline">{panel.label}</span>
      <span className="sm:hidden">{panel.shortLabel || panel.label}</span>
    </Button>
  );

  const renderGroup = (
    title: string,
    panels: PanelConfig[],
    icon?: LucideIcon,
    colorClass?: string
  ) => {
    const Icon = icon;
    return (
      <div className="space-y-2">
        <div className={`flex items-center gap-2 text-xs font-medium ${colorClass || 'text-muted-foreground'}`}>
          {Icon && <Icon className="h-3 w-3" />}
          {title}
        </div>
        <div className="flex flex-wrap gap-2">
          {panels.map(renderButton)}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4 overflow-x-auto pb-2">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {/* Patient Capture - patients can capture their own recordings */}
        {canCapture && renderGroup('Capture & History', patientCaptureGroup, Video, 'text-primary')}

        {/* Clinician Patient Management - only clinicians enroll patients */}
        {canManagePatients && renderGroup('Patient Management', clinicianEnrollmentGroup, Users, 'text-blue-600 dark:text-blue-400')}

        {/* Results & Intelligence - visible after physician review for patients */}
        {canViewResults && renderGroup('Results & Intelligence', resultsGroup, FileText, 'text-green-600 dark:text-green-400')}

        {/* Caregiver Sharing - physician/nurse only */}
        {isClinician && renderGroup('Care Team', caregiverGroup, Share2, 'text-orange-600 dark:text-orange-400')}

        {/* Physician Review Queue - physicians only */}
        {isClinician && renderGroup('Physician Review', physicianReviewGroup, ClipboardCheck, 'text-purple-600 dark:text-purple-400')}

        {/* Management Group */}
        {renderGroup('Management', managementGroup, BarChart3, 'text-muted-foreground')}

        {/* ML & Governance - super user only */}
        {hasMLAccess && renderGroup('ML & Governance', superUserGroup, Brain, 'text-purple-600 dark:text-purple-400')}
      </div>
    </div>
  );
};
