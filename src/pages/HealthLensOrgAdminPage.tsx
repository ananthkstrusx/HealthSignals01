
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Users, ClipboardList, Network, Shield, UserPlus, Activity, Bell, Lock } from 'lucide-react';

const snapshotCards = [
  { label: 'Total Users', value: '—', icon: Users, color: 'text-[#0B2347]' },
  { label: 'Active Users', value: '—', icon: Activity, color: 'text-green-600' },
  { label: 'Clinicians', value: '—', icon: Shield, color: 'text-amber-600' },
  { label: 'Patients', value: '—', icon: Users, color: 'text-purple-600' },
];

const quickActions = [
  { label: 'Add User', path: '/org/members', icon: UserPlus },
  { label: 'View Audit Logs', path: '/org/audit-logs', icon: ClipboardList },
];

const managementTiles = [
  {
    id: 'user-management',
    label: 'User Management',
    description: 'View, add, update roles, activate/deactivate users',
    path: '/org/members',
    icon: Users,
  },
  {
    id: 'tenant-management',
    label: 'Tenant Management',
    description: 'Organization profile, policy controls, integrations',
    path: '/org/multi-tenant',
    icon: Network,
  },
  {
    id: 'audit-activity',
    label: 'Audit & Activity',
    description: 'Login events, user changes, consent updates, data access',
    path: '/org/audit-logs',
    icon: ClipboardList,
  },
  {
    id: 'org-settings',
    label: 'Organization Settings',
    description: 'Organization profile and configuration',
    path: '/org/settings',
    icon: Building2,
  },
  {
    id: 'notifications-manager',
    label: 'Notifications Manager',
    description: 'Configure and manage organizational notifications',
    path: '/org/notifications',
    icon: Bell,
  },
  {
    id: 'security-settings',
    label: 'Security & MFA',
    description: 'MFA enforcement, password policies, privacy settings',
    path: '/account-security',
    icon: Lock,
  },
];

const HealthLensOrgAdminPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-white p-4 md:p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3 mb-2">
        <div className="p-2.5 rounded-xl bg-[#0B2347]">
          <Building2 className="h-6 w-6 text-white" />
        </div>
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-gray-900 tracking-tight">
            HealthLens — Org Admin
          </h1>
          <p className="text-xs text-gray-500">
            Central command for users, security, and organizational governance
          </p>
        </div>
      </div>

      {/* Organization Snapshot */}
      <section>
        <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">
          Organization Snapshot
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {snapshotCards.map((card) => (
            <div
              key={card.label}
              className="rounded-xl border border-gray-200 bg-white p-4 flex flex-col items-center gap-2 shadow-sm"
            >
              <card.icon className={`h-5 w-5 ${card.color}`} />
              <span className="text-2xl font-bold text-gray-900">{card.value}</span>
              <span className="text-xs text-gray-500">{card.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Quick Actions */}
      <section>
        <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">
          Quick Actions
        </h2>
        <div className="flex flex-wrap gap-3">
          {quickActions.map((action) => (
            <button
              key={action.label}
              onClick={() => navigate(action.path)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 border-[#0B2347] text-[#0B2347] hover:bg-[#0B2347] hover:text-white transition-all text-sm font-medium min-h-[44px]"
            >
              <action.icon className="h-4 w-4" />
              {action.label}
            </button>
          ))}
        </div>
      </section>

      {/* Management Tiles */}
      <section>
        <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">
          Administration
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {managementTiles.map((tile) => (
            <button
              key={tile.id}
              onClick={() => navigate(tile.path)}
              className="rounded-xl border border-gray-200 bg-white p-5 text-left hover:bg-[#0B2347] hover:text-white hover:border-[#0B2347] transition-all group min-h-[44px] shadow-sm"
            >
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 rounded-lg border border-gray-200 group-hover:border-white/30 group-hover:bg-white/10 transition-all">
                  <tile.icon className="h-5 w-5 text-[#0B2347] group-hover:text-white transition-colors" />
                </div>
                <h3 className="text-sm font-semibold text-gray-900 group-hover:text-white transition-colors">{tile.label}</h3>
              </div>
              <p className="text-xs text-gray-500 group-hover:text-white/70 transition-colors">{tile.description}</p>
            </button>
          ))}
        </div>
      </section>

      {/* RBAC Notice */}
      <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 flex items-start gap-3">
        <Shield className="h-5 w-5 text-blue-600 mt-0.5 shrink-0" />
        <div>
          <p className="text-xs text-blue-700">
            <span className="font-semibold">RBAC Enforced:</span>{' '}
            All actions are governed by role-based access control. Admin manages access — not clinical data.
            User deletion is policy-controlled per tenant configuration.
          </p>
        </div>
      </div>
    </div>
  );
};

export default HealthLensOrgAdminPage;
