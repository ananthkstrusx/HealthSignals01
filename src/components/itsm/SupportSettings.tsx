import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Settings, Server, Users, Tag, Bell } from 'lucide-react';

const CATEGORIES = [
  'Technical Issue', 'Application Bug', 'API Failure', 'Infrastructure Incident',
  'Device Connectivity', 'Integration Failure', 'Account Issue', 'Billing Issue',
  'Security Incident', 'Compliance Issue', 'Feature Request', 'Operational Request',
];

const TEAMS = [
  { name: 'Customer Success', description: 'First-level support and communication' },
  { name: 'Technical Support', description: 'Platform technical issues and integrations' },
  { name: 'Infrastructure', description: 'Server, network, and cloud incidents' },
  { name: 'Engineering', description: 'Software defects and feature issues' },
  { name: 'Product', description: 'Feature requests and product feedback' },
  { name: 'Compliance', description: 'Regulatory and compliance incidents' },
  { name: 'Security', description: 'Security incidents and vulnerabilities' },
];

const SOURCES = ['Portal', 'In-App', 'Email', 'API', 'Monitoring', 'Device Telemetry', 'Chat'];

const SupportSettings: React.FC = () => {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold flex items-center gap-2">
          <Settings className="h-5 w-5 text-united-navy" />
          Platform Settings
        </h2>
        <p className="text-sm text-muted-foreground">Configure categories, teams, and automation rules</p>
      </div>

      {/* Ticket Categories */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Tag className="h-4 w-4" /> Ticket Categories
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map(cat => (
              <Badge key={cat} variant="outline">{cat}</Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Support Teams */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Users className="h-4 w-4" /> Support Teams
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {TEAMS.map(team => (
            <div key={team.name} className="flex items-center justify-between p-2 rounded-lg border">
              <div>
                <p className="font-medium text-sm">{team.name}</p>
                <p className="text-xs text-muted-foreground">{team.description}</p>
              </div>
              <Badge variant="secondary" className="text-xs">Active</Badge>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Ticket Sources */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Server className="h-4 w-4" /> Ticket Sources
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {SOURCES.map(src => (
              <Badge key={src} variant="outline">{src}</Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Automation Rules */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Bell className="h-4 w-4" /> Automation Rules
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="flex items-center justify-between p-2 rounded-lg border">
            <div>
              <p className="font-medium text-sm">Auto-classify on creation</p>
              <p className="text-xs text-muted-foreground">AI classifies tickets automatically when submitted</p>
            </div>
            <Badge className="bg-green-100 text-green-800 text-xs">Enabled</Badge>
          </div>
          <div className="flex items-center justify-between p-2 rounded-lg border">
            <div>
              <p className="font-medium text-sm">SLA breach escalation</p>
              <p className="text-xs text-muted-foreground">Auto-escalate tickets at risk of SLA breach</p>
            </div>
            <Badge className="bg-green-100 text-green-800 text-xs">Enabled</Badge>
          </div>
          <div className="flex items-center justify-between p-2 rounded-lg border">
            <div>
              <p className="font-medium text-sm">KB article suggestion</p>
              <p className="text-xs text-muted-foreground">Suggest relevant articles during ticket submission</p>
            </div>
            <Badge className="bg-green-100 text-green-800 text-xs">Enabled</Badge>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default SupportSettings;
