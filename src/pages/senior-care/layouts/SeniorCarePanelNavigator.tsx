import { 
  Heart, TrendingUp, Shield, Users, Stethoscope, Syringe, Bell, Video, 
  Camera, Microscope, Zap, Activity, Brain, UserCheck, LucideIcon, Workflow, Scan, Globe,
  Wind, FileText, HeartPulse, Share2, ClipboardCheck, Signal, Sparkles, Clock, Gift, History, Target,
  UserPlus, Upload, List, UserCheck2, UsersRound, MessageSquare
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { useSeniorCarePanels } from '../context/useSeniorCarePanels';
import type { SeniorCarePanel } from '../types/SeniorCareState';

interface PanelConfig {
  id: SeniorCarePanel;
  label: string;
  icon: LucideIcon;
  badge?: string;
}

interface TileGroupConfig {
  id: string;
  title: string;
  icon: LucideIcon;
  panels: PanelConfig[];
  requiresPhysician?: boolean;
  requiresSuperUser?: boolean;
  requiresPatient?: boolean;
  requiresFamily?: boolean;
  requiresNurse?: boolean;
  iconColor?: string;
}

// Tile groups configuration (converted from accordion groups)
const tileGroups: TileGroupConfig[] = [
  {
    id: 'health-metrics',
    title: 'Health Metrics',
    icon: Heart,
    iconColor: 'text-red-500',
    panels: [
      { id: 'vitals', label: 'Vitals', icon: Heart },
      { id: 'metabolic', label: 'Metabolic', icon: Activity },
    ]
  },
  {
    id: 'senior-patient',
    title: 'Patient View',
    icon: Heart,
    iconColor: 'text-pink-500',
    requiresPatient: true,
    panels: [
      { id: 'senior-view', label: 'Senior View', icon: Heart },
      { id: 'health-history', label: 'Health History', icon: TrendingUp },
      { id: 'senior-consent', label: 'Consent', icon: Shield },
    ]
  },
  {
    id: 'respiratory-patient',
    title: 'Respiratory (Patient)',
    icon: Wind,
    iconColor: 'text-cyan-500',
    panels: [
      { id: 'resp-capture', label: 'Resp Capture', icon: Wind },
      { id: 'resp-sessions', label: 'Resp Sessions', icon: Activity },
      { id: 'resp-results', label: 'Resp Results', icon: FileText },
    ]
  },
  {
    id: 'family-view',
    title: 'Family View',
    icon: Users,
    iconColor: 'text-green-500',
    requiresFamily: true,
    panels: [
      { id: 'family-view', label: 'Family Dashboard', icon: Users },
    ]
  },
  {
    id: 'caregiver',
    title: 'Caregiver View',
    icon: Stethoscope,
    iconColor: 'text-blue-500',
    requiresPhysician: true,
    panels: [
      { id: 'caregiver-view', label: 'Dashboard', icon: Stethoscope },
      { id: 'twinsphere', label: 'TwinSphere™', icon: Globe },
      { id: 'video-consults', label: 'Video Consults', icon: Video },
      { id: 'caregiver-enrollment', label: 'Enrollment', icon: UserPlus },
      { id: 'caregiver-bulk-upload', label: 'Bulk Upload', icon: Upload },
      { id: 'caregiver-enrolled-list', label: 'Enrolled Seniors', icon: List },
      { id: 'caregiver-active-list', label: 'Active Seniors', icon: UserCheck2 },
      { id: 'caregiver-family-approvals', label: 'Family Approvals', icon: UsersRound },
      { id: 'caregiver-care-team', label: 'Care Team', icon: Users },
      { id: 'caregiver-consent-manager', label: 'Consent Requests', icon: Shield },
      { id: 'caregiver-pending-consents', label: 'Pending Consents', icon: Clock },
      { id: 'caregiver-audit-log', label: 'Audit Log', icon: ClipboardCheck },
      { id: 'caregiver-consent-center', label: 'Consent Center', icon: Heart },
      { id: 'caregiver-messaging', label: 'Messaging Hub', icon: MessageSquare }
    ]
  },
  {
    id: 'nurse-view',
    title: 'Nurse View',
    icon: Syringe,
    iconColor: 'text-teal-500',
    requiresNurse: true,
    panels: [
      { id: 'nurse-view', label: 'Nurse Dashboard', icon: Syringe },
      { id: 'alerts', label: 'Alerts', icon: Bell },
    ]
  },
  {
    id: 'respiratory-caregiver',
    title: 'Respiratory (Caregiver)',
    icon: HeartPulse,
    iconColor: 'text-indigo-500',
    requiresPhysician: true,
    panels: [
      { id: 'resp-cough-intel', label: 'Cough Intel', icon: Stethoscope },
      { id: 'resp-indices', label: 'Risk Indices', icon: HeartPulse },
      { id: 'resp-longitudinal', label: 'Resp Trends', icon: TrendingUp },
      { id: 'resp-sharing', label: 'Resp Sharing', icon: Share2 },
      { id: 'resp-physician-review', label: 'Review Queue', icon: ClipboardCheck, badge: 'New' },
    ]
  },
  {
    id: 'ai-nudging',
    title: 'AI Nudging & Behavioral',
    icon: Bell,
    iconColor: 'text-purple-500',
    panels: [
      { id: 'nudging-hub', label: 'Nudging Hub', icon: Brain, badge: 'AI' },
      { id: 'nudging-specialized', label: 'Specialized Agents', icon: Users },
      { id: 'nudging-gracelink', label: 'GraceLink AI', icon: Sparkles, badge: 'Admin' },
      { id: 'nudging-compliance', label: 'Compliance', icon: ClipboardCheck },
      { id: 'nudging-history', label: 'History', icon: History },
      { id: 'nudging-fogg', label: 'Fogg Model', icon: Target, badge: 'Admin' },
      { id: 'nudging-rewards', label: 'Rewards', icon: Gift, badge: 'Admin' },
    ]
  },
  {
    id: 'super-user',
    title: 'Super User Admin',
    icon: Zap,
    iconColor: 'text-orange-500',
    requiresSuperUser: true,
    panels: [
      { id: 'pipeline', label: 'Pipeline', icon: Workflow, badge: 'Admin' },
      { id: 'admin-panel', label: 'Admin Panel', icon: UserCheck, badge: 'Admin' },
      { id: 'calibration', label: 'Calibration', icon: Activity, badge: 'Admin' },
      { id: 'ml-training', label: 'ML Training', icon: Microscope, badge: 'Admin' },
      { id: 'auto-train', label: 'Auto-Train', icon: Zap, badge: 'Admin' },
      { id: 'synthetic-data', label: 'Synthetic Data', icon: Activity, badge: 'Admin' },
      { id: 'llm-insights', label: 'LLM Insights', icon: Brain, badge: 'Admin' },
      { id: 'camera-management', label: 'Ext Camera', icon: Camera, badge: 'Admin' },
      { id: 'resp-ml-training', label: 'Resp ML', icon: Brain, badge: 'Admin' },
      { id: 'resp-governance', label: 'Resp Governance', icon: Shield, badge: 'Gov' },
    ]
  },
];

// Primary Navigation Component - DEPRECATED: Use SeniorCareTileNavigator instead
export function SeniorCarePrimaryNav() {
  return null;
}

// Secondary Navigation Component - Tile-grid based panels
export function SeniorCareSecondaryNav({ visibleGroupIds }: { visibleGroupIds?: string[] } = {}) {
  const { 
    activePanel, 
    setActivePanel, 
    effectiveIsSuperUser, 
    effectiveIsPhysician,
    isSeniorOrPatient,
    isFamilyMember,
    isNurse
  } = useSeniorCarePanels();

  // Filter groups based on permissions
  const visibleGroups = tileGroups.filter(group => {
    // If visibleGroupIds provided, only show those groups
    if (visibleGroupIds && !visibleGroupIds.includes(group.id)) return false;
    if (group.requiresPhysician && !effectiveIsPhysician && !effectiveIsSuperUser) return false;
    if (group.requiresSuperUser && !effectiveIsSuperUser) return false;
    if (group.requiresPatient && !isSeniorOrPatient && !effectiveIsSuperUser) return false;
    if (group.requiresFamily && !isFamilyMember && !effectiveIsSuperUser) return false;
    if (group.requiresNurse && !isNurse && !effectiveIsPhysician && !effectiveIsSuperUser) return false;
    return true;
  });

  return (
    <div className="p-4 bg-card rounded-lg border space-y-5">
      <div className="text-sm font-semibold text-foreground">Results & Analysis Panels</div>
      
      {visibleGroups.map((group) => {
        const GroupIcon = group.icon;
        const groupHasActive = group.panels.some(p => p.id === activePanel);

        return (
          <div key={group.id} className="space-y-2">
            {/* Group Header */}
            <div className="flex items-center gap-2">
              <GroupIcon className={cn("h-4 w-4", group.iconColor)} />
              <span className="font-medium text-sm text-foreground">{group.title}</span>
              {groupHasActive && (
                <Badge variant="secondary" className="text-xs ml-auto">Active</Badge>
              )}
            </div>

            {/* Tile Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
              {group.panels.map((panel) => {
                const Icon = panel.icon;
                const isActive = activePanel === panel.id;

                return (
                  <button
                    key={panel.id}
                    onClick={() => setActivePanel(panel.id)}
                    className={cn(
                      'flex flex-col items-center justify-center gap-1 px-2 py-3 rounded-lg border-2 transition-all min-h-[80px] text-center',
                      isActive
                        ? 'bg-united-navy text-white border-united-gold shadow-lg'
                        : 'bg-white border-border hover:border-united-gold hover:shadow-md'
                    )}
                  >
                    <Icon className={cn('h-4 w-4', isActive ? 'text-united-gold' : 'text-united-navy dark:text-white')} />
                    <span className={cn('text-xs font-medium leading-tight', isActive ? 'text-white' : 'text-united-navy dark:text-white')}>
                      {panel.label}
                    </span>
                    {panel.badge && (
                      <Badge variant="secondary" className="text-[9px] px-1.5 py-0">
                        {panel.badge}
                      </Badge>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// Legacy single export for backward compatibility
export function SeniorCarePanelNavigator() {
  return (
    <div className="space-y-4">
      <SeniorCarePrimaryNav />
      <SeniorCareSecondaryNav />
    </div>
  );
}
