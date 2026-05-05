import { Share2, Users, Bell, Mail, MessageSquare, CheckCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';

export function RespSharingPanel() {
  // Mock care team
  const careTeam = [
    { id: '1', name: 'Dr. Sarah Chen', role: 'Physician', hasAccess: true, notifications: true },
    { id: '2', name: 'Nurse James Wilson', role: 'Nurse', hasAccess: true, notifications: true },
    { id: '3', name: 'Dr. Michael Park', role: 'Pulmonologist', hasAccess: true, notifications: false },
  ];

  const familyMembers = [
    { id: '1', name: 'John Smith', relationship: 'Son', hasAccess: true, notifications: true },
    { id: '2', name: 'Mary Smith', relationship: 'Daughter', hasAccess: false, notifications: false },
  ];

  return (
    <div className="space-y-6">
      <Card className="bg-gradient-to-r from-teal-500/10 to-cyan-500/10 border-teal-500/20">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Share2 className="h-5 w-5 text-teal-600" />
                Caregiver Sharing
              </CardTitle>
              <CardDescription>
                Manage respiratory data sharing with care team
              </CardDescription>
            </div>
            <Badge variant="outline" className="bg-teal-50 text-teal-700">Caregiver Only</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Care Team Access */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Users className="h-4 w-4" />
                Care Team Access
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {careTeam.map((member) => (
                <div key={member.id} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <span className="text-sm font-medium text-primary">
                        {member.name.split(' ').map(n => n[0]).join('')}
                      </span>
                    </div>
                    <div>
                      <p className="font-medium text-sm">{member.name}</p>
                      <p className="text-xs text-muted-foreground">{member.role}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                      <Bell className="h-4 w-4 text-muted-foreground" />
                      <Switch checked={member.notifications} />
                    </div>
                    {member.hasAccess && (
                      <Badge className="bg-green-100 text-green-700">
                        <CheckCircle className="h-3 w-3 mr-1" />
                        Access
                      </Badge>
                    )}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Family Access */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Users className="h-4 w-4" />
                Family Member Access
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {familyMembers.map((member) => (
                <div key={member.id} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                      <span className="text-sm font-medium text-blue-700">
                        {member.name.split(' ').map(n => n[0]).join('')}
                      </span>
                    </div>
                    <div>
                      <p className="font-medium text-sm">{member.name}</p>
                      <p className="text-xs text-muted-foreground">{member.relationship}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Switch checked={member.hasAccess} />
                    <span className="text-xs text-muted-foreground">
                      {member.hasAccess ? 'Has Access' : 'No Access'}
                    </span>
                  </div>
                </div>
              ))}
              <Button variant="outline" size="sm" className="w-full mt-3">
                <Users className="h-4 w-4 mr-2" />
                Add Family Member
              </Button>
            </CardContent>
          </Card>

          {/* Notification Settings */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Bell className="h-4 w-4" />
                Alert Notifications
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                <div className="flex items-center gap-3">
                  <Mail className="h-5 w-5 text-blue-500" />
                  <div>
                    <p className="font-medium text-sm">Email Alerts</p>
                    <p className="text-xs text-muted-foreground">Send high-risk alerts via email</p>
                  </div>
                </div>
                <Switch defaultChecked />
              </div>
              <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                <div className="flex items-center gap-3">
                  <MessageSquare className="h-5 w-5 text-green-500" />
                  <div>
                    <p className="font-medium text-sm">In-App Notifications</p>
                    <p className="text-xs text-muted-foreground">Real-time in-app alerts</p>
                  </div>
                </div>
                <Switch defaultChecked />
              </div>
            </CardContent>
          </Card>
        </CardContent>
      </Card>
    </div>
  );
}