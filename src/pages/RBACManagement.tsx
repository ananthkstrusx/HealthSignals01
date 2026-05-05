
import React, { useState } from 'react';
import { PageConsentManager } from '@/components/rbac/PageConsentManager';
import { RBACQuickStart } from '@/components/rbac/RBACQuickStart';
import { QuickOrganizationSetup } from '@/components/rbac/QuickOrganizationSetup';
import { ComprehensiveRBACManager } from '@/components/rbac/ComprehensiveRBACManager';
import { RoleAssignmentInterface } from '@/components/rbac/RoleAssignmentInterface';
import { RoleHierarchyInfo } from '@/components/rbac/RoleHierarchyInfo';
import { RoleApprovalRequests } from '@/components/rbac/approval/RoleApprovalRequests';
import { RoleChangeAuditLog } from '@/components/rbac/audit/RoleChangeAuditLog';
import { MFAManager } from '@/components/rbac/security/MFAManager';
import { PasswordChangeManager } from '@/components/rbac/security/PasswordChangeManager';
import { SessionTimeoutManager } from '@/components/rbac/security/SessionTimeoutManager';
import { TrialUserDashboard } from '@/components/rbac/trial-users/TrialUserDashboard';
import { UnifiedRBACDashboard } from '@/components/rbac/unified/UnifiedRBACDashboard';
import { DashboardSectionManager } from '@/components/rbac/DashboardSectionManager';
import { useAuth } from '@/contexts/AuthContext';
import { Navigate, useNavigate } from 'react-router-dom';
import { UserRole } from '@/types/user';
import { Button } from '@/components/ui/button';
import { Settings, Users, Shield, FileText, Lock, Rocket, Building2, KeyRound, LayoutDashboard, Clock, UserCog, ClipboardCheck } from 'lucide-react';
import { OrganizationMobileLayout, OrgMobileInfoCard } from '@/components/organization/OrganizationMobileLayout';
import { MobileOrganizationTabs } from '@/components/organization/MobileOrganizationTabs';

const RBACManagement: React.FC = () => {
  const [activeTab, setActiveTab] = useState('quick-start');
  const { hasPermission, user } = useAuth();
  const navigate = useNavigate();

  // Check if user has admin permissions - include org_admin role
  const isAdmin = hasPermission(['super_user', 'org_admin' as UserRole]);
  const isPatient = user?.role === 'patient';

  // If user is not an admin or patient, redirect to unauthorized page
  if (!isAdmin && !isPatient) {
    return <Navigate to="/unauthorized" replace />;
  }

  const tabItems = [
    ...(isAdmin ? [{
      value: "dashboard",
      label: "Dashboard",
      icon: LayoutDashboard,
      content: <UnifiedRBACDashboard />
    }] : []),
    {
      value: "quick-start",
      label: "Quick Start",
      icon: Rocket,
      content: <RBACQuickStart />
    },
    ...(isAdmin ? [{
      value: "role-assignment",
      label: "Role Assignment",
      icon: UserCog,
      content: (
        <div className="space-y-6">
          <RoleHierarchyInfo />
          <RoleAssignmentInterface />
        </div>
      )
    }] : []),
    ...(isAdmin ? [{
      value: "role-approvals",
      label: "Role Approvals",
      icon: ClipboardCheck,
      content: <RoleApprovalRequests />
    }] : []),
    ...(isAdmin ? [{
      value: "audit-log",
      label: "Audit Log",
      icon: FileText,
      content: <RoleChangeAuditLog />
    }] : []),
    ...(isAdmin ? [{
      value: "rbac-management",
      label: "RBAC Management",
      icon: Shield,
      content: <ComprehensiveRBACManager />
    }] : []),
    ...(isAdmin ? [{
      value: "trial-users",
      label: "Trial Users",
      icon: Clock,
      content: <TrialUserDashboard />
    }] : []),
    ...(isAdmin ? [{
      value: "dashboard-config",
      label: "Dashboard Config",
      icon: LayoutDashboard,
      content: <DashboardSectionManager />
    }] : []),
    {
      value: "page-consent",
      label: "Page Access",
      icon: Lock,
      content: <PageConsentManager />
    },
    {
      value: "security",
      label: "Security",
      icon: KeyRound,
      content: (
        <div className="grid grid-cols-1 gap-4 sm:gap-6">
          <div className="space-y-4 sm:space-y-6">
            <MFAManager />
            <PasswordChangeManager />
          </div>
          <div>
            <SessionTimeoutManager />
          </div>
        </div>
      )
    }
  ];

  return (
    <OrganizationMobileLayout
      title="Access Management"
      description="Comprehensive role-based access control, security settings, and organization management for your healthcare platform"
      icon={Shield}
      badges={[
        { label: isAdmin ? "Admin Access" : "User Access", variant: 'default', icon: isAdmin ? Shield : Users },
        { label: "RBAC Enabled", variant: 'secondary' },
        { label: "Security Controls", variant: 'outline', icon: KeyRound }
      ]}
    >
      {/* Quick Setup Section */}
      <OrgMobileInfoCard
        title="Organization Setup"
        description="Quick setup and configuration for your organization"
        icon={Building2}
        variant="info"
      >
        <QuickOrganizationSetup />
      </OrgMobileInfoCard>
      
      {/* Quick Navigation to Detailed Pages */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Button
          variant="outline"
          className="h-20 sm:h-24 flex flex-col items-center justify-center space-y-1 sm:space-y-2 text-xs sm:text-sm"
          onClick={() => navigate('/org/settings')}
        >
          <Settings className="h-4 w-4 sm:h-6 sm:w-6" />
          <span className="text-center">Organization Settings</span>
        </Button>
        
        <Button
          variant="outline"
          className="h-20 sm:h-24 flex flex-col items-center justify-center space-y-1 sm:space-y-2 text-xs sm:text-sm"
          onClick={() => navigate('/org/members')}
        >
          <Users className="h-4 w-4 sm:h-6 sm:w-6" />
          <span>Members</span>
        </Button>
        
        <Button
          variant="outline"
          className="h-20 sm:h-24 flex flex-col items-center justify-center space-y-1 sm:space-y-2 text-xs sm:text-sm"
          onClick={() => navigate('/medical-team')}
        >
          <Building2 className="h-4 w-4 sm:h-6 sm:w-6" />
          <span className="text-center">Medical Team</span>
        </Button>
        
        <Button
          variant="outline"
          className="h-20 sm:h-24 flex flex-col items-center justify-center space-y-1 sm:space-y-2 text-xs sm:text-sm"
          onClick={() => navigate('/org/audit-logs')}
        >
          <FileText className="h-4 w-4 sm:h-6 sm:w-6" />
          <span className="text-center">Audit Logs</span>
        </Button>
        
        {hasPermission(['super_user']) && (
          <Button
            variant="outline"
            className="h-20 sm:h-24 flex flex-col items-center justify-center space-y-1 sm:space-y-2 text-xs sm:text-sm col-span-2 lg:col-span-1"
            onClick={() => navigate('/org/multi-tenant')}
          >
            <Shield className="h-4 w-4 sm:h-6 sm:w-6" />
            <span className="text-center">Multi-Tenant</span>
          </Button>
        )}
      </div>
      
      <MobileOrganizationTabs 
        tabs={tabItems}
        defaultValue={isAdmin ? "dashboard" : "quick-start"}
        className="w-full"
      />
    </OrganizationMobileLayout>
  );
};

export default RBACManagement;
