import React from 'react';
import { OrganizationMobileLayout, OrgMobileInfoCard } from '@/components/organization/OrganizationMobileLayout';
import { MobileOrganizationTabs } from '@/components/organization/MobileOrganizationTabs';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Bell, Mail, MessageSquare, Settings, Users, AlertTriangle } from 'lucide-react';

export const NotificationsManager: React.FC = () => {
  const tabs = [
    {
      value: 'preferences',
      label: 'Preferences',
      icon: Settings,
      content: (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Default Notification Settings</CardTitle>
              <CardDescription>Configure default notification preferences for your organization</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="email-notifications">Email Notifications</Label>
                  <p className="text-sm text-muted-foreground">Send notifications via email</p>
                </div>
                <Switch id="email-notifications" />
              </div>
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="push-notifications">Push Notifications</Label>
                  <p className="text-sm text-muted-foreground">Send push notifications to mobile devices</p>
                </div>
                <Switch id="push-notifications" />
              </div>
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="sms-notifications">SMS Notifications</Label>
                  <p className="text-sm text-muted-foreground">Send critical alerts via SMS</p>
                </div>
                <Switch id="sms-notifications" />
              </div>
            </CardContent>
          </Card>
        </div>
      )
    },
    {
      value: 'templates',
      label: 'Templates',
      icon: MessageSquare,
      content: (
        <div className="space-y-4">
          <OrgMobileInfoCard
            title="Notification Templates"
            description="Manage email and message templates for automated notifications"
            icon={MessageSquare}
            variant="info"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 border rounded-lg">
                <div>
                  <p className="font-medium">Welcome Email</p>
                  <p className="text-sm text-muted-foreground">New user registration</p>
                </div>
                <Button variant="outline" size="sm">Edit</Button>
              </div>
              <div className="flex items-center justify-between p-3 border rounded-lg">
                <div>
                  <p className="font-medium">Password Reset</p>
                  <p className="text-sm text-muted-foreground">Password recovery request</p>
                </div>
                <Button variant="outline" size="sm">Edit</Button>
              </div>
              <div className="flex items-center justify-between p-3 border rounded-lg">
                <div>
                  <p className="font-medium">Alert Notification</p>
                  <p className="text-sm text-muted-foreground">Critical system alerts</p>
                </div>
                <Button variant="outline" size="sm">Edit</Button>
              </div>
            </div>
          </OrgMobileInfoCard>
        </div>
      )
    },
    {
      value: 'channels',
      label: 'Channels',
      icon: Mail,
      content: (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Notification Channels</CardTitle>
              <CardDescription>Configure delivery channels for notifications</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <Mail className="h-5 w-5 text-blue-600" />
                    <div>
                      <p className="font-medium">Email Service</p>
                      <p className="text-sm text-muted-foreground">SMTP Configuration</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-green-600">Active</span>
                    <Button variant="outline" size="sm">Configure</Button>
                  </div>
                </div>
                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <MessageSquare className="h-5 w-5 text-green-600" />
                    <div>
                      <p className="font-medium">SMS Service</p>
                      <p className="text-sm text-muted-foreground">Twilio Integration</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-yellow-600">Inactive</span>
                    <Button variant="outline" size="sm">Configure</Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )
    },
    {
      value: 'users',
      label: 'User Settings',
      icon: Users,
      content: (
        <div className="space-y-4">
          <OrgMobileInfoCard
            title="User Notification Permissions"
            description="Manage notification settings for organization members"
            icon={Users}
            variant="warning"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Allow users to customize notifications</p>
                  <p className="text-sm text-muted-foreground">Users can override default settings</p>
                </div>
                <Switch />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Mandatory system alerts</p>
                  <p className="text-sm text-muted-foreground">Critical alerts cannot be disabled</p>
                </div>
                <Switch defaultChecked />
              </div>
              <Button className="w-full" variant="outline">
                <Users className="h-4 w-4 mr-2" />
                Manage User Preferences
              </Button>
            </div>
          </OrgMobileInfoCard>
        </div>
      )
    }
  ];

  return (
    <OrganizationMobileLayout
      title="Notifications Manager"
      description="Configure and manage notification settings for your organization"
      icon={Bell}
      badges={[
        { label: 'System Config', variant: 'secondary', icon: Settings },
        { label: 'Active Channels: 2', variant: 'outline', icon: AlertTriangle }
      ]}
    >
      <MobileOrganizationTabs tabs={tabs} defaultValue="preferences" />
    </OrganizationMobileLayout>
  );
};