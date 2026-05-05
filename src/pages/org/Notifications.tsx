
import React, { useState } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Bell, Send, FileText, BarChart3 } from "lucide-react";
import NotificationDashboard from "@/components/notifications/NotificationDashboard";
import NotificationTemplateManager from "@/components/notifications/NotificationTemplateManager";
import NotificationList from "@/components/notifications/NotificationList";
import NotificationSender from "@/components/notifications/NotificationSender";
import { useAuth } from "@/contexts/AuthContext";
import { Navigate } from "react-router-dom";
import { OrganizationMobileLayout } from '@/components/organization/OrganizationMobileLayout';
import { MobileOrganizationTabs } from '@/components/organization/MobileOrganizationTabs';

// Only org_admin and super_user can access
const Notifications: React.FC = () => {
  const { hasPermission } = useAuth();
  const isAdmin = hasPermission(["super_user", "org_admin"]);
  if (!isAdmin) return <Navigate to="/unauthorized" replace />;

  const tabs = [
    {
      value: "dashboard",
      label: "Dashboard",
      icon: BarChart3,
      content: <NotificationDashboard />
    },
    {
      value: "templates",
      label: "Templates",
      icon: FileText,
      content: <NotificationTemplateManager />
    },
    {
      value: "notifications",
      label: "Send",
      icon: Send,
      content: (
        <Card>
          <CardHeader className="p-4 sm:p-6">
            <CardTitle className="text-base sm:text-lg">Send a Notification</CardTitle>
          </CardHeader>
          <CardContent className="p-4 sm:p-6 pt-0 space-y-6">
            <NotificationSender />
            <div className="border-t pt-6">
              <NotificationList />
            </div>
          </CardContent>
        </Card>
      )
    }
  ];

  return (
    <OrganizationMobileLayout
      title="Notifications Manager"
      description="Manage organization-wide notifications, templates, and delivery settings"
      icon={Bell}
      badges={[
        { label: "Admin Only", variant: 'secondary', icon: Bell },
        { label: "Templates", variant: 'outline', icon: FileText }
      ]}
    >
      <MobileOrganizationTabs 
        tabs={tabs} 
        defaultValue="dashboard"
        className="w-full"
      />
    </OrganizationMobileLayout>
  );
};

export default Notifications;
