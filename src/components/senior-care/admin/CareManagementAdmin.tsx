import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { FamilyMemberApprovalManager } from '../caregiver-view/FamilyMemberApprovalManager';
import { BulkSeniorUpload } from '../caregiver-view/BulkSeniorUpload';
import { CareMessaging } from './CareMessaging';
import { EnhancedSeniorEnrollment } from './EnhancedSeniorEnrollment';
import { SeniorConsentCenter } from './SeniorConsentCenter';
import { ConsentAuditLog } from './ConsentAuditLog';
import { ActiveSeniorsList } from './ActiveSeniorsList';
import { EnrolledSeniorsList } from './EnrolledSeniorsList';
import { Settings, Users, MessageSquare, Shield, Heart, FileText, Camera, Brain } from 'lucide-react';
import { CameraManagement } from '../CameraManagement';
import { CareTeamManagement } from './CareTeamManagement';
import SeniorCareNudgingHub from '../nudging/SeniorCareNudgingHub';
import { cn } from '@/lib/utils';

type AdminPanel = 'management' | 'enrollment' | 'consent' | 'messaging' | 'audit' | 'cameras' | 'careteam' | 'hub';

interface PanelConfig {
  id: AdminPanel;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface PanelGroup {
  title: string;
  panels: PanelConfig[];
}

const panelGroups: PanelGroup[] = [
  {
    title: 'Patient Care',
    panels: [
      { id: 'management', label: 'Patient Management', icon: Users },
      { id: 'enrollment', label: 'Enrollment', icon: Heart },
      { id: 'careteam', label: 'Care Team', icon: Users },
    ]
  },
  {
    title: 'Compliance & Consent',
    panels: [
      { id: 'consent', label: 'Consent Center', icon: Shield },
      { id: 'audit', label: 'Audit Log', icon: FileText },
    ]
  },
  {
    title: 'Communication',
    panels: [
      { id: 'messaging', label: 'Messaging', icon: MessageSquare },
    ]
  },
  {
    title: 'Infrastructure',
    panels: [
      { id: 'cameras', label: 'Ext Cameras', icon: Camera },
    ]
  },
  {
    title: 'AI & Nudging',
    panels: [
      { id: 'hub', label: 'AI Nudging Hub', icon: Brain },
    ]
  },
];

export const CareManagementAdmin: React.FC = () => {
  const [activePanel, setActivePanel] = useState<AdminPanel>('management');

  const renderButton = (panel: PanelConfig) => {
    const Icon = panel.icon;
    const isActive = activePanel === panel.id;

    return (
      <Button
        key={panel.id}
        variant={isActive ? "default" : "outline"}
        size="sm"
        onClick={() => setActivePanel(panel.id)}
        className={cn(
          "flex items-center gap-2 whitespace-nowrap",
          isActive && "bg-primary text-primary-foreground"
        )}
      >
        <Icon className="h-4 w-4" />
        <span className="hidden sm:inline">{panel.label}</span>
        <span className="sm:hidden">{panel.label.split(' ')[0]}</span>
      </Button>
    );
  };

  const renderPanelGroup = (group: PanelGroup, index: number) => (
    <div 
      key={group.title} 
      className={cn(
        "space-y-2",
        index > 0 && "pt-3 border-t border-border"
      )}
    >
      <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
        {group.title}
      </div>
      <div className="flex flex-wrap gap-2">
        {group.panels.map(renderButton)}
      </div>
    </div>
  );

  const renderPanel = () => {
    switch (activePanel) {
      case 'management':
        return (
          <div className="space-y-4 md:space-y-6">
            <EnrolledSeniorsList />
            <div className="grid grid-cols-1 gap-4 md:gap-6 mt-4">
              <ActiveSeniorsList />
            </div>
            <div className="grid grid-cols-1 gap-4 md:gap-6">
              <FamilyMemberApprovalManager />
            </div>
          </div>
        );
      case 'enrollment':
        return (
          <div className="space-y-6">
            <div className="bg-gradient-to-r from-purple-50 to-indigo-50 dark:from-purple-950 dark:to-indigo-950 rounded-xl p-6 border border-purple-200 dark:border-purple-800">
              <div className="space-y-2 mb-4">
                <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100">
                  Enroll New Senior
                </h2>
                <p className="text-slate-600 dark:text-slate-400">
                  Add new senior members to the facility enrollment system.
                </p>
              </div>
              <EnhancedSeniorEnrollment />
            </div>
          </div>
        );
      case 'consent':
        return <SeniorConsentCenter />;
      case 'messaging':
        return <CareMessaging />;
      case 'audit':
        return <ConsentAuditLog />;
      case 'cameras':
        return <CameraManagement />;
      case 'careteam':
        return <CareTeamManagement />;
      case 'hub':
        return <SeniorCareNudgingHub />;
      default:
        return null;
    }
  };

  return (
    <div className="w-full space-y-4 md:space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950 dark:to-indigo-950 rounded-xl p-4 md:p-6 border border-blue-200 dark:border-blue-800">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 md:h-12 md:w-12 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center">
              <Settings className="h-5 w-5 md:h-6 md:w-6 text-blue-600 dark:text-blue-400" />
            </div>
            <div className="flex-1 min-w-0">
              <h1 className="text-2xl md:text-3xl font-bold text-slate-800 dark:text-slate-100 truncate">
                Care Management Admin
              </h1>
              <p className="text-sm md:text-base text-slate-600 dark:text-slate-400 truncate">
                Manage patients, consents, and communications
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <BulkSeniorUpload />
          </div>
        </div>
      </div>

      {/* Panel Navigation */}
      <div className="space-y-3">
        {panelGroups.map((group, index) => renderPanelGroup(group, index))}
      </div>

      {/* Active Panel Content */}
      <div className="mt-4">
        {renderPanel()}
      </div>
    </div>
  );
};
